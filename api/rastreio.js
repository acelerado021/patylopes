// Recebe o aviso do Melhor Envio quando a etiqueta é postada e manda o rastreio ao cliente por e-mail.
// Cadastre esta rota em Melhor Envio > Integrações > Área Dev. > seu aplicativo > Novo Webhook:
//   https://SEU-SITE/api/rastreio
const crypto = require('crypto');

// Precisamos do corpo "cru" para conferir a assinatura.
module.exports.config = { api: { bodyParser: false } };

const esc = (v) =>
  String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function lerCorpo(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return resolve({ texto: null, json: req.body });
    }
    const partes = [];
    req.on('data', (c) => partes.push(c));
    req.on('end', () => {
      const texto = Buffer.concat(partes).toString('utf8');
      let json = {};
      try { json = JSON.parse(texto); } catch (e) {}
      resolve({ texto, json });
    });
    req.on('error', () => resolve({ texto: '', json: {} }));
  });
}

function assinaturaOk(texto, json, recebida, segredo) {
  if (!recebida || !segredo) return false;
  const candidatos = [texto, JSON.stringify(json)].filter((t) => typeof t === 'string');
  return candidatos.some((t) => {
    const calc = crypto.createHmac('sha256', segredo).update(t).digest('base64');
    const a = Buffer.from(calc);
    const b = Buffer.from(String(recebida).trim());
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

const posvenda = require('../lib/posvenda');
const emails = require('../lib/emails');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido' });

  const segredo = process.env.ME_APP_SECRET;
  const chave = process.env.RESEND_API_KEY;
  if (!segredo || !chave) {
    console.error('Rastreio: faltam ME_APP_SECRET ou RESEND_API_KEY.');
    return res.status(500).json({ erro: 'Não configurado' });
  }

  const { texto, json } = await lerCorpo(req);
  if (!assinaturaOk(texto, json, req.headers['x-me-signature'], segredo)) {
    console.error('Rastreio: assinatura inválida.');
    return res.status(401).json({ erro: 'Assinatura inválida' });
  }

  try {
    const evento = json.event;
    if (!['order.posted', 'order.delivered'].includes(evento) || !json.data || !json.data.id) {
      return res.status(200).json({ ok: true });
    }

    // Só envia para pedidos feitos pelo site (a etiqueta leva a tag LIVRO-...). Etiquetas manuais são ignoradas.
    const tags = Array.isArray(json.data.tags) ? json.data.tags : [];
    if (!tags.some((t) => String((t && t.tag) || '').startsWith('LIVRO-'))) {
      console.log('Rastreio: etiqueta sem tag do site, ignorada', json.data.id);
      return res.status(200).json({ ok: true });
    }

    const pedido = await posvenda.buscarPedido(json.data.id);
    const to = (pedido && pedido.to) || {};
    if (!to.email) {
      console.error('Rastreio: pedido sem e-mail do cliente', json.data.id);
      return res.status(200).json({ ok: true });
    }
    const nome = emails.primeiroNome(to.name);
    const codigo = json.data.tracking || pedido.tracking || pedido.self_tracking || '';
    const m = evento === 'order.posted' ? emails.livroPostado({ nome, codigo }) : emails.livroEntregue({ nome });

    const r = await emails.enviar({ para: to.email, assunto: m.assunto, html: m.html });
    if (!r.enviado) {
      console.error('Rastreio: e-mail não enviado', r.aviso);
      return res.status(502).json({ erro: 'Falha ao enviar' }); // o Melhor Envio tenta de novo depois
    }
    console.log(evento === 'order.posted' ? 'EMAIL POSTADO ENVIADO' : 'EMAIL ENTREGUE ENVIADO', json.data.id, codigo || '');
  } catch (e) {
    console.error('Rastreio: erro', e.message);
    return res.status(502).json({ erro: 'Erro' });
  }
  return res.status(200).json({ ok: true });
};
