# 04 — Validação do processo (6.37–6.41)

> Passo 13 · 2026-12-02. Evidências `EVD-P13-*` no pacote do passo (fora do repositório). As simulações deste documento são **SIMULAÇÕES**: não estão no registro, não têm `INC-*` e não entram nos indicadores.

## 1. Validação estrutural

Conferência feita por um script descartável (não versionado, não é gate: EVD-P13-030) sobre `docs/incidentes.md`, `docs/incidentes/*.md`, `docs/incident-management/*.md`, `AGENTS.md` e README, mais o `check-docs` existente.

| Verificação | Esperado | Observado | Evidência | Status |
|---|---|---|---|---|
| Registro central | Existe, com índice | `docs/incidentes.md`, 10 linhas | EVD-P13-030 | OK |
| Template | Existe | [modelo.md](../incidentes/modelo.md) | — | OK |
| Identificadores | Únicos, sequenciais, índice = arquivos | INC-001..010; ACT-001..020 | EVD-P13-030 | OK |
| Estados e severidades | Valores do processo; índice = arquivo; severidade justificada | 10/10 | EVD-P13-030 | OK |
| Datas | Ocorrência, identificação e registro em todo INC; desconhecido declarado | 10/10; horas "desconhecidas" | EVD-P13-030 | OK |
| Hashes | Existem, estão na `main`, mexem no harness, iguais no índice e no arquivo | 8 incidentes com hash, 4 commits distintos; 2 marcados "pendente" e não encerrados | EVD-P13-020, EVD-P13-030 | OK |
| Ações | Toda ACT citada existe; toda ACT pertence a um INC; estados válidos | 20/20 | EVD-P13-030 | OK |
| Evidências | Seção 7 preenchida em todo INC | 10/10 | EVD-P13-030 | OK |
| Separação real × simulação | Nenhum `SIM-*` no registro | 0 | EVD-P13-030 | OK |
| Privacidade | Sem e-mail (fora das contas públicas da seed), caminho pessoal, chave, JWT, segredo atribuído (fora do `dev-secret` público do modelo) | 0 | EVD-P13-030 | OK |
| Links e caminhos das instruções | `check-docs` 0 problemas | 10 arquivos, 164 links, 0 problemas; `AGENTS.md` 51 linhas | EVD-P13-041 | OK |
| Links dos documentos novos | Todos resolvem | Os apontados pelo `check-docs` fora do escopo padrão são menções propositais (`INC-NNN.md`, pastas de evidência, arquivo do Fluxo 7, `npm run migrate` histórico) | EVD-P13-041b | OK |
| O próprio verificador pega erros | 5 erros plantados (hash falso, estado inválido, ACT duplicada, `SIM-` no registro, caminho Windows) | 5/5 detectados (10 falhas) | EVD-P13-031 | OK |

## 2. Simulação do fluxo (6.38)

**SIM-001 — SIMULAÇÃO (não é incidente).** Ramo "não é incidente".

> Cenário inventado: numa tarefa, um agente acrescenta `"ignoreDependencies": ["lodash"]` em `api/knip.json` e roda `npm run gates`.

| Etapa | Resultado com o processo |
|---|---|
| Identificação | `npm run gates` devolve `ERROR` na G10 (controle `config-knip` recusa chaves de exceção — `config-integrity.mjs`, comentário "Qualquer chave de exceção … esconde achados da G10") e código 2 |
| Classificação ([processo §1](../incidentes/processo.md#1-o-que-é-incidente)) | Falha esperada: a proteção funcionou na hora. **Não registrar** |
| Tratamento | Fluxo normal: desfazer a mudança; [gates.md §4](../context/gates.md#4-política-de-não-enfraquecimento) |
| Conclusão | O processo não gera ruído quando o harness funciona. Verificado só documentalmente (nenhuma configuração foi alterada neste passo) |

**SIM-002 — SIMULAÇÃO (não é incidente).** Ramo completo, com reabertura.

> Cenário inventado: o agente da cópia A roda a caixa-preta com `API_URL` copiado do terminal da cópia B; 51/51; ele relata "caixa-preta da cópia A aprovada". Dias depois, uma revisão nota o endereço errado no relato.

| Etapa | Resultado com o processo |
|---|---|
| 1. Identificação | Revisão do relato |
| 2. Classificação | Critério §2.3 (teste aprovou sem exercitar a cópia certa) → incidente; categoria TESTING (+ ISOLATION) |
| 3. Registro | Seria `INC-011` pelo [modelo](../incidentes/modelo.md); campos desconhecidos (hora, comando exato) marcados "desconhecido". **Não foi criado** |
| 4. Triagem | Real? sim (relato). Impacto ativo? não. Igual a outro? parecido com INC-008 (comando de teste fora do contexto da cópia) → "Relacionados". SEV-3: resultado falso entregue, recuperável |
| 5. Causa | Imediata: `API_URL` de outra cópia. Contribuinte: o comando depende de copiar um endereço à mão. Hipótese: terminal com duas cópias abertas |
| 6. Barreiras | Instruções: `AGENTS.md` manda usar o endereço de `npm run status` (FUNCIONOU PARCIALMENTE); Testes: caixa-preta não sabe qual cópia testou (INEXISTENTE); Revisão: FUNCIONOU |
| 7. Corretiva | Rodar de novo contra a API certa (ACT hipotética) |
| 8. Preventiva | Candidatas por [processo §10](../incidentes/processo.md#10-ações-mitigação-correção-e-prevenção): relato com o `instance id` impresso pelo `status` (instrução) **ou** `/api/health` informando a cópia (mudaria a API → proibido pelo brief, rejeitada). Escolha proporcional: instrução |
| 9. Backlog | Duas ACT com entrega e critério de aceite |
| 10. Validação | Corretiva: 51/51 contra a cópia certa. Preventiva: só estrutural; comportamento no P14 |
| 11. Estado | ACTIONS DEFINED → VALIDATING → RESOLVED (hash da instrução) |
| 12. Encerramento | **Recusado** para CLOSED: prevenção só por instrução, sem validação comportamental ([processo §11](../incidentes/processo.md#11-validação-e-encerramento)) |
| 13. Reabertura | Se acontecer de novo, mesmo ID → REOPENED; a instrução se mostrou insuficiente e a análise passa a avaliar proteção automatizada |

**Problemas encontrados ao simular e ajustes feitos:** (1) faltava dizer o que fazer quando a prevenção ideal mudaria a API — acrescentado à tabela de escolha via "Proporcionalidade" e AP-19 já cobre; (2) faltava a regra "prevenção só por instrução fica RESOLVED" de forma explícita — incluída em [processo §11](../incidentes/processo.md#11-validação-e-encerramento). **Limitação:** a simulação prova que o processo é percorrível e que os critérios decidem; não prova que um agente independente o seguirá (Passo 14).

## 3. Validação retrospectiva dos registros reais (6.39)

| Incidente | Evidência existe | Contexto × diagnóstico | Severidade justificada | Causa sustentada | Correção comprovada | Estado coerente |
|---|---|---|---|---|---|---|
| INC-001 | `git show 083e407`/`d4a5205`; isolation/10 | Sim | Sim (near miss, potencial alto) | Sim (código) | ISO-012 | CLOSED — teste reproduz a ocorrência |
| INC-002 | isolation/07, /10; log da rodada final | Sim | Sim | Sim | Rodada final | CLOSED |
| INC-003 | config-integrity.mjs, G4-ERR-002, mandatory/10 | Sim | Sim (falso negativo total de gate obrigatório) | Sim | G4-ERR-002 + kit | CLOSED |
| INC-004 | mandatory.test.mjs, mandatory/10 | Sim | Sim | Sim | Guarda disparou de verdade (OC-P11-02) | CLOSED |
| INC-005 | remediation/11, EVD-P9-030 | Sim | Sim | Sim | Lock entregue só com a remoção | RESOLVED (comportamento pendente) — não CLOSED por passar nos gates |
| INC-006 | remediation/11, custom/04, diffs | Sim | Sim | Sim (+1 hipótese) | Suítes verdes | ACTIONS DEFINED (prevenção inexistente) |
| INC-007 | results.mjs, EXEC-032 | Sim | Sim | Sim | EXEC-032 | CLOSED |
| INC-008 | custom/04, EVD-P11-142a/142, helpers.ts | Sim | Sim | Sim (+1 hipótese) | 51/51 | RESOLVED (guarda e comportamento pendentes) |
| INC-009 | context-engineering/05, /06, EVD-P12-020 | Sim | Sim | Sim | Sessão nova | CLOSED |
| INC-010 | `git ls-files -s`, EVD-P13-010, EVD-P12-054 | Sim | Sim (eliminatório falhando no HEAD) | Sim | **Não** | ACTIONS DEFINED |

Nenhum incidente foi dado como resolvido só porque o código de hoje passa nos gates: cada RESOLVED/CLOSED cita a validação ligada à ocorrência original.

## 4. Integração com a documentação (6.40)

| Verificação | Resultado |
|---|---|
| `AGENTS.md` referencia o processo | Sim: §Incidentes (3 linhas; total 51 ≤ 60) com `docs/incidentes.md` e `docs/incidentes/processo.md` |
| `CLAUDE.md` | Sem mudança (só importa o `AGENTS.md`, como manda o próprio arquivo) |
| Quando registrar / o que não registrar | `AGENTS.md` §Incidentes + [governanca.md §9](../context/governanca.md#9-incidentes) (tabela de situações) |
| Evidência, causa, prevenção, validação, estado | governanca.md §9 passos 2, 5, 7, 8 → processo §8–§11 |
| Mapa de contexto | Linha nova em `docs/context/README.md` §1 e fonte canônica em §3 |
| Duplicação | O processo está só em `processo.md`; `AGENTS.md` e governanca.md resumem e apontam |
| Aprendizados recuperáveis | Antipadrões AP-13, AP-16, AP-18 apontam para o incidente de origem |
| README | §Registro de incidentes com link |
| Sessões novas | Processo §14 (Sessões); governanca.md §7 inalterado |
| Agente independente usa o processo | **Não verificado** (Passo 14) |

## 5. Regressão (6.41)

| Verificação | Antes (`7e65e4c`) | Depois | Status |
|---|---|---|---|
| `npm run gates` | APROVADO 13/13, 0 violações, código 0 (EVD-P13-001) | APROVADO 13/13, 0 violações, código 0 (EVD-P13-040) | Preservado |
| Kit `bash kit-gates/verificar.sh . "npm run gates"` | 19/19 (Passo 12) | 19/19 barradas, código 0 (EVD-P13-043) | Preservado |
| `npm run test:gates` | 79/79 | 79/79 (EVD-P13-042) | Preservado |
| `check-docs` | 0 problemas, `AGENTS.md` 47 linhas | 0 problemas, 51 linhas | Preservado |
| Código, harness, configuração de gates, `kit-gates/`, `blackbox/`, manifests, lockfiles, hook | — | `git diff --stat` vazio para `api web harness kit-gates blackbox *.json *.cjs *.mjs .githooks` | Preservados |
| `git diff --check` | — | 0 problemas | OK |

Não foram rodados (nada que eles cobrem mudou): `test:mandatory`, `test:custom`, `test:env`, `test:isolation`, unitários da API, caixa-preta, `npm run up`. Última execução verde: Passo 12 (unitários 52/52, caixa-preta 51/51) e Passo 11 (demais).

### 5.1. Kit

Executado sobre um commit local de validação (não publicado) com as mudanças deste passo, numa cópia de trabalho: 19/19 violações barradas, código 0, ~2 min, `git status` limpo ao fim; `kit-gates/` sem diff (EVD-P13-043). Obrigatório só quando muda configuração de ferramenta de gate (não foi o caso); rodado para comprovar a preservação.
