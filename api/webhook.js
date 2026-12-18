const { enviarPedido } = require('../lib/pedidos');
const envio = require('../lib/envio');
const posvenda = require('../lib/posvenda');
const { abrir } = require('../lib/dados');

// A InfinitePay avisa aqui quando um pagamento acontece. O aviso não tem assinatura,
// então cada um é conferido na própria InfinitePay (payment_check) antes de valer.
// Depois de confirmado: gera a etiqueta, manda "Compra confirmada" ao cliente e "Nova venda" à Paty.
module.exports = async (req, res) => {
  try {
    const b = req.body || {};
    const q = req.query || {};
    // Nosso número de pedido vem no endereço do aviso (?ref=...). Se faltar, usa o do corpo.
    const ref = String(q.ref || b.order_nsu || '');
    if (!(b.order_nsu && b.transaction_nsu && b.invoice_slug)) return res.status(200).json({ ok: true });

    const r = await fetch('https://api.checkout.infinitepay.io/payment_check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        handle: (process.env.INFINITEPAY_HANDLE || '').replace(/^\$/, ''),
        order_nsu: b.order_nsu,
        transaction_nsu: b.transaction_nsu,
        slug: b.invoice_slug,
      }),
    });
    const p = await r.json();
    if (!(p && p.success && p.paid)) return res.status(200).json({ ok: true });

    const pedido = {
      pedido: ref,
      order_nsu_infinitepay: b.order_nsu,
      status: 'pago',
      pago_em: new Date().toISOString(),
      pagamento: {
        transaction_nsu: b.transaction_nsu,
        fatura: b.invoice_slug,
        valor: p.amount / 100,
        valor_pago: p.paid_amount / 100,
        parcelas: p.installments,
        metodo: p.capture_method,
        comprovante: b.receipt_url,
      },
    };

    // Paga e gera a etiqueta no Melhor Envio, se o envio foi colocado no carrinho no checkout.
    const m = /^LIVRO-\d+-([0-9a-f-]{36})$/i.exec(ref);
    const meId = m && envio.configurado() ? m[1] : null;
    if (meId) {
      // Aviso repetido da InfinitePay: se a etiqueta já saiu do carrinho, este pedido já foi
      // processado (e-mails enviados). Não faz nada de novo.
      let antes = null;
      try { antes = await envio.situacao(meId); } catch (e) {}
      if (antes && antes !== 'pending' && q.forcar !== '1') {
        console.log('Aviso repetido ignorado', ref, antes);
        return res.status(200).json({ ok: true, repetido: true });
      }
      try {
        pedido.etiqueta = await envio.pagarEGerar(meId);
      } catch (e) {
        pedido.etiqueta = { id: meId, aviso: `Erro ao gerar a etiqueta: ${e.message}` };
      }
    } else {
      pedido.etiqueta = { aviso: 'Sem envio no carrinho do Melhor Envio. Faça a etiqueta pelo painel.' };
    }

    // Dados do cliente para os e-mails (do checkout, assinados) + código de rastreio, se já existir.
    const d = abrir(ref, q.d, q.s);
    const ctx = await posvenda.montarContexto({ d, meId, etiqueta: pedido.etiqueta });

    // Cada e-mail é independente: se um falhar, o resto continua.
    try {
      pedido.email_cliente = await posvenda.enviarCompraConfirmada(ctx, pedido.pagamento);
    } catch (e) {
      pedido.email_cliente = { enviado: false, aviso: `Erro no e-mail de compra: ${e.message}` };
    }
    try {
      pedido.email_paty = await posvenda.enviarNovaVenda(ctx, { ref, pagamento: pedido.pagamento, etiqueta: pedido.etiqueta });
    } catch (e) {
      pedido.email_paty = { enviado: false, aviso: `Erro no aviso de venda: ${e.message}` };
    }

    // Aparece em Vercel > seu projeto > Logs
    console.log('PEDIDO PAGO', JSON.stringify(pedido));
    await enviarPedido(pedido);
  } catch (e) {
    console.error('Erro no webhook:', e.message);
  }
  return res.status(200).json({ ok: true });
};
