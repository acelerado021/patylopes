// Leva os dados do pedido (nome, e-mail, frete, endereço) do checkout até o aviso de pagamento,
// dentro do endereço do aviso, com assinatura para ninguém conseguir alterar.
// Assim os e-mails saem mesmo sem banco de dados e mesmo se o Melhor Envio não estiver configurado.
const crypto = require('crypto');

const segredo = () =>
  process.env.PEDIDOS_SEGREDO || process.env.INFINITEPAY_API_KEY || process.env.ME_TOKEN || process.env.RESEND_API_KEY || '';

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64url');
const assinar = (texto) => crypto.createHmac('sha256', segredo()).update(texto).digest('base64url').slice(0, 32);

function empacotar(ref, dados) {
  const d = b64(JSON.stringify(dados));
  return { d, s: assinar(`${ref}.${d}`) };
}

function abrir(ref, d, s) {
  if (!d || !s || !segredo()) return null;
  const esperado = assinar(`${ref}.${d}`);
  const a = Buffer.from(String(s));
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(String(d), 'base64url').toString('utf8')); } catch (e) { return null; }
}

module.exports = { empacotar, abrir };
