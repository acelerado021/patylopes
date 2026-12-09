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

## 4. Depois de cada venda
- Chega o e-mail de "Nova venda" (se o Resend estiver configurado) com os dados do cliente e o link da etiqueta.
- Mantenha saldo na carteira do Melhor Envio: é dele que sai o pagamento da etiqueta.
- Sem os `REM_*` ou sem saldo, a etiqueta é feita à mão no painel do Melhor Envio.
- Para o aviso de postagem: no Melhor Envio, cadastre o webhook `https://SEU-SITE/api/rastreio` e copie o segredo do aplicativo para `ME_APP_SECRET`.

## Segurança
- Nunca coloque chaves dentro dos arquivos do site nem mande em conversas.
- Se uma chave vazar, gere outra no painel do serviço e atualize na Vercel.
