# 01 — Auditoria documental (Passo 18)

> 2026-12-03. Revisão auditada: `11c9c48` (`main` = `origin/main`, árvore limpa; é `c77b700` + a entrega do Passo 17 sem alterações, EVD-P18-001). Método: cada afirmação operacional do README, do `AGENTS.md`, de `docs/context/` e dos resumos foi comparada com o código, os scripts, as configurações e com execuções reais num clone limpo (EVD-P18-010..070). Documentos históricos não foram reescritos: receberam, quando necessário, uma nota que aponta o estado atual.

## 1. Inventário

264 arquivos em `docs/` (257 `.md` no repositório inteiro) em 20 pastas, mais `README.md`, `AGENTS.md`, `CLAUDE.md`, `ENUNCIADO.md`, `kit-gates/README.md` e `harness/violacoes/README.md`.

| Documento ou pasta | Finalidade | Público | Classificação | Tratamento no Passo 18 |
|---|---|---|---|---|
| `README.md` | Entrada para pessoas | Avaliador, desenvolvedor | DESATUALIZADO (ver §2) | Reescrito e validado |
| `AGENTS.md`, `CLAUDE.md` | Instruções de nível 0 | Agentes | CANÔNICO | Conferidos (`check-docs` 0); sem alteração |
| `ENUNCIADO.md` | Requisitos oficiais | Todos | CANÔNICO | Preservado |
| `docs/context/` (8) | Contexto por área | Agentes | CANÔNICO; `operacao.md` com resultados antigos | `operacao.md`: coluna de resultados e nota do hook atualizadas |
| `docs/requirements/` (7) | Requisitos, matriz, questões, riscos | Mantenedor | CANÔNICO (com seções por passo) | Seções "Atualização do Passo 18" em 05, 06, 07 |
| `docs/discovery/` (15) | Engenharia reversa do original | Mantenedor | HISTÓRICO | Preservado |
| `docs/architecture/` (16 + `adr/` 20) | Plano do Passo 3 e ADRs | Mantenedor | HISTÓRICO (plano) / CANÔNICO (ADRs) | Índice de ADRs com o estado de implementação de cada um |
| `docs/planning/` (6) | Plano dos Passos 4–20 | Mantenedor | HISTÓRICO | Preservado |
| `docs/baseline/` (13) | Baseline original | Mantenedor, avaliador | HISTÓRICO (referência de comparação) | Preservado |
| `docs/infrastructure/` (8) | Subida (Passo 5) | Desenvolvedor | COMPLEMENTAR | Preservado |
| `docs/isolation/` (10) | Isolamento (Passo 6) | Desenvolvedor, avaliador | CANÔNICO (10 e 03) | Preservado |
| `docs/specifications/gates/` (14) | Semântica de cada gate | Agentes, mantenedor | CANÔNICO | Preservado |
| `docs/gates/` (8 + `mandatory/` 10 + `custom/` 7) | Executor e gates | Mantenedor | CANÔNICO (02, 04, custom/06) / HISTÓRICO (números da época) | Notas de estado atual em `gates/03` e `custom/06` |
| `docs/remediation/` (12) | Correção das violações | Avaliador, mantenedor | CANÔNICO (02, 04) | Preservado |
| `docs/gap-analysis/` (17) | Gaps e regras próprias | Mantenedor | CANÔNICO (05, 12) | Seção do Passo 18 em 05 |
| `docs/context-engineering/` (8) | Mudanças nas instruções | Avaliador, mantenedor | CANÔNICO (06) | Preservado |
| `docs/incidentes.md`, `docs/incidentes/` (18) | Registro de incidentes | Todos | CANÔNICO; entradas INC-013/014 contradiziam a tabela | Corrigido (§2) |
| `docs/incident-management/` (5) | Montagem do registro | Mantenedor | HISTÓRICO | Preservado |
| `docs/agent-evaluation/` (8 + experimentos) | Avaliação com agentes | Avaliador, mantenedor | CANÔNICO | Preservado |
| `docs/adversarial-validation/` (9) | Robustez dos gates | Avaliador | CANÔNICO | Preservado |
| `docs/isolation-validation/` (8) | Robustez do isolamento | Avaliador | CANÔNICO | Nota sobre `--only` em 03 |
| `docs/regression/` (8) | Baseline integrada | Avaliador | CANÔNICO | Preservado |
| `docs/README.md` | Índice | Todos | — (não existia) | Criado |
| `docs/delivery/` (8) | Entrega e avaliação | Avaliador | — (não existia) | Criado |

Não foi encontrado documento REDUNDANTE a ponto de justificar fusão ou remoção: as repetições (por exemplo, números de testes em vários resumos) são retratos datados de cada passo, e o índice `docs/README.md` passou a dizer qual é a fonte canônica de cada assunto. Nenhum documento foi apagado.

## 2. Inconsistências encontradas

| # | Inconsistência | Documento | Implementação real | Impacto | Tratamento |
|---|---|---|---|---|---|
| 1 | "Hoje são 10 incidentes, 8 com a prevenção já commitada" | README (§Registro de incidentes) | 15 incidentes, 14 com hash (o INC-015 encerrado no Passo 18) | Avaliador subestima o registro | Corrigido (README §10) |
| 2 | Hook descrito como funcionando, sem dizer que o modo versionado é `100644` | README (§Hook) | Git ignora o hook no Linux/macOS (EVD-P18-040) | **Alto**: induz a acreditar que o Fluxo 7 passa | Bloqueio explícito no topo, §1, §5.4, §12, §13 |
| 3 | `test:custom` "59 cenários + duas cópias" | README | 68 testes (59 cenários + unidade + cópias) | Baixo | Corrigido |
| 4 | Suítes `test:isolation:adversarial` e `test:regression` ausentes | README | Existem desde os Passos 16 e 17 | Médio (avaliador não acha a validação) | Tabela de testes no README §11 |
| 5 | Ausência de exemplo real da saída da subida | README | A subida imprime instância, endereços, banco, anexos, Docker, PIDs, contas | Médio (requisito "o que a subida informa") | Exemplo real sanitizado (README §2.4) |
| 6 | Ausência de guia de duas cópias com resultado esperado | README | Funciona (EVD-P18-070) | Médio | README §4.2 |
| 7 | Ausência de tabela de violações preexistentes e correções | README (só link) | 37 IDs, 8 unidades | Médio (requisito "Decisões") | README §8.2 |
| 8 | Ausência de tabela "antes × agora" das instruções dos agentes | README (só texto) | `context-engineering/06` | Baixo | README §8.4 |
| 9 | Entradas INC-013 e INC-014 diziam "Commit: pendente" | `docs/incidentes.md` §4 | Tabela do mesmo arquivo: `c77b700`, CLOSED | Médio (contradição no registro oficial) | Corrigido para `c77b700` |
| 10 | Entrada INC-015 fora da seção de entradas (depois dos indicadores) e sem hash | `docs/incidentes.md` | Prevenção commitada em `11c9c48` | Baixo | Movida para §4; hash registrado (ver [05 §6](05-documentation-validation.md#6-regressões)) |
| 11 | Cabeçalho "Corte desta versão: 2026-12-02, sobre `7e65e4c`" | `docs/incidentes.md` | Atualizado até o Passo 17 | Baixo | Cabeçalho corrigido |
| 12 | Coluna "Saída" com "não verificado no Passo 12" e `test:gates` 79/79 | `docs/context/operacao.md` | Verificados nos Passos 17/18; 80/80 | Baixo | Atualizado; `check-docs` 0 |
| 13 | `operacao.md §6` não dizia que o hook está hoje sem bit de execução | `docs/context/operacao.md` | `100644` | Médio (instrução de agente incompleta) | Frase acrescentada |
| 14 | `gates/03` mostra o estado do Passo 7 primeiro (tudo "Pendente") | `docs/gates/03-gate-registry.md` | 13/13 implementadas | Baixo (leitura apressada) | Nota no topo apontando o estado atual |
| 15 | ADR README "nenhuma foi aceita" sem dizer o que está implementado | `docs/architecture/adr/README.md` | 18 de 19 implementados; ADR-008 não decidido | Baixo | Tabela de consolidação, sem mudar status (Q-P12-03) |
| 16 | `--only ISO-ADV-ART-001` falha sozinho por pré-condição do teste | `docs/isolation-validation/03` (sugere `--only` sem ressalva) | Cenário depende das cópias criadas antes (EVD-P18-081) | Baixo | Ressalva acrescentada |
| 17 | Pré-requisitos sem versão validada nem distinção obrigatório/opcional | README | Node `>=22.12` checado; só Linux validado; Playwright opcional | Médio | Tabela no README §2.1 |
| 18 | Link `README.md#gates-próprios` em `gates/custom/06` quebrado pela reescrita do README | `docs/gates/custom/06` | Seção agora é `#6-gates-próprios-b1b3` | Baixo | Corrigido (EVD-P18-061: 0 inválidos) |

Nenhuma inconsistência levou a mudança de código, configuração de gate ou script: a implementação validada orientou a correção do texto.

## 3. Consolidação

| Documento | Problema | Decisão | Destino da informação |
|---|---|---|---|
| README | Curto em decisões, desatualizado em números, sem guia de avaliação | Reescrever, com detalhe por referência | README + `docs/delivery/` |
| Resumos por passo (`*/README.md`, `*-summary.md`) | Números da época | Manter como retrato datado | `docs/README.md` indica o canônico |
| `docs/architecture/01..16` | Plano do Passo 3 | Manter como histórico (já tinham nota) | ADRs e `context/arquitetura.md` |
| `docs/incidentes.md` | Seções acrescentadas por passo fora de ordem | Corrigir contradições, sem reescrever | O próprio registro |

## 4. Revisão de segurança e privacidade

Artefatos revisados: todos os arquivos alterados ou criados no Passo 18, `README.md`, `AGENTS.md`, `docs/context/`, `docs/incidentes*` e as evidências do Passo 18. Busca por tokens, chaves (`sk-`, `ghp_`, `AKIA`, `BEGIN … PRIVATE KEY`), `JWT_SECRET` com valor, e-mails pessoais e caminhos de máquina pessoal: nada encontrado nos documentos versionados ([05 §7](05-documentation-validation.md#7-segurança)). As únicas credenciais documentadas são as públicas de desenvolvimento do próprio enunciado (contas da seed) e do `docker-compose.yml` (`balcao`/`balcao`). O caminho da cópia na saída de exemplo foi sanitizado (`/caminho/para/copia-a`); o token de login não foi registrado (só o tamanho).
