# 04 — Validação Operacional

> Passo 5 · 2026-12-02. Ambiente: container Linux descartável (Ubuntu 24.04, kernel 6.18, Node 22.23.5, npm 10.9.9, Docker 29.9.3, Compose v5.7.1), mesmo ambiente "B" da baseline. **Não** é o Windows do Igor (Q-27, Q-41). Logs brutos: `/mnt/project-files/passo-5/evidencias/` (pasta do projeto), com os nomes citados abaixo.

## 1. Testes automatizados (`npm run test:env`)

`harness/env/tests/lifecycle.mjs` clona o HEAD da cópia num diretório temporário e executa 29 cenários nesse clone, nunca na cópia de trabalho; no fim roda `down --purge` no clone e o apaga. Exige as portas 4000/5173/5432 livres (código 2 se não). Execução final: **29/29 aprovados**, 3 min 15 s, código 0 (EVD-P5-140; um log por comando em EVD-P5-141). Uma execução anterior, com a versão intermediária do código, também deu 29/29 (EVD-P5-040).

| ID | Requisito | Pré-condição | Procedimento | Esperado | Observado | Exit | Evidência | Status | Limpeza |
|---|---|---|---|---|---|---|---|---|---|
| OP-01 | RF-01, RF-02, RO-07, RO-10 | clone sem `node_modules`, `.env`, `.balcao` | `up` | READY com endereços e anexos | 0 arquivos ignorados antes; READY | 0 | 141/001 | APROVADO | final |
| OP-02 | RO-08, RO-11 | após OP-01 | `git hash-object` + `git status --porcelain` | lockfiles iguais; porcelain vazio | iguais; vazio | — | resultados.json | APROVADO | — |
| OP-03 | RN-02, RO-06 | após OP-01 | contagem de `User`; login das 3 contas; cria chamado | 3; 3/3; 201 | 3; 3/3; 201 | — | resultados.json | APROVADO | — |
| OP-04 | RF-03, RO-06, RO-09 | ambiente READY | `up` de novo | 0; PIDs iguais; seed cria 0 | idem | 0 | 141/002 | APROVADO | — |
| OP-05 | RF-02 | READY | `status --json` | `overall=READY`, 0 | idem | 0 | 141/003 | APROVADO | — |
| OP-06 | RF-01 | READY | `status` com `cwd=api/` | raiz resolvida | READY | 0 | 141/004 | APROVADO | — |
| OP-07 | RF-03, R-21 | READY | `SIGKILL` no grupo do worker; `status`; `up` | DEGRADED (1); só o worker reiniciado | 1; API/front mantidos; worker novo | 1/0 | 141/005–006 | APROVADO | — |
| OP-08 | REP-08 | READY | `.env` com `TRIAGE_INTERVAL_MS=1500` e `DATABASE_URL` alheia; `up` | chave do usuário mantida; gerenciada corrigida; senha mascarada; API reiniciada | idem | 0/0 | 141/007–008 | APROVADO | valor restaurado |
| OP-09 | segurança | READY | `DATABASE_URL` exportada no shell; `up` | ignorada; READY | READY | 0 | 141/009 | APROVADO | — |
| OP-10 | REP-05, R-35 | READY | carimbo de `api` adulterado; `up` | processos parados, `npm ci`, sobe; lock intacto | idem | 0 | 141/010 | APROVADO | — |
| OP-11 | RF-04, RF-06 | READY | `down` | 0; nenhum PID vivo; sem container; volume mantido; portas livres | idem | 0 | 141/011 | APROVADO | — |
| OP-12 | RF-04 | parado | `down` | 0, "não estava em execução" | idem | 0 | 141/012 | APROVADO | — |
| OP-13 | — | parado | `status` | STOPPED (3) | idem | 3 | 141/013 | APROVADO | — |
| OP-14 | REP-11 | parado | `BALCAO_PRECHECK_FAKE_NODE_VERSION=v20.11.0 up` | 2, nenhum container | idem | 2 | 141/014 | APROVADO | — |
| OP-15 | REP-12 | parado | `DOCKER_HOST` inexistente; `up` | 2, "Docker daemon: FAIL" | idem | 2 | 141/015 | APROVADO | — |
| OP-16 | REP-12 | parado | `PATH` só com node, npm, git, ps; `up` | 2, "Docker: FAIL" | idem | 2 | 141/016 | APROVADO | — |
| OP-17 | config. inválida | parado | `AI_MODE=xyz` em `api/.env`; `up` | 2; arquivo intacto; nada criado | idem | 2 | 141/017 | APROVADO | `.env` restaurado |
| OP-18 | config. inválida | parado | `BALCAO_API_PORT=abc up` | 2 | idem | 2 | 141/018 | APROVADO | — |
| OP-19 | segurança | parado | servidor externo em `127.0.0.1:4000`; `up` | 1; externo intacto; API não registrada | idem | 1 | 141/019 | APROVADO | servidor fechado |
| OP-20 | readiness | parado | `BALCAO_TIMEOUT_API_MS=1 up`; `status` | 1; ROLLBACK; `state=failed`; status 1 | idem | 1/1 | 141/020–021 | APROVADO | — |
| OP-21 | recuperação | após OP-20 (banco no ar, apps não) | `up` | READY | READY | 0 | 141/022 | APROVADO | — |
| OP-22 | RF-06 | READY + chamado de OP-03 | `down`; `up`; consulta | chamado presente | presente | 0/0 | 141/023–024 | APROVADO | — |
| OP-23 | R-37 | READY | registro do worker aponta para um `sleep` alheio; `down` | alheio não sinalizado; aviso | idem | 0 | 141/025 | APROVADO | `sleep` e worker encerrados pelo teste |
| OP-24 | interrupção | parado | `SIGINT` quando a API acaba de iniciar | 130; ROLLBACK; API não registrada | idem | 130 | 141/026 | APROVADO | — |
| OP-25 | falha de seed | parado | `throw` temporário na seed; `up` | 1; `ERRO [seed]`; apps não iniciados | idem | 1 | 141/027 | APROVADO | seed restaurada |
| OP-26 | falha de migration | parado | migration com SQL inválido; `up` | 1; `ERRO [migrations]`; apps não iniciados | idem (P3018) | 1 | 141/028 | APROVADO | migration removida; volume apagado em OP-27 |
| OP-27 | REP-07 | após OP-26 | `down --purge`; `up` | volume removido; seed cria 6; 3 usuários | idem | 0/0 | 141/029–030 | APROVADO | — |
| OP-28 | uso | — | `down --tudo` | 2 | idem | 2 | 141/031 | APROVADO | — |
| OP-29 | RO-08, RO-11 | fim | hashes + porcelain | iguais; vazio | idem | — | resultados.json | APROVADO | `down --purge` final |

Totais: planejados 29 · executados 29 · aprovados 29 · reprovados 0 · bloqueados 0.

## 2. Matriz mínima do roteiro

| Cenário do roteiro | Cobertura | Resultado |
|---|---|---|
| Ambiente inicialmente parado | OP-01, EVD-P5-101 | Inicialização concluída |
| Dependências não instaladas | OP-01 | `npm ci` em api/ e web/ |
| Arquivos locais ausentes | OP-01 | `api/.env` gerado |
| Pré-requisito ausente | OP-14, OP-15, OP-16 | Código 2, mensagem acionável |
| Configuração inválida | OP-17, OP-18 | Código 2 antes de qualquer escrita |
| Infraestrutura indisponível | OP-15 (daemon); falha de banco saudável **não simulada** (ver §4) | Código 2 |
| Migration com falha | OP-26 | Código 1 |
| Seed com falha | OP-25 | Código 1 |
| Componente obrigatório indisponível | OP-19, OP-20, OP-07 | Sem READY; código 1 |
| Inicialização repetida | OP-04, EVD-P5-104 | Sem duplicação |
| Encerramento normal | OP-11, EVD-P5-131/132 | Recursos tratados conforme contrato |
| Encerramento repetido | OP-12, EVD-P5-134 | Código 0 |
| Inicialização após encerramento | OP-22, EVD-P5-136 | Dados preservados |
| Inicialização parcialmente concluída | OP-20 → OP-21, OP-07 | Estado identificável (status 1) e recuperável |
| Lockfiles após instalação | OP-02, OP-29, EVD-P5-102/132 | Preservados |

## 3. Validação manual reproduzível (fluxo principal)

Executada em `c3`, um clone novo do commit base com os arquivos candidatos commitados localmente (EVD-P5-100..137). Procedimento e resultados em [05](05-reproducibility-evidence.md).

## 4. Cenários não executados

| Cenário | Motivo | Tratamento |
|---|---|---|
| Postgres que não fica saudável (imagem/volume corrompidos) | Simular exigiria corromper um volume; o caminho de código é o mesmo do `--wait` com código ≠ 0 | Coberto por leitura; registrado como risco residual baixo |
| Falha de `npm ci` por rede | O container tem rede; simular cortaria o proxy da sessão | Caminho de erro coberto por leitura; carimbo é removido antes da instalação |
| Execução no Windows do Igor / macOS | Sem acesso (Q-27, Q-41; dispositivo sem rede nem Docker) | BLOQUEADO |
| Duas cópias simultâneas | Fora do escopo (Passo 6; colidiriam nas portas fixas) | Passo 6 |
| Pasta com espaço no nome | Não executado | Os scripts usam `spawn` com argumentos separados e `path`, sem shell; risco baixo, não comprovado |
