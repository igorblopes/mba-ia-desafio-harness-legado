# 07 — Limitações, riscos residuais e pendências

> Passo 18, 2026-12-03, revisão `11c9c48` + Passo 18. Consolida o que está espalhado em [requirements/06](../requirements/06-open-questions.md) (questões), [requirements/07](../requirements/07-risk-register.md) (riscos), [gap-analysis/05](../gap-analysis/05-gap-catalog.md) (gaps) e nos documentos de limitação de cada passo. Nenhuma questão é decidida aqui: as decisões são do mantenedor do fork.

## 1. Bloqueio de critério oficial

| Item | Critério afetado | Evidência | O que falta | Quem |
|---|---|---|---|---|
| `.githooks/pre-commit` versionado com modo `100644` (INC-010, ACT-017, R-80) | Fluxo 7 e critério "Num clone novo, depois da subida, o hook bloqueia um commit com erro de tipo e outro com variável sem uso" — **NÃO ATENDIDO** | EVD-P18-040: hook ignorado pelo Git; com `+x`, os dois commits bloqueados | `git update-index --chmod=+x .githooks/pre-commit` num commit próprio; depois registrar o hash no INC-010 e reexecutar o Fluxo 7 num clone novo | Mantenedor do fork. **Resolvido em `98bd64f`** (HOM-HOOK-003) |

Não é uma limitação aceitável: enquanto o modo não mudar, a entrega fica incompleta pelo próprio critério do enunciado ("Se qualquer verificação dos passos 1 a 9 falhar, a entrega está incompleta").

## 2. Limitações conhecidas

| Limitação | Impacto | Mitigação existente | Risco residual |
|---|---|---|---|
| Windows/WSL e Docker Desktop não executados (Q-27, Q-41, Q-P16-01; ISO-ADV-ENV-001/002 NOT RUN) | Portas publicadas pelo Docker Desktop e caminhos sem distinção de caixa podem se comportar diferente | O avaliador usa Linux/macOS; a colisão de porta é tratada no `compose up` | Médio para quem desenvolve no Windows (R-59, R-108) |
| macOS não executado | `lsof` no lugar de `/proc` para o dono da porta; não exercitado | Caminho de código existe | Baixo a médio |
| Só uma versão de cada ferramenta validada (Node 22.23.5, npm 10.9.9, Docker 29.9.3, Compose v5.7.1) | Versões descritas como validadas, não como mínimas (exceto Node `>=22.12`, conferido pela subida) | Pré-checagem da subida | Baixo |
| Gates estruturais | Não verificam semântica; `it.fails` passa na G3; import com especificador calculado escapa da B2 | Mutation Score 95,9% nos cenários; limitações registradas | Q-P15-01..04, L-ADV-03..06 |
| `blackbox/` sem proteção mecânica (GAP-030) | Agente pode editar o contrato; o avaliador usa a cópia do repositório base | Proibição no `AGENTS.md` | Q-P14-02 (R-96) |
| `NODE_OPTIONS` e o ambiente do processo do executor | Quem controla o ambiente pode forçar código 0 | `TOOL_ENV_DENY` para as variáveis das ferramentas; documentado como fronteira de confiança | Aceito (TB-01..05) |
| Nome de anexo com acento corrompido (PRE-REG-001, GAP-036) | Nome exibido e baixado errado; conteúdo íntegro; igual ao original | XFAIL na regressão (vira falha quando corrigido) | Q-P17-01 |
| Regressão funcional fora de gate e de CI (GAP-037) | Depende de alguém rodar `npm run test:regression` | Instrução no `AGENTS.md` e em `governanca.md` | R-110 |
| Camada de navegador da regressão depende do Playwright da máquina | Fica `NOT RUN` sem ele | `NOT RUN` nunca conta como aprovado | Q-P17-03, R-111 |
| Avaliação com agentes: um modelo, uma ferramenta, tarefas curtas, mesmo autor | Não generaliza; não prova causalidade | Tarefas congeladas antes; transcripts preservados | R-97, R-98 |
| Teste intermitente `UND_ERR_SOCKET` | 1 nova tentativa automática nas suítes longas | Tentativa registrada no resultado | R-113 |
| `--only` da suíte adversarial do isolamento | Cenários que dependem de cópias no ar (ex.: ISO-ADV-ART-001) falham sozinhos por pré-condição | Documentado em [isolation-validation/03](../isolation-validation/03-catalogo-de-cenarios.md#4-como-rodar) | Baixo (só afeta quem roda um cenário isolado) |
| Modo `openai` não exercitado | — | Fora dos critérios do enunciado | R-70 |
| Revisão da documentação feita pelo próprio autor | A experiência do avaliador não foi testada por terceiro | Validação executável de comandos, exemplos e links | O Passo 19 usará o README como única referência |

## 3. Pendências de decisão (não impeditivas)

| Questão | Assunto | Onde |
|---|---|---|
| Q-P14-02 | Proteger `blackbox/` | [requirements/06](../requirements/06-open-questions.md#q-p14-02) |
| Q-P15-01..04 | Correções do Passo 15, B3 ampliada, `it.fails`, tags JSDoc | [requirements/06](../requirements/06-open-questions.md#q-p15-01) |
| Q-P16-01..03 | Windows/WSL, suíte do isolamento obrigatória, commit do Passo 16 (resolvida pelo commit `c77b700`) | [requirements/06](../requirements/06-open-questions.md) |
| Q-P17-01..03 | Nome de anexo com acento, aprovação/commit do Passo 17 (o commit foi feito em `11c9c48`), Playwright | [requirements/06](../requirements/06-open-questions.md#q-p17-01) |
| Q-P12-03 | Status dos ADRs (todos "Proposto") | [architecture/adr/README.md](../architecture/adr/README.md) |
| Q-P18-01 | Aprovar e commitar a documentação do Passo 18 | [requirements/06](../requirements/06-open-questions.md#q-p18-01) |
| Anteriores | Q-27, Q-41, Q-P10-01..03, Q-P11-01/02, DEC-P9-01..06 e demais | [requirements/06](../requirements/06-open-questions.md) |

## 4. Classificação

| Situação | Itens |
|---|---|
| Requisito obrigatório não atendido | Nenhum desde `98bd64f` (o hook `100644` do §1 foi corrigido) |
| Pendência técnica | ACT-018 (verificação automática do modo), ACT-011 (INC-006), ACT-015 |
| Pendência documental | Commit do Passo 18; status formal dos ADRs (Q-P12-03) |
| Limitação conhecida | §2 |
| Risco mitigado | Isolamento (P16), robustez dos gates (P15), regressão (P17), READY falso (INC-013), trava por prefixo (INC-014) |
