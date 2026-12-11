# Lufus — tickets reais na Triagem existente (v2)

Preserve seu `.env` e o backend atualizado. Substitua o frontend (não copie node_modules); se extrair sobre a versão antiga, apague `src/features/triagem/TicketsEmailPage.jsx`.

```powershell
npm ci
npm run dev
```

Configure `VITE_AUTH_URL=http://localhost:8000` e `VITE_POSTGREST_URL=http://localhost:3001` conforme seu ambiente. Acesse **Triagem → Triagem e Monitoramento** (`/triagem`) após login real com função operacional. A listagem usa `GET /tickets`, atualiza a cada 5 s e inclui os tickets importados do Mailpit. Abra o ticket na página de detalhes já existente. A consulta de tickets do Gerenciamento usa a mesma fonte real. O item de menu e a página “Tickets por e-mail” foram removidos; o envio é feito exclusivamente pelo script no backend. Consulte o LEIA-PRIMEIRO.md do backend para migração de status e comandos.

Nesta etapa o registro e a consulta são reais. As operações de triagem simuladas não são executadas sobre tickets reais: os botões de alteração estão bloqueados para eles. O modo de demonstração MSW continua disponível no DevToolbar. Demandas, atribuição e relatórios ainda não foram migrados; o dashboard pode exibir indicadores de demonstração, identificados na interface. O prefixo `real-` das rotas evita colisão de IDs com registros simulados; o id real não é alterado no banco.
