# MG VARIEDADES — comparador profissional

Aplicativo público publicado pela Vercel a partir do GitHub. A pesquisa automática utiliza SerpApi exclusivamente no servidor. Os visitantes não precisam se cadastrar para comparar preços.

## Recursos disponíveis

- Pesquisa, filtros por loja, faixa de preço, marca, descrição, avaliação, desconto e condição usada identificada; sugestões locais, pesquisas recentes e modo escuro.
- Comparação lado a lado de até quatro ofertas, com aviso para descrições distintas. O menor preço se refere aos resultados retornados, não a todos os vendedores existentes.
- Frete e total **somente quando informados pela fonte**; a consulta por CEP usa ViaCEP para obter município/UF e direcionar a região da pesquisa SerpApi. Não é uma cotação de frete ao endereço; o vendedor confirma o preço total e a entrega.
- Favoritos, preço manual, links de compartilhamento e histórico de observações neste dispositivo; quando o banco é ativado, histórico compartilhado de observações reais.
- Alertas de meta locais (verificados em novas consultas) e, após configuração, possibilidade de notificações Web Push com o app fechado.
- Cache temporário, proteção de frequência, limites ajustáveis, métricas agregadas, painel administrativo e integração de links de afiliados.
- Ícones de instalação e interface responsiva. O service worker não guarda HTML nem ofertas em cache para evitar servir preços desatualizados.

## Publicação regular

O GitHub está conectado à Vercel. Um commit em main aciona uma implantação; o build roda `npm test`. Preserve `SERPAPI_API_KEY` como variável secreta de Production. Não coloque chaves no GitHub ou no código cliente. Para rotacionar a chave SerpApi, gere uma nova no painel do provedor, substitua a variável na Vercel, implante novamente, teste a pesquisa e só então revogue a anterior.

### Ambiente de teste

Node.js 22:
```bash
npm ci
npm test
npm run dev
```
Acesse `http://localhost:3000`. O teste usa respostas simuladas e não consome créditos de pesquisa. Sem chave, o app fornece os links das lojas sem inventar ofertas.

## Proteção e créditos

| Variável | Padrão |
|---|---|
| MG_CACHE_SECONDS | 600 (10 minutos) |
| MG_SEARCH_PER_5_MIN | 20 por visitante (ou grupo de IP) em 5 minutos |
| MG_DAILY_API_LIMIT | 30 consultas ao provedor/dia |
| MG_RATE_SALT | Defina segredo aleatório para derivar identificadores de limitação |

Sem Supabase, os controles e métricas são **por instância temporária** da Vercel, não um teto financeiro global. Com Supabase e SQL instalados, o cache e os limites passam a ser compartilhados; mantenha o limite diário compatível com a cota mensal do seu plano SerpApi, incluindo alertas. Considere configurar também limites/alertas de consumo no provedor e Firewall da Vercel. O banco configurado mas indisponível bloqueia novas solicitações para proteger a cota.

## Afiliados (ativação posterior)

A integração está preparada, mas nenhum link ou identificação foi presumido. Confirme os requisitos de cada um dos programas e da hospedagem antes de ativar a monetização. A Vercel Hobby é destinada a uso pessoal/não comercial; use um plano ou hospedagem compatível com essa atividade. Não foi feita contratação.

A variável **MG_AFFILIATES_JSON**, configurada na Vercel, aceita configurações por loja:
- IDs: `ml`, `amazon`, `magalu`, `casas`, `shopee`, `kabum`.
- `hosts`: lista de hospedeiros exatos dos links oficiais emitidos pelo programa.
- `links`: mapeamento de uma URL original exatamente como retornada pelo comparador para um link de afiliado oficial da **mesma oferta**.
- `template`: se o programa permitir deep links automáticos, o modelo aprovado pode incluir `{url}` (substituído por URL codificada). O modelo só é aplicado quando o link original leva ao domínio oficial da loja. Não invente os parâmetros de campanhas nem use links de produto diferente.

Exemplo **ilustrativo**, domínios fictícios; não é um link de afiliado válido:
```json
{
  "amazon": {
    "hosts": ["rede-oficial.example"],
    "links": {
      "https://www.amazon.com.br/dp/PRODUTO": "https://rede-oficial.example/link-gerado-no-programa"
    }
  }
}
```
Só configure templates efetivamente aprovados por cada rede. Se não existir link de afiliado para a oferta, o usuário continua indo à loja ou ao Google Shopping sem atribuição de comissão. O aplicativo sinaliza links afiliados e conta cliques, não vendas ou comissões; confirme a atribuição e pagamentos nos painéis oficiais de afiliados.

## Painel administrativo

1. Na Vercel, adicione `MG_ADMIN_TOKEN` em Production, em formato Secret. Gere um token aleatório forte de pelo menos 24 caracteres, por exemplo usando um gerenciador de senhas. Nunca compartilhe o token.
2. Faça novo deploy e abra `/admin.html`. O token é enviado em Authorization e mantido apenas em memória até sair ou recarregar.
3. Confira acessos, pesquisas, consultas ao provedor, acertos de cache, cliques e notificações. Sem banco os dados são **temporários por instância**, não globais nem contagem de pessoas únicas. A API de administração retorna 503 sem configuração.

## Supabase (preparado; não criado)

Crie um projeto dedicado apenas quando desejar. No SQL Editor desse projeto, execute `supabase/setup.sql`. O script concede acesso apenas à função de servidor (service_role) e habilita RLS sem acesso público em todas as tabelas. Não execute em projetos de outros aplicativos. Confirme que a Data API está habilitada e apenas as permissões indicadas foram concedidas. Verifique o banco antes de publicar as chaves.

Adicione estas variáveis **somente no servidor** Vercel:
- `MG_SUPABASE_URL`: URL do projeto.
- `MG_SUPABASE_SECRET`: chave secreta do servidor (ou chave service_role legada), nunca no navegador.
- `MG_RATE_SALT`: segredo aleatório para pseudonimizar o endereço técnico do cliente.

Depois do deploy, verifique a busca, o cache global, o painel e o histórico. O SQL não foi executado em banco remoto nesta atualização. O histórico compartilhado inicia somente a partir das novas consultas, sem retroagir preços.

## Alertas automáticos / Web Push

O armazenamento e o agendador são opcionais até que o Supabase esteja pronto. A página mostra honestamente a verificação local quando desativado.

1. Execute `node scripts/generate-push-keys.mjs` **uma única vez** em ambiente privado. Guarde as chaves; não versione a saída.
2. Configure `MG_VAPID_PUBLIC`, `MG_VAPID_PRIVATE` (Secret), `MG_VAPID_SUBJECT` (contato de operação no formato `mailto:...`), `CRON_SECRET` (segredo aleatório de ao menos 24 caracteres) na Vercel.
3. Configure uma rotina de agendamento na hospedagem que invoque `GET /api/cron` diariamente com `Authorization: Bearer <CRON_SECRET>`. Não foi ativado agendamento automático neste commit. Ajuste MG_ALERT_INTERVAL_HOURS e MG_ALERT_QUERY_LIMIT à cota do provedor; por padrão são até 3 pesquisas únicas por execução e 24h entre verificações, com fila limitada. Escolha frequência e capacidade compatíveis com o volume de alertas.
4. Depois de validar o agendamento, abra o app instalado no dispositivo, salve um alerta e toque **Ativar notificações**. Conceda permissão no aparelho. O suporte depende do navegador/sistema e, no iPhone, da instalação na tela inicial e dos requisitos do iOS.
5. Teste uma meta com oferta real, confirme que chegou uma notificação com o aplicativo fechado e que a exclusão do alerta remove o registro. Não use os alertas como garantia de preço ou estoque.

A rotina não consulta todos os produtos continuamente. Verifica alertas de forma limitada, sem ultrapassar o orçamento de consultas configurado. O servidor aceita inscrições Web Push apenas de hosts conhecidos e usa uma identificação técnica aleatória por dispositivo para alterar/remover alertas. Nunca registre o endpoint ou chaves push em logs públicos.

## Links oficiais

- [SerpApi Google Shopping](https://serpapi.com/google-shopping-api) (ofertas e localização de pesquisa)
- [ViaCEP](https://viacep.com.br/) (município por CEP)
- [Supabase Data API](https://supabase.com/docs/guides/api/securing-your-api)
- [Vercel planos](https://vercel.com/docs/plans) e [termos](https://vercel.com/legal/terms)
- [Web Push](https://github.com/web-push-libs/web-push)
