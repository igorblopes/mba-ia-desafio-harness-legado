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
