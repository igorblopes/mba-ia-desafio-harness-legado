# 07 — Limites, fronteiras de confiança, riscos residuais e entrada do Passo 17

> Passo 16 · 2026-12-03. Índice: [README](README.md).

## 1. O que foi provado e o que não foi

O Passo 16 prova **isolamento operacional entre cópias do mesmo usuário**, usadas pelos comandos do harness, no ambiente em que rodou (Linux, dockerd local, Node 22). Não prova segurança contra um processo hostil do mesmo usuário: ele pode ler `api/.env`, sinalizar processos ou chamar o Docker direto (fronteiras TB-ISO-01..05 em [01](01-requisitos-contratos-e-ameacas.md#4-fronteiras-de-confiança)).

| Garantia | Limitação | Impacto | Mitigação | Risco residual |
|---|---|---|---|---|
| Portas com dono verificado (P16) | Sem `/proc` e sem `lsof` o dono é `unknown` e vale só a sondagem (L-ISO-02) | READY falso volta a ser possível nesses sistemas | Linux e macOS comuns têm um dos dois; WSL 2 tem `/proc` | Baixo |
| Identidade pelo realpath | Sistema de arquivos sem distinção de caixa (Windows/macOS) não exercitado em runtime (ENV-001) | Duas grafias da mesma pasta poderiam virar dois ids | `rootKey` já normaliza no win32 (ISO-001, cálculo puro); recomendação: clone dentro do Linux no WSL | Baixo-médio (Q-27/Q-41) |
| Colisão com porta publicada pelo Docker Desktop | Não exercitado (ENV-002); o teste de porta do Linux não vê portas do host Windows (R-59) | Realocação depende do erro do `compose up` | Tratado no `compose up` (Passo 6) | Médio até validar no Windows |
| Docker compartilhado | Comandos fora do harness (`docker compose down -v`, `prune`) atingem qualquer cópia | Perda de dados de outra cópia | `AGENTS.md` §Proibido; rótulos `working_dir` | Aceito (TB-ISO-01) |
| Processos | Processo hostil do mesmo usuário pode forjar a linha de comando | Propriedade forjada | Fora do escopo (não é fronteira de segurança) | Aceito |
| Escala | Até 3 cópias simultâneas neste passo (5 no Passo 14) | Faixa de portas e memória | 20000–32767 com sequência por id | Baixo (R-57) |
| Tempo de execução | Suíte com ~20 min e Docker | Não roda a cada commit | `--only` e `--skip-gates-matrix`; obrigatória ao mudar `harness/env/` | Baixo |

## 2. Riscos e gaps registrados

| ID | Risco ou gap | Evidência | Status |
|---|---|---|---|
| R-107 | READY falso por porta tomada em sistema sem `/proc` e sem `lsof` | L-ISO-02 | Aceito (raro) |
| R-108 | Windows/WSL e Docker Desktop continuam sem execução real do isolamento | ENV-001/002 NOT RUN | Aberto (Q-27, Q-41, Q-P16-01) |
| R-109 | Regra "comparar caminhos com separador" sem verificação automática além dos cenários com a cópia C | DEF-ISO-02 (reincidência de OC-P6-02) | Mitigado (cenário PRC-002 e cópia C na suíte) |
| R-106 (Passo 15) | Custo da segunda passada do `tsc` na G1 | Gates em 10,7 s na baseline e 16–17 s com 3 cópias concorrentes (GAT-001) | Medido; aceito |
| GAP-034 | Readiness verificada pelo efeito (sondagem), não pela propriedade (dono da porta) | DEF-ISO-01 / INC-013 | Tratado (sem commit) |
| GAP-035 | Suíte adversarial do isolamento não está em nenhum gate nem hook (depende de Docker e demora) | — | Aberto (Q-P16-02) |

## 3. Decisões pendentes (Igor)

| ID | Pergunta | Recomendação |
|---|---|---|
| Q-P16-01 | Rodar `npm run test:isolation:adversarial` no Windows (WSL 2) antes da homologação? | Sim, no Passo 17 ou 18: é a única forma de fechar R-108/ENV-001/002 |
| Q-P16-02 | A suíte entra como verificação obrigatória quando `harness/env/` mudar (instrução em `docs/context/operacao.md`) ou fica só como ferramenta? | Instrução, sem gate: precisa de Docker e de ~20 min |
| Q-P16-03 | Commit do Passo 16 (código + suíte + docs) | Commit próprio, separado do ACT-017 (hook) |

Pendências herdadas que continuam abertas: ACT-017 (hook `100644`, crítica), Q-P14-02 (proteção de `blackbox/`), Q-P15-01..04.

## 4. Matriz preliminar para o Passo 17 (regressão funcional e operacional)

| Componente ou propriedade | Alteração (desde a baseline original) | Risco de regressão | Verificação necessária no Passo 17 |
|---|---|---|---|
| Readiness de API e front (`processes.mjs`, `up.mjs`) | Dono do socket na readiness (P16) | Médio: sistema em que a leitura de `/proc` falhe, ou Vite que escute por processo fora do grupo | `test:env`, `test:isolation`, `test:isolation:adversarial`; subida no Windows/WSL |
| `npm run status` | Componente FAILED se outro processo responde (P16) | Baixo | Status com e sem impostor; `--json` |
| Trava (`lock.mjs`) | Separador na comparação (P16) | Baixo | CON-003, PRC-002, PRC-003 |
| Subida e reconciliação (P5/P6) | Portas por id, Postgres por cópia, `.env` gerenciado, `JWT_SECRET` por cópia | Médio | Fluxo do avaliador 1–3 e 9 em clone limpo |
| Fluxos de negócio (abrir, atribuir, resolver, anexo, triagem) | Refatorações de camadas do Passo 9 | Médio | Caixa-preta 51/51 em duas cópias; unitários |
| Seed e migrations | Seed idempotente (P5) | Baixo | Subida 2×; LFC-005 |
| Worker | Por cópia; reinício isolado | Baixo | JOB-001/002 |
| G1–G10, B1–B3, executor | Passos 7–11, 15 | Médio (configurações) | `npm run gates`, `test:gates`, `test:mandatory`, `test:custom`, `test:adversarial`, kit 19/19 |
| Hook de pre-commit | `100644` (INC-010) | **Alto** | Fluxo 7 do avaliador depois do ACT-017 |
| Instruções de agentes | `AGENTS.md`, `docs/context/` | Baixo | `check-docs`; sessão nova |
| Lockfiles | Nenhuma alteração desde o Passo 9 | Baixo | Hashes da baseline |

Entradas para o Passo 17: revisão candidata (commit do Passo 16, quando existir); baselines dos Passos 4, 6, 8, 15 e 16 ([06 §5](06-metricas-e-baseline.md#5-baseline-de-robustez-do-isolamento)); comandos oficiais ([docs/context/operacao.md](../context/operacao.md)); suítes `test:isolation`, `test:isolation:adversarial`, `test:adversarial`; incidentes INC-013/014; limitações L-ISO-02 e ENV-001/002.
