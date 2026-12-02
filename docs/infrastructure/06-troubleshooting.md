# 06 — Solução de Problemas

> Passo 5 · 2026-12-02. Toda falha da subida termina com `ERRO [etapa]: causa`, seguido de esperado/encontrado, fim do log, caminho do log e "Como resolver". `npm run status` mostra o estado real de cada componente.

| Mensagem / sintoma | Causa provável | Recuperação segura |
|---|---|---|
| `ERRO [pré-requisitos]: … Node.js` (código 2) | Node < 22.12 | `nvm install 22 && nvm use 22` (há `.nvmrc`); repetir |
| `… Docker` / `Docker Compose` / `Docker daemon` (código 2) | Docker ausente, sem plugin Compose v2 ou daemon parado/sem permissão | Instalar/iniciar o Docker; adicionar o usuário ao grupo `docker` |
| `… Git` (código 2) | Pasta não é cópia Git ou o script foi chamado de outra cópia | Rodar dentro de um clone |
| `ERRO [configuração]: api/.env contém valores inválidos` (código 2) | Ex.: `AI_MODE` fora de `fake`/`openai`, `openai` sem chave, `UPLOAD_DIR` relativo | Corrigir a chave indicada; nada foi alterado |
| `ERRO [configuração]: variáveis BALCAO_* inválidas` (código 2) | Porta não inteira/fora de 1024–65535, repetida, nome de banco inválido | Corrigir ou remover a variável |
| `ERRO [processos]: há processos desta cópia sem registro do harness` | API/worker/front iniciados à mão (`npm run dev`) ou `.balcao/` apagado com serviços no ar | Encerrar os PIDs listados (Ctrl+C no terminal deles ou `kill <PID>`, nunca `kill -9` em massa) |
| `ERRO [banco de dados \| api \| web]: porta N ocupada por um processo que não pertence a este ambiente` | Outro programa ou outra cópia na porta | `lsof -i :N` ou `ss -ltnp`; encerrar o dono se for seguro, ou `npm run down` na outra cópia. O harness não encerra processos pela porta |
| `ERRO [dependências]: npm ci falhou` | Rede, registry, manifest fora de sincronia com o lock | Ler `.balcao/logs/install-<pacote>.log`; não usar `npm install` |
| `ERRO [dependências]: npm ci alterou <lockfile>` | npm de outra versão reescreveu o lock | `git checkout -- <lockfile>`; usar o npm do Node 22 |
| `ERRO [banco de dados]: Postgres não ficou saudável` | Disco, imagem, volume incompatível | `docker compose -p <projeto> logs db`; corrigir e repetir. **Não** usar `down -v` sem querer perder os dados |
| `ERRO [migrations]` | SQL inválido numa migration nova, banco inconsistente | Ler `.balcao/logs/migrate.log`. Se o Prisma marcou a migration como falha (P3018/P3009), corrigir e usar `npx prisma migrate resolve` dentro de `api/`; em dados descartáveis, `npm run down -- --purge` |
| `ERRO [seed]` | Erro no `seed.ts` ou banco | Corrigir; a seed pode ser repetida |
| `ERRO [api \| worker \| web]: … não ficou pronto` | Erro de inicialização, timeout | Ler o fim do log mostrado; `npm run up` de novo (banco e dados mantidos). Máquina lenta: `BALCAO_TIMEOUT_API_MS=120000 npm run up` |
| `Status: DEGRADED` no `status` | Um serviço caiu | `npm run up` reinicia só o que caiu |
| `Último registro: failed` | A última subida falhou ou foi interrompida | Corrigir a causa; `npm run up` ou `npm run down` |
| `AVISO: Windows nativo não foi validado` | Rodando no Windows sem WSL | Usar WSL 2 com o clone dentro do Linux (Q-27) |
| `registro descartado: PID … não pertence a esta cópia` no `down` | PID reciclado pelo sistema | Nenhuma: o processo alheio foi preservado |
| `processo desta cópia sem registro, não encerrado` no `down` | Processo iniciado fora do harness | Encerrar manualmente o PID indicado |
| Chamado parado em "Em triagem" | Worker caído | `npm run status` → `npm run up` |
| Erro de CORS no navegador | Front aberto por `127.0.0.1` | Abrir por `http://localhost:5173` |
| Anexos sumiram | `/tmp/balcao/uploads` é limpo no reboot | Comportamento preexistente; pasta por cópia no Passo 6 |

## Procedimentos que não devem ser usados

- `kill -9` por porta, `pkill node`, `killall node`: podem encerrar processos de outras cópias ou projetos.
- `docker compose down -v` sem `-p`, `docker system prune`, `docker volume prune`: apagam recursos de outros projetos ou os dados.
- `npm install` sem argumento: pode reescrever lockfiles.
- Apagar `.balcao/` com serviços no ar: o harness perde o registro e passa a recusar a subida até os processos serem encerrados.

Essas orientações divergem do `CLAUDE.md` atual (VIO-040, BASE-FAIL-007), que será reescrito no Passo 12.
