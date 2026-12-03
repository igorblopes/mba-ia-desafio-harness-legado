# 03 — Análise consolidada dos incidentes (6.15–6.18, 6.30, 6.44)

> Passo 13 · 2026-12-02. Detalhe por incidente em `docs/incidentes/INC-NNN.md`. "Confirmada" = sustentada por evidência citada no registro; "hipótese" = falta evidência.

## 1. Causas

| Incidente | Causa imediata (confirmada) | Fatores contribuintes | Deficiência sistêmica | Hipóteses |
|---|---|---|---|---|
| INC-001 | Segredo do modelo copiado para toda cópia | Inventário de recursos sem segredos | Recursos fora da lista do brief ficam fora do isolamento | — |
| INC-002 | Asserção por palavra genérica, porta lida fora da janela | Correção anterior mudou a ordem dos eventos | Teste não provava que a condição ocorreu | — |
| INC-003 | `options.exclude` remove arestas para pacotes | Opção "de desempenho"; ferramenta silenciosa | Configuração podia cegar gate sem aviso | — |
| INC-004 | Substituição de texto não ancorada | — | Cenário não provava que a fixture foi aplicada | — |
| INC-005 | `npm uninstall` regrava o lock com a versão local do npm | Instrução herdada "`npm install` sempre" | Comandos manuais fora da proteção do `npm ci` | — |
| INC-006 | Asserções sobre texto/caminho do código | Prevenção ficou só como backlog | Sem orientação para testes do harness | Outros testes acoplados ainda existem |
| INC-007 | Estado agregado por unidade | Correção adiada no Passo 9 | Defeito conhecido sem dono volta | — |
| INC-008 | Vitest rodado na raiz, fora da configuração de integração | Helper apaga tudo sem conferir o banco; `npx` baixa qualquer Vitest; sem instrução | Comando comum destrói dados da cópia; só instrução impede | README sem `API_URL` levou ao comando próprio |
| INC-009 | Plano supôs que link = carregamento | — | Decisão sobre ferramenta sem verificar o mecanismo | — |
| INC-010 | Modo `100644` no índice | Commit pelo Windows; mitigação era aviso; correção manual fora do fluxo; nenhum teste em clone novo | Propriedade obrigatória sem verificação que falhe | — |

Causas confirmadas: 10 imediatas + 13 fatores contribuintes. Hipóteses pendentes: 2 (INC-006, INC-008).

## 2. Barreiras

| Incidente | Proteção que funcionou | Proteção insuficiente ou ausente |
|---|---|---|
| INC-001 | Revisão do agente | Inventário de recursos; nenhum teste/gate de segredo |
| INC-002 | Revisão de logs | Teste (asserção genérica) |
| INC-003 | Sondagem planejada | Integridade de configuração (inexistente); documentação da ferramenta |
| INC-004 | Rodada completa | Guarda de aplicação (inexistente) |
| INC-005 | Revisão do diff | Instrução (contrária); nenhum gate (CAND-08 rejeitado) |
| INC-006 | Suítes | Testes estruturais; revisão antes de refatorar não feita |
| INC-007 | Lista final de violações | Teste do resumo (inexistente); revisão detectou mas não corrigiu |
| INC-008 | Caixa-preta (detectou a consequência); isolamento (só B afetada) | Instrução (inexistente); guarda de banco nos testes (inexistente) |
| INC-009 | Revisão documental; sessão nova | Pesquisa do mecanismo no plano |
| INC-010 | Ativação por `core.hooksPath` | Hook (ignorado); aviso da subida (não falha); nenhum teste em clone novo |

Leitura: em **nenhum** dos 10 casos o gate de produto foi quem pegou o problema; quem pegou foram revisão (5), suítes do próprio harness (3), sondagem (1) e caixa-preta (1). Isso é esperado — os incidentes são justamente sobre o harness e o processo — e mostra o valor da revisão e de testes que plantam a própria condição.

## 3. Deficiências de contexto (6.17)

| Incidente | Conhecimento necessário | Contexto disponível na época | Deficiência | Melhoria |
|---|---|---|---|---|
| INC-005 | Como instalar/remover dependência sem mexer no lock | `CLAUDE.md` antigo mandando `npm install` | Instrução errada | Realizada: `AGENTS.md` §Proibido, operacao.md §4, AP-13 (`7e65e4c`) |
| INC-008 | Onde rodar cada suíte; efeito do Vitest na raiz | README sem `API_URL`; nada para agentes | Inexistente | Realizada: comando no `AGENTS.md`, AP-16, operacao.md §3 (`7e65e4c`) |
| INC-009 | Como o Claude Code carrega instruções | Plano sem pesquisa | Informação ausente no desenho | Realizada: `@AGENTS.md`, governanca.md §7 (`7e65e4c`) |
| INC-010 | Que o modo se perde no Windows | operacao.md §6, relatórios | **Conhecimento existia** e não bastou | Não é contexto: verificação automática (ACT-018) |
| INC-003 | Efeito real das opções da ferramenta | Documentação da ferramenta | Opção parecia inofensiva | Realizada: AP-18, gates.md §5; principal é o controle automático |

Contexto disponível e seguido não aparece como causa em INC-001, 002, 004, 006, 007.

## 4. Deficiências de enforcement (6.18)

| Incidente | Proteção relacionada | Situação | Limitação | Tratamento |
|---|---|---|---|---|
| INC-003 | G4 (obrigatório) | Defeito de configuração de G1–G10 | Falso negativo total | Corrigido + controle `config-depcruise` + G4-ERR-002 |
| INC-007 | Executor (relatório) | Defeito do harness | Diagnóstico enganoso | Corrigido (DEC-P11-01, EXEC-032) |
| INC-010 | Hook (obrigatório) | Defeito de entrega de mecanismo obrigatório | Hook inoperante | Corretiva ACT-017; preventiva ACT-018 (nova verificação, não gate novo) |
| INC-002, INC-004, INC-006 | Suítes de validação do harness | Defeito de teste | Aprovação artificial / fragilidade | Corrigidos; ACT-011 pendente |
| INC-001 | Isolamento (ISO) | Propriedade sem proteção | — | Teste ISO-012; segredo literal: GAP-013 (adiado) |
| INC-008 | — | Propriedade sem proteção (testes de integração escolhem o banco por configuração) | Invariante de runtime | Novo gap GAP-029; teste/guarda ACT-015 |
| INC-005 | — | Limitação legítima (diff de lock exige referência Git) | — | Risco residual (CAND-08 rejeitado) |

Nenhum gate novo foi criado neste passo.

## 5. Relação com os gaps (6.44)

| Incidente | Relação |
|---|---|
| INC-001 | Confirma GAP-013 (segredo literal) como hipótese plausível; proteção ISO confirmada |
| INC-003 | Confirma a efetividade da conferência de integridade (M-11) e motivou GAP-027 (tratado no P11) |
| INC-005 | Confirma GAP-016 |
| INC-006 | Confirma GAP-019 (agora reincidente) |
| INC-007 | Confirma GAP-018 (tratado no P11) |
| INC-008 | Revela **GAP-029** (testes de integração podem apagar o banco principal) |
| INC-010 | Revela **GAP-028** (modo de arquivo do hook sem verificação); GAP-021 (hook) volta a "parcial" |
| INC-009 | Confirma GAP-020 (tratado no P12) |
| INC-002, INC-004 | Confirmam a prática "teste prova a condição" (sem gap próprio) |

## 6. Padrões (6.30)

Tabela viva em [docs/incidentes.md §5](../incidentes.md#5-padrões-e-aprendizados). Com 10 incidentes não há base estatística; "confirmado" significa causa comum demonstrada em três ocorrências independentes (teste que passa sem exercitar: INC-002, 003, 004). Os demais são indícios.

## 7. Aprendizados incorporados (realizados × propostos)

| Incidente | Aprendizado | Artefato | Situação |
|---|---|---|---|
| INC-001 | Segredo é recurso da cópia | `envfile.mjs`, ISO-012, operacao.md §7 | Realizado |
| INC-002, INC-004 | Teste prova a condição planejada | `isolation.mjs`, `mandatory.test.mjs` | Realizado |
| INC-003 | Configuração de gate não é confiável por "aceitar sem erro" | `config-integrity.mjs`, AP-18, gates.md §5 | Realizado |
| INC-005 | `npm ci`; sem `install`/`uninstall` sem pedido | `AGENTS.md`, AP-13 | Realizado (comportamento: P14) |
| INC-006 | Teste do harness pelo comportamento | `docs/gates/07` | **Proposto** (ACT-011) |
| INC-007 | Estado por regra | `results.mjs`, EXEC-032 | Realizado |
| INC-008 | Caixa-preta só de `blackbox/` com `API_URL` | `AGENTS.md`, AP-16 | Realizado (guarda: proposta) |
| INC-009 | Verificar carregamento em sessão nova | `CLAUDE.md`, governanca.md §7 | Realizado |
| INC-010 | Propriedade obrigatória precisa de verificação que falha | — | **Proposto** (ACT-017/018) |
| Processo | Registrar e investigar incidentes | `AGENTS.md` §Incidentes, governanca.md §9, processo.md | Realizado neste passo |
