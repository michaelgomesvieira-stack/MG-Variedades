# MG VARIEDADES — GitHub + Vercel

Versão exportada do aplicativo publicado. Mantém a interface original, a busca de ofertas em reais, a ordenação crescente/decrescente, filtros por loja e preço, favoritos e links para as lojas ou Google Shopping.

## Publicação com pesquisa automática

1. Crie um repositório no [GitHub](https://github.com/new) (nome sugerido: `mg-variedades`).
2. Extraia o ZIP. Envie **todos os arquivos e pastas** do conteúdo extraído para a raiz do repositório, inclusive `.gitignore` e `.env.example`. Não envie nenhuma chave real nem arquivo `.env.local`.
3. Abra [Vercel](https://vercel.com/new), conecte sua conta GitHub e importe o repositório. O arquivo `vercel.json` define a pasta pública e as configurações de publicação. Se aparecer a seleção de framework, use **Other** (Outro).
4. Antes do primeiro deploy, em **Environment Variables**, crie `SERPAPI_API_KEY`, marque como **Sensitive** para Production e informe a chave privada da sua conta SerpApi. Não coloque a chave no código HTML ou no GitHub.
5. Clique em **Deploy**. Se a variável for adicionada depois, faça um novo deploy do projeto. Acesse o domínio gerado pela Vercel.
6. Teste uma busca, por exemplo `furadeira Bosch GSB 13 RE`. O endpoint `/api/status` indica somente se o segredo foi configurado; para validar a chave e o funcionamento real, é necessário pesquisar um produto.

Com GitHub conectado à Vercel, novos commits na branch de produção geram uma nova publicação. O plano da Vercel deve ser adequado ao uso efetivo do site; para uso comercial, confira os termos e os planos disponíveis.

## Por que não usar GitHub Pages sozinho?

O GitHub Pages serve arquivos estáticos, mas não executa as funções `api/search.js` e `api/status.js`. Portanto, é indicado usar GitHub para guardar o código e Vercel para hospedar o front-end e a API no mesmo domínio. Sem um servidor configurado, a pesquisa automática não funciona e os links de busca direto nas lojas ficam disponíveis como alternativa. Para testar apenas o layout, abra `public/index.html`.

## Estrutura

- `public/index.html`: interface original, responsiva.
- `api/search.js`: função Node.js, rota `/api/search`.
- `api/status.js`: função de status, sem expor o valor da chave.
- `lib/price-search.js`: consulta à SerpApi e seleção/ordenação das ofertas.
- `vercel.json`: configurações da publicação na Vercel.
- `.env.example`: exemplo sem credenciais; `.gitignore`: exclui arquivos locais de chaves.
- `test/search.test.js`: testes automáticos com respostas simuladas (não consomem o plano SerpApi).

## Teste local (Node.js 22)

Opcionalmente copie `.env.example` para `.env.local` e preencha o segredo apenas no seu computador. Na pasta do projeto:

```bash
npm test
npm run dev
```

Abra `http://localhost:3000`. Sem a chave, o sistema pode pesquisar diretamente nas lojas e incluir preços conferidos manualmente, sem apresentar ofertas fictícias.

## Observações sobre preços e segurança

- A consulta automática usa uma chave SerpApi da sua conta. A instalação no novo servidor não transfere o segredo já cadastrado na hospedagem anterior.
- Cada consulta pode consumir créditos do seu plano; acompanhe o consumo. Não existe garantia de resultados para todas as plataformas e produtos. O frete não é calculado pelo aplicativo, e valores/estoques mudam. Confira o produto e os detalhes da oferta antes de comprar.
- O link leva diretamente à loja quando disponível; caso contrário, abre a oferta no Google Shopping ou a pesquisa da loja.
- Favoritos e preços manuais ficam no navegador do usuário. Não são sincronizados entre dispositivos.
- O pacote não contém credenciais reais, dados dos usuários ou metadados de acesso da hospedagem original.

Documentação: [Vercel Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js) · [Variáveis sensíveis](https://vercel.com/docs/environment-variables/sensitive-environment-variables) · [GitHub Pages](https://docs.github.com/pt/pages/getting-started-with-github-pages/creating-a-github-pages-site)
