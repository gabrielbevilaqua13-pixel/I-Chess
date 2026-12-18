# Mestre Interior na Cloudflare

Use a pasta `lichess-learn-loop-main` como raiz do projeto. O modo estático inclui o Stockfish Lite e dispensa um servidor Node em produção. A compilação tradicional com Nitro continua disponível.

## Publicação

1. Use Bun 1.4.4. Execute `bun install --frozen-lockfile`.
2. Defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no ambiente de compilação ou em `.env.cloudflare.local`. Use apenas a chave pública publicável do Supabase. Os valores ficam visíveis no navegador. Nunca use uma chave secreta ou service_role.
3. Execute `bun run build:cloudflare`. O comando verifica o Stockfish, gera a página inicial e executa os testes. Confira os tipos com `bunx tsc --noEmit`.
4. Para Workers, execute `bunx wrangler deploy` na raiz indicada acima, com a conta Cloudflare autenticada. A configuração em wrangler.jsonc envia somente dist/client e ativa a navegação direta por URL. Para Pages com upload direto, compacte o conteúdo de dist/client com index.html na raiz e envie o ZIP no painel de Workers & Pages. Escolha somente um destino.
5. Em Supabase → Authentication → URL Configuration, adicione o endereço HTTPS publicado com barra final a Redirect URLs. Mantenha a URL anterior durante a validação. Teste a confirmação por e-mail antes de mudar Site URL.

## Verificação

Abra /login diretamente, confira o formulário, recarregue /?modo=perfil e analise uma partida concluída. Entrando com sua conta, resolva um exercício e verifique a data da próxima revisão. Os exercícios e prazos ficam no armazenamento local por conta e perfil. A troca de domínio não transfere dados locais do Render. A análise de visitantes continua temporária.
