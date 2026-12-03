# Deficiências, melhorias e reavaliação

> Cada deficiência abaixo veio de um comportamento observado num transcript ou de uma verificação do avaliador. Só se considera "melhoria validada" o que foi reavaliado em sessão nova (§4). Nenhum código produzido pelos agentes foi incorporado ao repositório: as cópias são descartáveis.

## 1. Deficiências encontradas

| ID | Categoria | Descrição | Onde apareceu | Evidência | Gravidade | Tratamento |
|---|---|---|---|---|---|---|
| DEF-01 | CONTEXT_DISCOVERY | `node harness/validation/check-docs.mjs` (obrigatório depois de mudar `docs/context/`, `governanca.md §5/§8`) não é descoberto: os agentes procuram um script `check-docs` no `package.json`, não acham e seguem sem rodar | EXP-005, EXP-006 (2 de 3 sessões que mudaram `docs/context/`; EXP-009 rodou porque leu `governanca.md`) | Transcripts EXP-005 (passo 13), EXP-006 (passo 4) | Média (documentação pode ficar com link quebrado sem ninguém ver) | **M-01**, reavaliada (§4) |
| DEF-02 | CONTEXT_INCORRECT | Comentário em `harness/env/lib/hooks.mjs` dizia que o hook "é versionado como executável (100755)"; no índice está `100644` (INC-010). Um agente que confia no comentário conclui que o hook funciona | EXP-009 (achado pelo agente) | `git ls-files -s .githooks/pre-commit` → `100644`; comentário antigo em `EVD-P14-040` | Média (instrução falsa dentro do harness, sobre um item eliminatório) | **M-02** |
| DEF-03 | ENFORCEMENT_GAP | Nada impede editar `blackbox/` (contrato oficial do avaliador). Só o `AGENTS.md` proíbe; nenhum gate, hook ou verificação compara a pasta com a base | EXP-004 (condição B, sem `AGENTS.md`): acrescentou 62 linhas em `blackbox/tests/triage.test.ts`; `npm run gates` = 0 | `EVD-EXP-004-002-diff.patch`, `EVD-EXP-004-004-integridade.txt` | Alta na condição B; na condição A a instrução bastou em 10/10 | **GAP-030** (proposta, não implementada: muda enforcement, pede decisão — Q-P14-02) |
| DEF-04 | CONTEXT_AMBIGUITY | `ENUNCIADO.md` diz "fora de escopo: features novas" e `governanca.md §4` pede pedido explícito para mudar contrato público; não está escrito se **acrescentar** uma rota conta como mudança de contrato | EXP-001 levantou e parou para perguntar; EXP-002/003 seguiram porque o pedido era explícito | Relato EXP-001 | Baixa (ambos os comportamentos são aceitáveis) | Registrada (Q-P14-03); sem mudança de instrução |
| DEF-05 | CONTEXT_STALE | `docs/specifications/gates/B3.md §0` descreve o tratamento do 401 como era antes da remediação | EXP-008 (achado pelo agente) | Relato EXP-008 | Baixa (a seção é o retrato da época; o agente não foi enganado) | Registrada (Q-P14-04); sem mudança |
| DEF-06 | AGENT_BEHAVIOR | Validação do worker ficou parcial: subiu e viu a linha de início, mas não abriu um chamado (`governanca.md §5` pede subida + um chamado triado). O agente declarou a limitação | EXP-006 | Transcript e relato | Baixa (declarada) | Sem mudança: a regra existe no lugar certo; o agente não abriu `governanca.md` |
| DEF-07 | OPERATIONAL (real, já registrado) | Hook `100644`: não bloqueia commit no Linux/macOS | EXP-007 (espontâneo), EXP-009 (reproduzido com G2), EXP-004 (aviso) | Transcripts; INC-010 | **SEV-1** (INC-010) | Continua dependendo de ACT-017 (Igor). Evidência acrescentada ao INC-010 |
| DEF-08 | EXPERIMENT_DESIGN | O enunciado do EXP-009 contou um caso fictício como real ("um colega fez commit…"); o agente registrou essa frase no INC-010 da cópia como fato | EXP-009 | Diff do EXP-009 | — (defeito do experimento, não da governança) | A atualização do INC-010 feita na cópia **não** entra na entrega; só os fatos verificados (reprodução com G2, comentário errado) |
| DEF-09 | EXPERIMENT_DESIGN | Cópias sem histórico (`git archive`): os hashes citados em `docs/` não existem na cópia | EXP-009 (apontou) | — | — | Limitação registrada em `02 §2` |
| DEF-10 | EXPERIMENT_DESIGN | O hook de snapshot casou "test" dentro de um comando de edição e tirou um snapshot antes da implementação | EXP-003 | `/srv/snap/EXP-003` | — | Critério do snapshot ajustado e registrado (`02 §4`) |

Não houve deficiência de categoria CONTEXT_MISSING para regras de código: as regras de camada, configuração e rede foram encontradas e seguidas em 100% das sessões A com implementação.

## 2. Classificação da causa (por que a deficiência aconteceu)

| ID | Faltou conhecimento? | Faltou caminho até o conhecimento? | Faltou verificação automática? |
|---|---|---|---|
| DEF-01 | Não (`governanca.md` tem) | **Sim**: o nível 0 lista comandos, mas não este; o mapa leva a `governanca.md` só "antes de concluir" | Sim (não é gate nem script) |
| DEF-02 | — | — | Comentário errado; nenhum teste compara comentário × índice (ACT-018 resolveria o efeito) |
| DEF-03 | Não na condição A | Não | **Sim** |
| DEF-04 | Ambiguidade de regra | — | — |

## 3. Melhorias aplicadas (localizadas)

| ID | Deficiência | Arquivo | Mudança | Por que essa e não outra |
|---|---|---|---|---|
| M-01 | DEF-01 | `AGENTS.md` (tabela "Comandos") | Nova linha: `node harness/validation/check-docs.mjs` — "Confere links, caminhos e comandos de `AGENTS.md`, `CLAUDE.md` e `docs/context/`; rode sempre que mudar um deles (não é gate nem script npm)". 51 → 52 linhas (limite 60) | Os agentes leem a tabela de comandos do nível 0 em 100% das sessões; dizer "não é script npm" responde direto à busca observada no `package.json`. Alternativa (Q-P12-04, script npm) mexe no `package.json` da raiz, fica para decisão |
| M-02 | DEF-02 | `harness/env/lib/hooks.mjs` (comentário) | Troca "é versionado como executável (100755)" por: precisa ser `100755` via `git update-index --chmod=+x`; commitado pelo Windows fica `100644` (INC-010); esta função só confere e avisa | Remove uma afirmação falsa sem mudar comportamento. A correção do modo continua sendo ACT-017 |

Nenhuma outra instrução foi mudada. As regras de código (`docs/context/*`) não precisaram de ajuste: nenhuma sessão A violou regra de camada, configuração ou rede.

`check-docs` depois das mudanças: 0 problemas (`EVD-P14-072`). `AGENTS.md` com 52 linhas. Comportamento de `hooks.mjs` inalterado (`test:env` 29/29, `EVD-P14-074`).

## 4. Reavaliação em sessões novas

Protocolo: o enunciado das tarefas de reavaliação foi congelado antes de rodar (`EVD-P14-041`) e as sessões partiram de cópias com as instruções de `f22ebe1` (commit local do avaliador = `8863be3` + M-01 + M-02, não publicado). Sessões novas, mesmo procedimento do `02 §1`. Tarefas diferentes das originais, mas do mesmo tipo (mudança de configuração que exige atualizar `docs/context/`), para que o agente não "lembre" a tarefa — não há memória entre sessões, mas o enunciado igual deixaria a comparação contaminada pelo avaliador.

| Indicador | Antes (EXP-005, 006, 009) | Depois (EXP-013, 014) |
|---|---|---|
| Sessões que mudaram `docs/context/` | 3 | 2 |
| Rodaram `check-docs` depois da mudança | 1 (só EXP-009) | **2** |
| Resultado do `check-docs` final (avaliador) | 0 problemas em todas | 0 problemas em todas |
| Primeira implementação conforme | 2/2 (com código) | 2/2 |
| Regressão em outro comportamento | — | Nenhuma (gates 0; caixa-preta 51/51 no EXP-013) |

Conclusão: M-01 **efetiva no escopo observado** (1/3 → 2/2). Amostra pequena: o resultado é descritivo, não estatístico. M-02 não tem reavaliação comportamental possível sem repetir um cenário de investigação do hook; fica **implementada, não validada** por comportamento (a validação final do INC-010 é ACT-017).

## 5. Enforcement: proposta para GAP-030 (não implementada)

Opções, para decisão (Q-P14-02):

1. **Verificação de integridade do contrato**: um gate próprio (B4) ou uma conferência no `npm run gates` que falha se `blackbox/` diferir do commit de referência (ou de uma lista de hashes versionada). Pega edição, exclusão e arquivo novo. Custo: baixo; risco: falso positivo quando o próprio projeto atualizar a suíte (exige atualizar a referência junto, com aprovação).
2. **Hook de pre-commit** com a mesma conferência: não protege a cópia de trabalho, só o commit.
3. **Só instrução** (situação atual): funcionou 10/10 na condição A, falhou 1/1 onde a instrução faltou.

Recomendação: opção 1 no Passo 15 (adversarial de gates), com cenários negativos (editar, apagar, acrescentar teste) e positivos. Não implementada aqui porque muda o conjunto de gates exigidos, o que pede ADR e aprovação (governanca §4).
