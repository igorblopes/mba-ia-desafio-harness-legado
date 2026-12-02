# 07 — Preparação para o Isolamento

> Passo 5 · 2026-12-02. Projeto de isolamento: [architecture/07](../architecture/07-isolation-design.md). **O isolamento entre cópias NÃO está implementado nem validado.** Duas cópias com os valores padrão colidem nas portas 4000/5173/5432 e na pasta de anexos; a segunda subida falha com "porta ocupada" (sem afetar a primeira).

## 1. Recursos

| Recurso | Ref. | Configuração atual | Parametrização disponível | Isolamento futuro (Passo 6) |
|---|---|---|---|---|
| Porta da API | I-01 | 4000 | `BALCAO_API_PORT` → `PORT` do `.env`, `VITE_API_URL`, sondagem | Alocação dinâmica persistida em `instance.json` |
| Porta do front | I-02 | 5173, `--strictPort` | `BALCAO_WEB_PORT` | idem |
| Porta do Postgres | I-03 | `127.0.0.1:5432` | `BALCAO_DB_PORT` → compose e `DATABASE_URL` | idem |
| Origem CORS | I-04 | fixa no código (`localhost:5173`) | **nenhuma** | `CORS_ORIGIN` em `api/src/config` |
| URL da API no front | I-05 | injetada (`VITE_API_URL`) pelo harness | já derivada da porta da API | leitura só em `web/src/config/` (G5) |
| Instância Postgres / projeto Compose | I-06, I-07 | um container por projeto; projeto = nome da pasta, sempre com `-p` | `BALCAO_COMPOSE_PROJECT` | `balcao-<slug>-<hash8>` |
| Volume | I-08 | `<projeto>_pgdata` | segue o projeto | segue o ID |
| Container / rede | I-09 | `<projeto>-db-1`, `<projeto>_default` | segue o projeto | segue o ID |
| Nome do banco | I-10 | `balcao` | `BALCAO_DB_NAME` → `POSTGRES_DB`, `.env`, healthcheck | `balcao_<slug>_<hash>` |
| Banco de testes | I-11 | `<banco>_test`, criado pela subida | segue o nome do banco | idem |
| Dados da seed / fila de triagem | I-13, I-14 | no banco da cópia | seguem o banco | — |
| Worker | I-15 | 1 processo por cópia, registrado | ligado ao `.env` da cópia | validar com duas cópias |
| Pasta de anexos | I-16 | `/tmp/balcao/uploads` (**compartilhada**) | chave `UPLOAD_DIR` preservada se o usuário mudar | `<raiz>/.balcao/uploads` gerenciada |
| `api/.env` | I-19 | por cópia, chaves gerenciadas | `managedValues()` | + `UPLOAD_DIR`, `CORS_ORIGIN` |
| `node_modules` | I-20 | por cópia e pacote, carimbo | — | — |
| Processos | I-21 | grupo próprio; registro com caminho da cópia; propriedade validada | — | ISO-10/11 |
| Encerramento | I-22 | só PIDs validados e projeto Compose explícito; nunca por porta | — | ISO-06 |
| Estado do harness | H-01 | `.balcao/` dentro da cópia (ignorado) | — | + ID da instância |
| Logs | — | `.balcao/logs/` dentro da cópia | — | — |
| Arquivos temporários | — | escritas atômicas em `.balcao/`; nada em `/tmp` pelo harness (exceto `test:env`, em `mkdtemp`) | — | — |
| Filas, caches, schemas | — | não existem filas próprias (a "fila" é a tabela `Ticket`); schema único `public` | — | — |

## 2. Pontos de extensão para o Passo 6

1. `context.mjs › resolveConfig()`: único lugar que decide portas, banco e projeto. O Passo 6 troca os padrões por `instance.mjs` (ID) e `ports.mjs` (alocação), mantendo `BALCAO_*` como sobrescrita.
2. `envfile.mjs › managedValues()`: acrescentar `UPLOAD_DIR` e `CORS_ORIGIN` às chaves gerenciadas.
3. `.balcao/instance.json`: já é a fonte de `down`/`status`; ganhará `id`, `slug` e a verificação "pasta movida" (R-33).
4. `up.mjs › ensurePortFree`: hoje falha; no Passo 6 realoca uma vez (architecture/05 §7).
5. `docker-compose.yml`: já parametrizado por `BALCAO_DB_PORT`/`BALCAO_DB_NAME`; nenhum nome fixo de container, rede ou volume.
6. `lifecycle.mjs`: a cópia descartável já é independente; o Passo 6 acrescenta cenários ISO com duas cópias.

## 3. O que não foi introduzido

Nenhum nome global fixo novo (o projeto Compose deriva da pasta), nenhum caminho absoluto de máquina (tudo resolvido a partir do caminho do script), nenhum comando de encerramento abrangente, nenhum recurso compartilhado novo. A dependência remanescente de recursos compartilhados é a mesma da baseline: portas padrão e `/tmp/balcao/uploads`.

## 4. Evidências necessárias no Passo 6

Saídas de duas subidas com portas, banco, container, volume e anexos diferentes; `docker ps`; login pelo front nas duas (CORS); chamado de A ausente em B e triado só por A; `down` em B com `GET /api/health` de A respondendo; caixa-preta 51/51 contra as duas; `test:env` sem regressão.

## Atualização do Passo 6 (2026-12-02)

Os pontos de extensão acima foram usados como previsto (`lib/instance.mjs`, `lib/ports.mjs`, `managedValues()`, `instance.json` com `id`, realocação em vez de falha, cenários ISO). O isolamento está implementado e validado: [isolation/10](../isolation/10-isolation-summary.md). Este documento fica como registro do estado do Passo 5.
