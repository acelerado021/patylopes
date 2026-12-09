// Modelos dos e-mails do site (compra, envio, entrega e aviso de venda) e o envio pelo Resend.
// Visual: rosa-claro e vinho, como o site. Feito em tabelas para funcionar em Gmail, Outlook e celular.

const SITE_URL = () => (process.env.SITE_URL || '').replace(/\/$/, '');
const esc = (v) =>
  String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const emails = (v) => String(v || '').match(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g);

function primeiroNome(nome) {
  const p = String(nome || '').trim().split(/\s+/)[0] || '';
  return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : '';
}

const C = { vinho: '#6e0f2b', vinhoEsc: '#4f0a1f', rosa: '#f6c9d3', rosaClaro: '#fbeff1', papel: '#fdf6f7', texto: '#3b1520', suave: '#7a5560', linha: '#ecc8d0' };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Helvetica,Arial,sans-serif";

// Linha de "etapas" do pedido: Pago > Postado > Entregue
function etapas(atual) {
  const nomes = ['Pagamento confirmado', 'Livro postado', 'Entregue'];
  const cel = nomes
    .map((n, i) => {
      const feito = i <= atual;
      return `<td align="center" style="width:33%;padding:0 4px">
<div style="width:26px;height:26px;line-height:26px;border-radius:50%;margin:0 auto;font:bold 13px ${SANS};${feito ? `background:${C.vinho};color:#fff` : `background:#fff;color:${C.suave};border:1px solid ${C.linha}`}">${feito ? '✓' : i + 1}</div>
<div style="font:12px ${SANS};color:${feito ? C.vinho : C.suave};margin-top:6px;${feito ? 'font-weight:bold' : ''}">${n}</div></td>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px"><tr>${cel}</tr></table>`;
}

function botao(texto, href) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px"><tr><td style="border-radius:999px;background:${C.vinho}">
<a href="${esc(href)}" style="display:inline-block;padding:14px 28px;font:bold 15px ${SANS};color:#fff;text-decoration:none;border-radius:999px">${esc(texto)}</a></td></tr></table>`;
}

function caixa(conteudo) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;background:${C.rosaClaro};border:1px solid ${C.linha};border-radius:14px"><tr><td style="padding:18px 20px;font:15px/1.6 ${SANS};color:${C.texto}">${conteudo}</td></tr></table>`;
}

function tabelaResumo(linhas) {
  const tr = linhas
    .filter(([, v]) => v)
    .map(([r, v]) => `<tr><td style="padding:4px 16px 4px 0;color:${C.suave};vertical-align:top;white-space:nowrap">${esc(r)}</td><td style="padding:4px 0;color:${C.texto}"><b>${esc(v)}</b></td></tr>`)
    .join('');
  return tr ? caixa(`<table role="presentation" cellpadding="0" cellspacing="0" style="font:15px/1.5 ${SANS}">${tr}</table>`) : '';
}

// Moldura comum a todos os e-mails
function layout({ preheader, titulo, corpo, assinatura = true }) {
  const site = SITE_URL();
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:${C.rosaClaro}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader || '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.rosaClaro}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 18px 40px -28px rgba(110,15,43,.55)">
<tr><td align="center" style="background:${C.vinho};padding:30px 24px 26px">
<div style="font:italic 15px ${SERIF};color:${C.rosa};letter-spacing:.5px">Paty Lopes</div>
<div style="font:bold 28px ${SERIF};color:#fff;margin-top:4px">Além do Silêncio</div>
<div style="font:13px ${SANS};color:${C.rosa};letter-spacing:2px;text-transform:uppercase;margin-top:6px">Quando Deus nos alcança</div>
</td></tr>
<tr><td style="padding:32px 30px 10px;font:16px/1.65 ${SANS};color:${C.texto}">
<h1 style="margin:0 0 18px;font:bold 26px/1.2 ${SERIF};color:${C.vinho}">${titulo}</h1>
${corpo}
${assinatura ? `<p style="margin:26px 0 0;font:16px/1.6 ${SANS}">Com carinho,</p><p style="margin:0 0 6px;font:italic 26px ${SERIF};color:${C.vinho}">Paty Lopes</p>` : ''}
</td></tr>
<tr><td style="padding:22px 30px 30px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.linha}"><tr><td style="padding-top:18px;font:13px/1.6 ${SANS};color:${C.suave}" align="center">
Instagram <a href="https://www.instagram.com/soupatylopes" style="color:${C.vinho};font-weight:bold;text-decoration:none">@soupatylopes</a>${site ? ` · <a href="${esc(site)}" style="color:${C.vinho};text-decoration:none">${esc(site.replace(/^https?:\/\//, ''))}</a>` : ''}<br>
${assinatura ? 'Dúvidas sobre o seu pedido? É só responder este e-mail.' : 'Aviso automático do site.'}
</td></tr></table>
</td></tr>
</table>
</td></tr></table></body></html>`;
}

// ---------- Modelos ----------

// 1. Compra confirmada (vai assim que o pagamento é aprovado)
function compraConfirmada({ nome, quantidade, frete, prazo, total, parcelas, endereco, codigo, comprovante }) {
  const link = codigo ? `https://www.melhorrastreio.com.br/rastreio/${encodeURIComponent(codigo)}` : '';
  const qtdTxt = quantidade ? `${quantidade} ${quantidade > 1 ? 'exemplares' : 'exemplar'}` : '';
  const corpo = `
<p style="margin:0 0 16px">${nome ? `Olá, ${esc(nome)}!` : 'Olá!'} Que alegria saber que <b>Além do Silêncio</b> vai chegar até você. Seu pagamento foi aprovado e o seu pedido já está comigo.</p>
${etapas(0)}
${tabelaResumo([
  ['Livro', `Além do Silêncio${qtdTxt ? ` (${qtdTxt})` : ''}`],
  ['Envio', frete ? `${frete}${prazo ? `, até ${prazo} dias úteis após a postagem` : ''}` : ''],
  ['Total pago', total ? `${brl(total)}${parcelas > 1 ? ` em ${parcelas}x` : ''}` : ''],
  ['Entrega em', endereco],
])}
${codigo
  ? `<p style="margin:0 0 6px">O seu código de rastreio já foi gerado:</p>
<p style="margin:0 0 6px;font:bold 22px ${SANS};letter-spacing:1px;color:${C.vinho}">${esc(codigo)}</p>
<p style="margin:0 0 14px;color:${C.suave};font-size:14px">Ele começa a mostrar informações depois que o livro for postado, normalmente em até 2 dias úteis.</p>
${botao('Acompanhar a entrega', link)}`
  : `<p style="margin:0 0 16px">Agora eu vou preparar o seu exemplar com todo o cuidado. Assim que ele for postado, você recebe outro e-mail com o código de rastreio.</p>`}
${comprovante ? `<p style="margin:0 0 16px;font-size:14px"><a href="${esc(comprovante)}" style="color:${C.vinho}">Ver o comprovante do pagamento</a></p>` : ''}
<p style="margin:0 0 16px">Escrevi este livro com o coração aberto, para que ninguém precise carregar a dor em silêncio. Obrigada por levar essa história para a sua casa. 🤍</p>
<p style="margin:0">Se algum dado do endereço estiver errado, me responda este e-mail o quanto antes.</p>`;
  return {
    assunto: 'Compra confirmada! Obrigada pelo seu pedido 🤍',
    html: layout({ preheader: 'Seu pagamento foi aprovado. Veja o resumo do seu pedido.', titulo: 'Pedido confirmado', corpo }),
  };
}

// 2. Livro postado (vai quando o Melhor Envio avisa a postagem)
function livroPostado({ nome, codigo }) {
  const link = codigo ? `https://www.melhorrastreio.com.br/rastreio/${encodeURIComponent(codigo)}` : '';
  const corpo = `
<p style="margin:0 0 16px">${nome ? `Olá, ${esc(nome)}!` : 'Olá!'} Tenho uma notícia boa: o seu exemplar de <b>Além do Silêncio</b> acabou de ser postado e já está a caminho de você. 📦</p>
${etapas(1)}
${codigo
  ? `${caixa(`<span style="color:${C.suave}">Código de rastreio</span><br><b style="font-size:22px;letter-spacing:1px;color:${C.vinho}">${esc(codigo)}</b>`)}
${botao('Acompanhar a entrega', link)}
<p style="margin:0 0 16px;color:${C.suave};font-size:14px">Se o rastreio ainda mostrar "sem informações", é normal nas primeiras horas. Ele atualiza sozinho.</p>`
  : `<p style="margin:0 0 16px">O código de rastreio chega também pelo e-mail do Melhor Envio assim que os Correios liberarem.</p>`}
<p style="margin:0 0 16px"><b>Um convite especial:</b> quando o livro chegar, tire uma foto e me marque no Instagram <a href="https://www.instagram.com/soupatylopes" style="color:${C.vinho};font-weight:bold">@soupatylopes</a>. Vou amar ver essa história alcançando outras vidas!</p>`;
  return {
    assunto: 'Seu livro já está a caminho! 📦',
    html: layout({ preheader: codigo ? `Código de rastreio: ${codigo}` : 'Seu exemplar foi postado.', titulo: 'Seu livro foi postado', corpo }),
  };
}

// 3. Livro entregue (vai quando o Melhor Envio avisa a entrega)
function livroEntregue({ nome }) {
  const corpo = `
<p style="margin:0 0 16px">${nome ? `Olá, ${esc(nome)}!` : 'Olá!'} Segundo os Correios, o seu exemplar de <b>Além do Silêncio</b> chegou. 🤍</p>
${etapas(2)}
<p style="margin:0 0 16px">Espero que cada página seja um abraço. Que você encontre ali a lembrança de que nenhuma história está fora do alcance da graça de Deus.</p>
${caixa(`<b style="color:${C.vinho}">Vou adorar saber o que você achou!</b><br>Tire uma foto com o livro e me marque no Instagram <b>@soupatylopes</b>, ou responda este e-mail contando o que mais tocou o seu coração.`)}
${botao('Ver o Instagram da Paty', 'https://www.instagram.com/soupatylopes')}
<p style="margin:0;color:${C.suave};font-size:14px">Se o livro não chegou ou chegou danificado, responda este e-mail que eu resolvo com você.</p>`;
  return {
    assunto: 'Seu livro chegou! 🤍',
    html: layout({ preheader: 'O seu exemplar de Além do Silêncio foi entregue.', titulo: 'Chegou!', corpo }),
  };
}

// 4. Nova venda (vai para a Paty)
function novaVenda({ cliente, quantidade, frete, total, parcelas, metodo, endereco, pedido, etiquetaUrl, etiquetaAviso, comprovante }) {
  const c = cliente || {};
  const zap = String(c.telefone || '').replace(/\D/g, '');
  const corpo = `
<p style="margin:0 0 16px">Mais um exemplar de <b>Além do Silêncio</b> foi vendido pelo site! 🎉</p>
${tabelaResumo([
  ['Cliente', c.nome],
  ['E-mail', c.email],
  ['WhatsApp', zap],
  ['Quantidade', quantidade ? String(quantidade) : ''],
  ['Envio', frete],
  ['Valor pago', total ? `${brl(total)}${parcelas > 1 ? ` em ${parcelas}x` : ''}` : ''],
  ['Forma', metodo],
  ['Endereço', endereco],
  ['Pedido', pedido],
])}
${etiquetaUrl
  ? `<p style="margin:0 0 8px"><b>A etiqueta já está paga e pronta.</b> É só imprimir, colar no pacote e postar:</p>${botao('Abrir a etiqueta para imprimir', etiquetaUrl)}`
  : `${caixa(`<b style="color:#a3132f">Etiqueta não gerada automaticamente.</b><br>${esc(etiquetaAviso || 'Faça a etiqueta pelo painel do Melhor Envio com os dados acima.')}`)}`}
${zap ? `<p style="margin:0 0 8px;font-size:14px"><a href="https://wa.me/55${esc(zap.replace(/^55/, ''))}" style="color:${C.vinho};font-weight:bold">Chamar o cliente no WhatsApp</a></p>` : ''}
${comprovante ? `<p style="margin:0;font-size:14px"><a href="${esc(comprovante)}" style="color:${C.vinho}">Comprovante do pagamento</a></p>` : ''}`;
  return {
    assunto: `Nova venda${total ? ` · ${brl(total)}` : ''}${c.nome ? ` · ${String(c.nome).slice(0, 40)}` : ''}`,
    html: layout({ preheader: 'Um novo pedido foi pago no site.', titulo: 'Nova venda! 🎉', corpo, assinatura: false }),
  };
}

// ---------- Envio ----------
async function enviar({ para, assunto, html, responderPara }) {
  const chave = process.env.RESEND_API_KEY;
  const to = emails(para);
  if (!chave) return { enviado: false, aviso: 'RESEND_API_KEY não configurada' };
  if (!to) return { enviado: false, aviso: 'Sem e-mail de destino' };
  const reply = emails(responderPara || process.env.POSVENDA_REPLY_TO || process.env.VENDAS_EMAIL_DESTINO || process.env.CONVITE_EMAIL_DESTINO);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONVITE_EMAIL_REMETENTE || 'Paty Lopes <onboarding@resend.dev>',
      to,
      reply_to: reply || undefined,
      subject: assunto,
      html,
    }),
  });
  if (!r.ok) return { enviado: false, aviso: `Resend recusou (${r.status}): ${await r.text()}` };
  return { enviado: true };
}

module.exports = { compraConfirmada, livroPostado, livroEntregue, novaVenda, enviar, primeiroNome, emails, brl };
