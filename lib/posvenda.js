// E-mails depois da compra: confirmação ao cliente e aviso de nova venda para a Paty.
const emails = require('./emails');

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const baseME = () => (process.env.ME_SANDBOX === 'true' ? 'https://sandbox.melhorenvio.com.br' : 'https://melhorenvio.com.br');

async function buscarPedido(id) {
  const r = await fetch(`${baseME()}/api/v2/me/orders/${encodeURIComponent(id)}`, {
    headers: {
      Authorization: `Bearer ${process.env.ME_TOKEN}`,
      Accept: 'application/json',
      'User-Agent': `Alem do Silencio (${process.env.ME_CONTATO || 'contato@exemplo.com'})`,
    },
  });
  if (!r.ok) throw new Error(`Melhor Envio ${r.status}`);
  return r.json();
}

// Endereço em uma linha a partir do pedido do Melhor Envio
function enderecoME(to) {
  if (!to) return '';
  return [to.address && `${to.address}, ${to.number || 's/n'}`, to.complement, to.district, to.city && `${to.city}/${to.state_abbr || ''}`, to.postal_code]
    .filter(Boolean)
    .join(' - ');
}

// Junta o que temos: dados que vieram do checkout (d) e, se houver, o pedido no Melhor Envio.
async function montarContexto({ d, meId, etiqueta }) {
  const ctx = {
    nome: d && d.n,
    email: d && d.e,
    telefone: d && d.t,
    quantidade: d && d.q,
    frete: d && d.f,
    prazo: d && d.p,
    endereco: d && d.a,
    codigo: '',
  };
  if (meId && process.env.ME_TOKEN) {
    try {
      let p = await buscarPedido(meId);
      if (etiqueta && etiqueta.gerada && !(p.tracking || p.self_tracking)) {
        await espera(2500); // o código às vezes aparece um instante depois de gerar
        p = await buscarPedido(meId);
      }
      const to = p.to || {};
      ctx.nome = ctx.nome || to.name;
      ctx.email = ctx.email || to.email;
      ctx.telefone = ctx.telefone || to.phone;
      ctx.endereco = ctx.endereco || enderecoME(to);
      ctx.codigo = p.tracking || p.self_tracking || '';
    } catch (e) {
      console.error('Não foi possível ler o pedido no Melhor Envio:', e.message);
    }
  }
  return ctx;
}

async function enviarCompraConfirmada(ctx, pagamento) {
  const p = pagamento || {};
  const m = emails.compraConfirmada({
    nome: emails.primeiroNome(ctx.nome),
    quantidade: ctx.quantidade,
    frete: ctx.frete,
    prazo: ctx.prazo,
    total: p.valor_pago,
    parcelas: p.parcelas,
    endereco: ctx.endereco,
    codigo: ctx.codigo,
    comprovante: p.comprovante,
  });
  return emails.enviar({ para: ctx.email, assunto: m.assunto, html: m.html });
}

async function enviarNovaVenda(ctx, { ref, pagamento, etiqueta }) {
  const p = pagamento || {};
  const destino = process.env.VENDAS_EMAIL_DESTINO || process.env.CONVITE_EMAIL_DESTINO;
  const metodos = { pix: 'Pix', credit_card: 'Cartão de crédito', debit_card: 'Cartão de débito' };
  const m = emails.novaVenda({
    cliente: { nome: ctx.nome, email: ctx.email, telefone: ctx.telefone },
    quantidade: ctx.quantidade,
    frete: ctx.frete,
    total: p.valor_pago,
    parcelas: p.parcelas,
    metodo: metodos[p.metodo] || p.metodo,
    endereco: ctx.endereco,
    pedido: ref,
    etiquetaUrl: etiqueta && etiqueta.url,
    etiquetaAviso: etiqueta && etiqueta.aviso,
    comprovante: p.comprovante,
  });
  // Respostas a este e-mail vão para o cliente.
  return emails.enviar({ para: destino, assunto: m.assunto, html: m.html, responderPara: ctx.email });
}

module.exports = { buscarPedido, montarContexto, enviarCompraConfirmada, enviarNovaVenda };
