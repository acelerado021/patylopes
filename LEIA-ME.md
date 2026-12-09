# Além do Silêncio: como deixar a loja funcionando

## O que tem nesta pasta
- `index.html`: a página de vendas (já ligada às funções abaixo)
- `api/frete.js`: calcula o frete pelo Melhor Envio (só Correios PAC e SEDEX)
- `api/checkout.js`: cria o link de pagamento na InfinitePay (Pix e cartão)
- `api/webhook.js`: recebe o aviso de pagamento, gera a etiqueta e manda os e-mails
- `api/rastreio.js`: avisa o cliente por e-mail quando o livro é postado
- `lib/`: arquivos de apoio (frete, etiqueta, e-mails e pedidos)
- `.env.example`: lista das variáveis que você cadastra na Vercel

## 1. Cadastrar as variáveis na Vercel
Vercel > projeto **patylopes** > Settings > Environment Variables. Crie cada item do `.env.example`.
Chaves, CPF, telefone e endereço vão **só na Vercel** (marque como *Sensitive*), nunca no GitHub: este repositório é público.

Mínimo para vender:
- `INFINITEPAY_HANDLE`, `INFINITEPAY_API_KEY`
- `SITE_URL` (ex.: `https://patylopes.vercel.app`, ou o domínio próprio quando estiver ligado)
- `PRECO`
- `ME_TOKEN`, `ME_SANDBOX`, `ME_CONTATO`, `CEP_ORIGEM`, `PESO_KG`, `LARGURA_CM`, `ALTURA_CM`, `COMPRIMENTO_CM`

Para a etiqueta sair sozinha: todos os `REM_*`.
Para os e-mails (confirmação, rastreio e aviso de venda): `RESEND_API_KEY` e `VENDAS_EMAIL_DESTINO`.

Depois de mexer nas variáveis: Deployments > ⋯ > **Redeploy**.

## 2. Colocar o preço no index.html
No fim do arquivo, no `CONFIG`, troque `preco:0` pelo mesmo valor do `PRECO` (ex.: `preco:59.90`).
Enquanto estiver `0`, a página mostra "Preço em breve" e o botão de compra não abre o pagamento.

## 3. Testar antes de vender
A InfinitePay não tem ambiente de teste: o pagamento é real.
1. Coloque `PRECO=1.00` na Vercel e `preco:1.00` no index.html, só para o teste.
2. Calcule o frete, preencha os dados, finalize e pague com Pix.
3. Confira: volta ao site com "Pagamento recebido", e em Vercel > Logs aparecem "PEDIDO CRIADO" e "PEDIDO PAGO".
4. Volte o preço verdadeiro nos dois lugares.

## 4. E-mails automáticos
Todos saem pelo Resend (`RESEND_API_KEY`), nas cores do site, com a assinatura da Paty:

| Quando | Para quem | Assunto |
|---|---|---|
| Pagamento aprovado | Cliente | Compra confirmada! Obrigada pelo seu pedido 🤍 (resumo, endereço e, se já gerado, o código de rastreio) |
| Pagamento aprovado | Paty (`VENDAS_EMAIL_DESTINO`) | Nova venda (dados do cliente, valor, link da etiqueta e botão do WhatsApp) |
| Livro postado | Cliente | Seu livro já está a caminho! 📦 (código e botão de rastreio) |
| Livro entregue | Cliente | Seu livro chegou! 🤍 (convite para marcar @soupatylopes) |

Os dois primeiros funcionam mesmo sem o Melhor Envio. Os de postagem e entrega precisam do aviso do Melhor Envio:
Melhor Envio > Integrações > Área Dev. > seu aplicativo > Novo Webhook com o endereço `https://SEU-SITE/api/rastreio`
(eventos "pedido postado" e "pedido entregue"). Copie o segredo do aplicativo para `ME_APP_SECRET`.

Sem domínio verificado no Resend, os e-mails saem de `onboarding@resend.dev` e o Resend só entrega para o e-mail da própria conta.
Para mandar aos clientes, verifique o domínio no Resend e preencha `CONVITE_EMAIL_REMETENTE` (ex.: `Paty Lopes <contato@SEUDOMINIO.com.br>`).

## 5. Depois de cada venda
- Mantenha saldo na carteira do Melhor Envio: é dele que sai o pagamento da etiqueta.
- Sem os `REM_*` ou sem saldo, a etiqueta é feita à mão no painel do Melhor Envio (o e-mail de nova venda avisa).

## Segurança
- Nunca coloque chaves dentro dos arquivos do site nem mande em conversas.
- Se uma chave vazar, gere outra no painel do serviço e atualize na Vercel.
