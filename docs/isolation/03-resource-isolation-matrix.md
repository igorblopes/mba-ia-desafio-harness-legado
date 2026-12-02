# 03 — Matriz de Isolamento dos Recursos

> Inventário definitivo do Passo 6. Base: [architecture/07 §2](../architecture/07-isolation-design.md) (I-01..I-26, H-01..H-04) e [infrastructure/07](../infrastructure/07-isolation-readiness.md). Novos recursos do Passo 6: H-05..H-08. Evidências: cenários ISO de [07](07-isolation-validation.md).

Classes: **EX** exclusivo por cópia · **CI** compartilhado intencionalmente · **CV** compartilhado involuntariamente (risco) · **IL** compartilhado com isolamento lógico · **DC** dependente de configuração · **NA** não aplicável.

## 1. Inventário

| # | Recurso | Ref. | Proprietário | Escopo antes (P5) | Risco de colisão antes | Estratégia implementada | Classe | Validação | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Porta HTTP da API | I-01 | cópia | 4000 fixa (sobrescrevível) | **Alto** | Sequência determinística por id na faixa 20000–32767, gravada; realoca com limite | EX | ISO-004, 005, 018 | VALIDADO |
| 2 | Porta do front (Vite) | I-02 | cópia | 5173 `--strictPort` | **Alto** | Idem; `--strictPort` mantido | EX | ISO-005, 018c | VALIDADO |
| 3 | Porta do Postgres | I-03 | cópia | `127.0.0.1:5432` | **Alto** | Idem; publicada só em `127.0.0.1` | EX | ISO-005, 006 | VALIDADO |
| 4 | Origem CORS | I-04 | cópia | fixa no código (`localhost:5173`) | **Alto** (front de B recusado) | `CORS_ORIGIN` por cópia em `api/.env`, lida em `api/src/config/env.ts` | EX | ISO-011, 012; verificação na subida | VALIDADO |
| 5 | URL da API no front | I-05 | cópia | injetada | Baixo | `VITE_API_URL=http://localhost:<porta da API>` no processo do Vite | EX | ISO-011 | VALIDADO |
| 6 | Instância Postgres (container) | I-06 | cópia | `<pasta>-db-1` | Médio (pastas homônimas) | Container do projeto `balcao-<id>`, rótulos `dev.balcao.instance` e `working_dir` | EX | ISO-006 | VALIDADO |
| 7 | Projeto Compose | I-07 | cópia | nome da pasta | Médio | `balcao-<id>`, sempre com `-p`; dono conferido pelo rótulo `working_dir` | EX | ISO-002, 006 | VALIDADO |
| 8 | Volume de dados | I-08 | cópia | `<pasta>_pgdata` | Médio | `balcao-<id>_pgdata` com rótulo da instância; mantido no `down`; `--purge` só apaga com rótulo próprio | EX | ISO-006, 015, 016 | VALIDADO |
| 9 | Rede | I-09 | cópia | `<pasta>_default` | Médio | `balcao-<id>_default` (sem redes externas) | EX | ISO-006 | VALIDADO |
| 10 | Nome do banco | I-10 | cópia | `balcao` | Baixo (Postgres próprio) | `balcao_<slug>_<hash>` | EX | ISO-008 | VALIDADO |
| 11 | Banco de testes de integração | I-11 | cópia | `balcao_test` | Baixo | `<banco>_test` no Postgres da cópia | EX | ISO-008 | VALIDADO |
| 12 | Schemas | — | cópia | `public` | — | `public` do banco da cópia | EX | ISO-008 | VALIDADO |
| 13 | Credenciais do Postgres | I-12 | — | `balcao/balcao` | — | Compartilhadas (públicas de dev); cada uma só abre o Postgres da própria cópia | CI | ISO-008 | VALIDADO |
| 14 | Migrations | — | cópia | no banco configurado | Baixo | `assertTarget` confere host:porta da cópia antes de migrar | EX | ISO-008 | VALIDADO |
| 15 | Seed / dados de negócio | I-13 | cópia | banco da cópia | — | Idem; idempotente | EX | ISO-007, 008 | VALIDADO |
| 16 | "Fila" de triagem | I-14 | cópia | tabela `Ticket` | — | Isolada pelo banco | EX | ISO-009, 010 | VALIDADO |
| 17 | Filas, exchanges, tópicos, consumer groups, DLQ, retry | — | — | inexistentes | — | Nenhum broker no código | NA | ISO-009 | NÃO APLICÁVEL (evidência) |
| 18 | Prefixos de chave / caches de aplicação | — | — | inexistentes | — | — | NA | inspeção do código | NÃO APLICÁVEL |
| 19 | Worker de triagem | I-15 | cópia | 1 por cópia | Baixo | Processo próprio, `.env` da cópia aplicado explicitamente | EX | ISO-010 | VALIDADO |
| 20 | Processos API/worker/front | I-21 | cópia | grupo próprio + registro | Médio (prefixo de caminho) | Propriedade = PID vivo + líder do grupo + linha de comando registrada + binário dentro de `<raiz>/` | EX | ISO-010, 015, 016, 019 | VALIDADO |
| 21 | Arquivos de PID | — | cópia | `.balcao/run/*.json` | — | Dentro da cópia; nunca prova de propriedade sozinhos | EX | ISO-019 | VALIDADO |
| 22 | Pasta de anexos | I-16 | cópia | **`/tmp/balcao/uploads` (compartilhada)** | **Alto** | `<raiz>/.balcao/uploads`, gerenciada; `--purge` apaga | EX | ISO-013 | VALIDADO |
| 23 | Segredo JWT | I-17 | cópia | `dev-secret` | **Médio** (token de admin de A aceito em B) | `dev-secret-<id>` (segredo do usuário é preservado) | EX/DC | ISO-012 | VALIDADO |
| 24 | Sessão no navegador | I-18 | origem | `localStorage` por origem | Baixo | Origens diferentes (portas) → armazenamentos diferentes; não há cookies | EX | ISO-012 | VALIDADO |
| 25 | `api/.env` | I-19 | cópia | por cópia | **Médio** (copiado com a pasta) | Chaves gerenciadas regravadas; UPLOAD_DIR/JWT de outra cópia regenerados | EX | ISO-005, 019 | VALIDADO |
| 26 | `node_modules` (api, web, blackbox) | I-20 | cópia | por cópia | Baixo | Por cópia (`npm ci`); carimbo em `.balcao/install` | EX | ISO-004 | VALIDADO |
| 27 | Cliente Prisma gerado | — | cópia | `api/node_modules/.prisma` | Baixo | Dentro do `node_modules` da cópia | EX | ISO-004 | VALIDADO |
| 28 | Arquivo de estado | H-01 | cópia | `.balcao/` | Baixo | `instance.json` conferido pela raiz; escrita atômica | EX | ISO-019 | VALIDADO |
| 29 | Trava de operação | H-05 | cópia | inexistente | — | `.balcao/lock` (O_EXCL) — local, sem coordenador global | EX | ISO-004b, 004c, 019 | VALIDADO |
| 30 | Logs | — | cópia | `.balcao/logs/` | Baixo | Idem | EX | ISO-013 | VALIDADO |
| 31 | Arquivos temporários do harness | — | cópia | `<arquivo>.<pid>.tmp` em `.balcao/` | Baixo | Idem | EX | inspeção | VALIDADO |
| 32 | Diretórios de build | H-04 | cópia | `dist/` (ignorado; não gerado pela subida) | Baixo | Dentro da cópia | EX | ISO-023 | VALIDADO |
| 33 | Diretórios e resultados de testes | — | por execução | `mkdtemp` (`test:env`, `test:isolation`) | Baixo | Diretório único por execução | EX | ISO-001..024 | VALIDADO |
| 34 | Caches npm/Prisma/Docker | I-25 | usuário | globais | Baixo | Compartilhados: conteúdo endereçado; somente leitura de pacotes | CI | ISO-004 (instalação concorrente) | VALIDADO |
| 35 | Imagem `postgres:16` | — | Docker | global | — | Compartilhada, imutável | CI | ISO-004 | VALIDADO |
| 36 | Docker Engine / daemon | — | usuário | global | — | Compartilhado; cada comando opera só em `-p balcao-<id>` | CI | ISO-006, 015 | VALIDADO |
| 37 | Objetos e config Git (worktrees) | I-23 | repositório | `.git` comum | Baixo | Compartilhado pelo Git; nada do harness grava nele | CI | ISO-023 | VALIDADO |
| 38 | Logs do `kit-gates` | I-24 | por execução | `mktemp` | Baixo | Já isolado pelo kit | EX | inspeção do kit | VALIDADO (estrutural) |
| 39 | Relatórios/caches das ferramentas de gate | H-02, H-03 | cópia | inexistentes | — | Contrato para o Passo 7 ([10 §5](10-isolation-summary.md)) | DC | Passos 8, 11, 15 | PLANEJADO |
| 40 | Debugger / interfaces administrativas | — | — | nenhum exposto | — | Nenhuma porta extra publicada | NA | inspeção | NÃO APLICÁVEL |
| 41 | OpenAI | I-26 | externo | desligado por padrão | — | Compartilhado (externo); modo fake | CI | — | INALTERADO |
| 42 | Projeto Compose anterior da mesma raiz (Passo 5) | H-06 | cópia | `<pasta>` | Médio (porta 5432 presa) | Container encerrado pela subida/derrubada da própria cópia; volume mantido | EX | ISO-019c | VALIDADO |
| 43 | Instâncias órfãs (pasta movida/apagada) | H-07 | desconhecido | — | Baixo | Só listadas (nunca removidas automaticamente) | — | ISO-019 (estrutural) | IMPLEMENTADO |
| 44 | Janela de corrida de porta (teste) | H-08 | teste | — | — | `BALCAO_TEST_RACE` (só testes) | — | ISO-018c | VALIDADO |

## 2. Totais

| Indicador | Valor |
|---|---|
| Recursos inventariados | 44 |
| Não aplicáveis | 3 (#17, #18, #40) |
| Exigem isolamento (EX/DC) | 33 |
| Isolados e validados | 31 (de 33; #39 planejado para os gates, #43 só listado) |
| Compartilhados intencionalmente (CI) | 7 (#13, #34, #35, #36, #37, #41 e o Docker daemon contado em #36; o segredo JWT deixou de ser CI) |
| Compartilhados involuntariamente restantes (CV) | 0 |

## 3. Justificativa dos compartilhamentos intencionais

| Recurso | Por que é seguro |
|---|---|
| Credencial `balcao/balcao` | Cada Postgres só escuta em `127.0.0.1:<porta da cópia>`; a credencial não dá acesso ao banco de outra cópia sem a porta dela, e o harness sempre gera a URL da cópia (ISO-005, ISO-008) |
| Caches npm/Prisma | Armazenamento endereçado por conteúdo e com trava do próprio npm; a instalação concorrente de A e B terminou sem erro e sem alterar lockfiles (ISO-004, ISO-023) |
| Imagem `postgres:16` e Docker Engine | Imutável / compartilhado por natureza; todos os comandos usam projeto explícito e o encerramento confere `working_dir` |
| `.git` das worktrees | É como o `git worktree` funciona; o harness não grava em `.git` (git status limpo nas cópias, ISO-023) |
| OpenAI | Desligado por padrão (modo fake); nenhum critério usa chave |
