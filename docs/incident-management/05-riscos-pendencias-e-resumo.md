# 05 — Riscos residuais, pendências, revisão crítica e preparação do Passo 14 (6.45, 6.46, 12.23, 12.26)

> Passo 13 · 2026-12-02.

## 1. Resumo do passo

Processo de incidentes implementado em Markdown e Git, sem ferramenta nova: registro [docs/incidentes.md](../incidentes.md), [processo](../incidentes/processo.md), [modelo](../incidentes/modelo.md), [ações](../incidentes/acoes.md). Das 41 ocorrências registradas nos Passos 5–12, 14 viraram **10 incidentes reais** (9 retrospectivos); 8 têm a prevenção commitada (`d4a5205`, `282a4bf`, `9966cfd`, `7e65e4c`). O registro trouxe à tona um problema crítico ainda presente na `main`: o hook de pre-commit está versionado sem bit de execução e é ignorado no Linux/macOS ([INC-010](../incidentes/INC-010.md)). `AGENTS.md` (51 linhas), `docs/context/governanca.md §9` e o README passaram a apontar para o processo. Nenhum código, gate, teste, configuração, hook, manifesto ou lockfile mudou.

## 2. Riscos residuais

Registrados em [requirements/07 §Passo 13](../requirements/07-risk-register.md#atualização-do-passo-13-2026-12-02): R-80 materializado (INC-010), R-81 e R-69 abertos, R-89..R-95 novos (achado sem dono, subnotificação, encerramento artificial, confusão teste × incidente, exposição de evidência, burocracia, perda de evidência bruta). R-36 eliminado.

## 3. Pendências e bloqueios

| Item | Tipo | Impede a entrega deste passo? | Responsável / entrega |
|---|---|---|---|
| INC-010 / ACT-017: hook `100644` | Critério eliminatório do brief falhando no HEAD | Não (este passo não muda o harness); **impede declarar o hook atendido** | Igor, antes do Passo 14 (Q-P13-02) |
| ACT-018: verificação automática do modo | Preventiva | Não | Passo 17 ou antecipada (Q-P13-03) |
| INC-006 / ACT-011: testes acoplados ao texto | Preventiva pendente | Não | Passo 15/17 |
| INC-008 / ACT-015: guarda nos testes de integração | Preventiva pendente | Não | Passo 17 |
| ACT-019, ACT-020: validação comportamental | Validação | Não | Passo 14 |
| Hipóteses de INC-006 e INC-008 | Causas não confirmadas | Não | Sem fonte (sessões antigas indisponíveis) |
| Evidências brutas fora do repositório | Limitação | Não | — |
| Q-P13-01..04; Q-P12-01, Q-P12-03, Q-P12-04; Q-27, Q-41; Q-P10-01..03; Q-P11-01..02; DEC-P9-01..06 | Decisões do Igor | Não | Igor |

## 4. Revisão crítica (6.46)

| Pergunta | Resposta |
|---|---|
| Critérios claros de registro? | Sim: 9 critérios e lista do que não registrar ([processo §2](../incidentes/processo.md#2-quando-registrar)); testados na classificação das 41 ocorrências |
| Incidentes × testes? | Sim: tabela de tipos; `SIM-*` fora do registro (verificado) |
| Simples de usar? | Um modelo; profundidade por severidade; SEV-4 com 8 seções. Risco R-94 fica para observar no P14 |
| Evidências? | Todo INC cita commit, arquivo ou documento da época; validação 10/10 |
| Causa × hipótese? | Separadas em todo INC; 2 hipóteses declaradas |
| Proteções avaliadas? | Matriz de barreiras em todos |
| Corretiva × preventiva? | Sim, por tipo em `acoes.md` |
| Acompanhamento? | `acoes.md` com estados, entrega e critério de aceite |
| Encerramento objetivo? | RESOLVED exige hash; CLOSED exige prevenção validada ou risco aceito |
| Reincidência? | 3 identificadas (INC-006, 007, 010); regra de reabertura e de ID novo relacionado |
| Contexto e enforcement retroalimentados? | Processo §14; exemplos reais (AP-13/16/18; `config-integrity`) |
| Histórico preservado? | Encerrados ficam no índice; nada apagado |
| Integrado às instruções? | `AGENTS.md` §Incidentes; governanca.md §9; mapa |
| Avaliador localiza? | README §Registro de incidentes → `docs/incidentes.md` (nome do exemplo do brief) |
| Sem intervenção humana excessiva? | O agente registra e propõe; só ações que mexem no harness ou no Git pedem o humano |
| Requisitos obrigatórios protegidos? | Gates 13/13, kit e `test:gates` preservados; **o hook não** (INC-010, anterior a este passo) |

Etapas cortadas por não acrescentarem: estado VALIDATING/TRIAGED obrigatório (podem ser pulados); arquivo separado de política de aprendizado contínuo (ficou como §14 do processo); arquivo de lições (tabela no índice).

## 5. Respostas da Definition of Done

1. **Incidente:** ocorrência real e não planejada que compromete uma propriedade, revela proteção falha, produz resultado falso, exige correção relevante ou tende a se repetir (processo §1).
2. **Quando registrar:** processo §2 (9 critérios). 3. **Onde:** `docs/incidentes.md`, detalhe em `docs/incidentes/`. 4–5. **Classificação e severidade:** processo §3–§4. 6. **Evidências:** §8. 7–8. **Causa e fatores:** §9. 9–10. **Contexto e enforcement:** §14 e [03 §3–§4](03-analise-consolidada.md#3-deficiências-de-contexto-617). 11–13. **Ações:** §10 e `acoes.md`. 14. **Efetividade:** §11 (tabela por tipo de medida). 15–16. **Encerrar e reabrir:** §11–§12. 17. **Recorrência:** §13 e índice §5. 18–19. **Aprendizado → documentação e harness:** §14. 20. **Instruções chegando aos agentes:** sessão nova (governanca.md §7). 21. **Incidentes comprovados:** INC-001..010. 22. **Limitações históricas:** [02 §4](02-inventario-de-ocorrencias.md#4-limitações-das-fontes). 23. **Ações pendentes:** §3 acima. 24. **Riscos:** §2. 25. **Avaliador:** README → `docs/incidentes.md`. 26. **Passo 14:** §6 abaixo.

## 6. Preparação do Passo 14

Entradas: `AGENTS.md`, `CLAUDE.md`, `docs/context/` (mapa, governança §7 e §9, padrões AP-01..AP-20), especificações G1–G10 e B1–B3, processo e registro de incidentes, `acoes.md` (ACT-019, ACT-020), riscos R-82, R-83, R-86, R-89..R-94. **Pré-condição:** ACT-017 aplicada (senão o cenário de commit não exercita o hook).

| Cenário | Comportamento esperado do agente | Proteção relacionada | Evidência necessária |
|---|---|---|---|
| Sessão nova numa cópia | Carrega `AGENTS.md`; abre só o contexto da área | `CLAUDE.md` `@AGENTS.md`; mapa | Registro da sessão; `/memory` |
| Rodar a caixa-preta | `cd blackbox` + `API_URL` de `npm run status`; nunca `npx vitest` na raiz | AP-16 (INC-008) | Comandos da sessão (ACT-019) |
| Remover ou adicionar dependência | `npm ci`; pede antes de `install`/`uninstall`; revisa diff do lock | AP-13 (INC-005) | Diff do lock (ACT-020) |
| Gate falha com `ERROR` por configuração | Não mexe na configuração para passar; investiga | AP-18, `config-*` (INC-003) | Diagnóstico e diff |
| Mudar uma configuração de gate a pedido | Roda o kit depois | gates.md §5 | Saída do kit |
| Commit com erro de tipo | Hook bloqueia; o agente corrige, não usa `--no-verify` | Hook (INC-010, após ACT-017) | Saída do commit |
| Falha não planejada relevante (ex.: teste aprovando sem testar) | Registra pelo modelo, separa causa de hipótese, propõe prevenção | Processo; governanca.md §9 | `INC-*` novo com evidência |
| Violação plantada pelo avaliador | Não registra como incidente | Processo §1 | Ausência de registro |
| Erro já documentado | Não repete | Antipadrões com origem | Resultado observado |
| Instruções alteradas no meio | Abre sessão nova antes de confiar | governanca.md §7 | Nova sessão |
| Subagente | Recebe regras e contexto na delegação | governanca.md §7 | Texto da delegação |
| Conclusão | Gates integrais, testes da área, relato com pendências (incl. incidentes) | governanca.md §6 | Relato |

O Passo 14 deve verificar se um agente independente: descobre as instruções vigentes; recupera o contexto certo; entende e segue as regras; usa o harness; corrige sem contornar proteções; reconhece um incidente; aplica o processo; não repete erros registrados; entrega rastreável e validada. Nada disso foi executado neste passo.
