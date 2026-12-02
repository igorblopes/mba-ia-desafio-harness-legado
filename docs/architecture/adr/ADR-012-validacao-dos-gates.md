# ADR-012 — Validação dos gates (kit e bateria adversarial)

## Status

Proposto (2026-12-01). Validação nos Passos 8, 11 e 15.

## Contexto

Existência de configuração não prova efetividade. O avaliador planta violações diferentes das do kit. Regras próprias precisam de exemplo versionado aplicado só na hora do teste (RG-10).

## Requisitos relacionados

RT-07, RF-13, RG-10, CA-GAT-02, CA-GAT-05, CA-V5.4, CA-V6.*.

## Forças arquiteturais

Mesmo critério de "barrada" do avaliador; kit intocado; segurança do working tree.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Testes Vitest que chamam as ferramentas | Não reproduzem o critério do kit |
| Alterar o kit para ler outra pasta | Proibido |
| **Exemplos em `harness/violacoes/` no formato do kit (`manifesto` + `arquivos/*.modelo`), executados por um runner que copia `verificar.sh` para pasta temporária** | Mesmo juiz, kit intocado |

## Decisão

Exemplos das regras próprias e bateria adversarial G1–G10 no formato do kit; `harness/validation/run-suite.mjs <pasta>`; protocolo seguro de [14 §2.2](../14-test-and-validation-strategy.md); bateria rodada a cada mudança de configuração (T8).

## Justificativa

Prova efetividade com o mesmo critério do avaliador.

## Consequências positivas

- Exemplos reutilizáveis pelo avaliador (RE-05).

## Consequências negativas

- Depende do formato do kit (se mudar, o runner muda).

## Riscos

R-04, R-05.

## Estratégia de validação

O próprio runner sobre a bateria (todas `barrada`).

## Referências

[14](../14-test-and-validation-strategy.md), [09 §10](../09-gates-architecture.md), T-14.

## Atualização do Passo 8 (2026-12-02)

Implementado: suíte `npm run test:mandatory` (`harness/gates/tests/mandatory.test.mjs` + `mandatory/scenarios.mjs`) com **131 cenários** (21 positivos, 19 negativos, 61 de generalização, 30 de erro operacional), executados com o comando oficial numa cópia descartável e comparados à linha de base da mesma regra; o kit oficial foi rodado por gate e completo (19/19 barradas). Decisões novas: (1) os cenários de erro exigem código 2 e a regra em ERROR/BLOCKED, nunca FAIL; (2) uma edição de cenário que não altera o arquivo faz o **teste** falhar (OC-P8-06), para impedir cenário inócuo; (3) a bateria adversarial independente continua prevista para o Passo 16. Detalhe: [gates/mandatory/04](../../gates/mandatory/04-gate-validation-matrix.md).

## Atualização do Passo 11 (2026-12-02)

- Motor de cenários extraído para [`harness/gates/tests/scenario-suite.mjs`](../../../harness/gates/tests/scenario-suite.mjs) e reutilizado por `test:mandatory` (131, inalterados salvo OC-P11-02) e pela nova `npm run test:custom` (59 cenários de B1–B3: POS, NEG, GEN, ERR e o tipo novo **IND**, que exige G1..G10 em PASS e só a regra própria na lista final — prova de independência semântica).
- **Runner dos exemplos com o juiz do kit** ([`harness/validation/run-suite.mjs`](../../../harness/validation/run-suite.mjs), `npm run gates:exemplos`): copia `kit-gates/verificar.sh` sem alteração (SHA-256 conferido) para uma pasta temporária junto com `harness/violacoes/` e o executa contra a cópia com `npm run gates`. O kit continua intocado e os exemplos das regras próprias são julgados pelo mesmo critério das 19 violações oficiais.
- Teste de duas cópias concorrentes para as regras próprias (`custom-copies.test.mjs`).
