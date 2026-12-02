# 17 — Resumo da Análise de Gaps (Passo 10)

> 2026-12-02, sobre `b4a85c6`. **Etapa documental**: nada foi implementado; código, configs de gate, catálogo, manifestos, lockfiles e `kit-gates/` intocados.

## Índice

| Doc | Conteúdo |
|---|---|
| [01](01-current-harness-assessment.md) | Entrada, requisitos oficiais das regras próprias, referência atual (gates 0, kit 19/19) |
| [02](02-protection-inventory.md) | 35 mecanismos de proteção |
| [03](03-architectural-and-operational-invariants.md) | 29 invariantes e estado de proteção |
| [04](04-mandatory-gates-coverage-matrix.md) | Cobertura e limites de G1–G10; defeitos D-01..D-03 |
| [05](05-gap-catalog.md) | 27 gaps |
| [06](06-incident-and-root-cause-analysis.md) | Padrões das violações, ocorrências reais, causas raiz |
| [07](07-agent-failure-scenarios.md) | 18 cenários hipotéticos de agentes; instruções |
| [08](08-custom-gate-candidates.md) | 16 candidatos |
| [09](09-overlap-and-eligibility-analysis.md) | Elegibilidade e sobreposição |
| [10](10-tooling-and-feasibility-assessment.md) | Ferramentas, sondas, generalização, FP/FN |
| [11](11-cost-benefit-and-prioritization.md) | Custo × benefício, scores, ranking, seleção |
| [12](12-selected-custom-gates.md) | B1–B3: escopos, integração, obrigatoriedade, impacto, conformidade |
| [13](13-rejected-and-deferred-candidates.md) | Rejeitados, adiados, correções de gate |
| [14](14-custom-gates-validation-strategy.md) | 51 cenários planejados, adversarial, evidências |
| [15](15-custom-gates-implementation-plan.md) | Plano do Passo 11 e grafo |
| [16](16-residual-gaps-and-risks.md) | Backlog residual, R-72..R-79, pendências |
| Specs | [B1](../specifications/gates/B1.md), [B2](../specifications/gates/B2.md), [B3](../specifications/gates/B3.md) |
| ADR | [ADR-016](../architecture/adr/ADR-016-regras-proprias-do-harness.md) |

## Respostas da Definition of Done (§11 do roteiro)

1. **Protegido hoje:** G1–G10 (kit 19/19), integridade das configs, executor, contrato HTTP (caixa-preta), subida/isolamento (OP/ISO), lockfiles na subida — 15 invariantes PROTEGIDOS.
2. **Desprotegido relevante:** valores de instância fixos em código novo (INV-005), banco fora dos repositórios (INV-002/003), rede do front fora da camada (INV-011), `skip`/`todo` (INV-013), instruções e hook (INV-028/029).
3–4. **Gaps:** 27 (16 confirmados, 6 plausíveis, 4 hipóteses, 1 indeterminado), cada um com evidência em [05](05-gap-catalog.md).
5. **Defeitos de gates existentes:** G3 `skip`/`todo` (condicionado a Q-P10-02), G8 diagnóstico de import não resolvido, G6 tipos internos do express (Q-P8-03).
6. **Novas necessidades:** GAP-001..004.
7. **Invariantes:** 29 ([03](03-architectural-and-operational-invariants.md)).
8. **Erros recorrentes:** camada errada acessando dados; endereço fixo; front duplicando acesso; export sem consumidor; testes acoplados a caminho.
9. **Erros de agente que escapam:** 14 de 18 cenários ([07](07-agent-failure-scenarios.md)).
10. **Justificam enforcement:** GAP-001, 002, 003, 004.
11. **Tratamento diferente:** 23 gaps (instrução, teste, correção de gate, aceite, pendência).
12–14. **Candidatos:** 16; critérios E1–E14; rejeitados/adiados com motivo em [13](13-rejected-and-deferred-candidates.md).
15–17. **Selecionadas:** B1 (INV-005), B2 (INV-002/003), B3 (INV-011) — por evidência, impacto e independência.
18. **Diferença de G1–G10:** B1 × G5 (dispensar × ler o ambiente), B2 × G4 (escopo disjunto, tipo × valor), B3 independente ([09 §2](09-overlap-and-eligibility-analysis.md#2-sobreposição-com-g1g10-624)).
19. **Ferramentas:** plugin ESLint local (B1, B3), dependency-cruiser (B2) — já instalados.
20. **Permitido/proibido:** nas specs §1.
21. **Generalização:** 16 cenários GEN em arquivos novos e pastas novas.
22. **FP/FN:** [10 §4–5](10-tooling-and-feasibility-assessment.md).
23. **Reprodução pelo avaliador:** `cp harness/violacoes/B<n>-…/arquivos/<caminho>.modelo <caminho>` → `npm run gates` falha com `B<n> <caminho>` → `rm <caminho>`.
24. **Integração:** unidades `eslint` e `depcruise` existentes + mapeamento nos adaptadores.
25. **Ordem:** 11.0 → 11.2 (B1) → 11.3 (B2) → 11.4 (B3) → 11.5; 11.1 condicional.
26–27. **Testes e evidências:** [14](14-custom-gates-validation-strategy.md).
28. **Riscos:** R-72..R-79 + R-41, R-68, R-70, R-71.
29. **Gaps futuros:** backlog P11 (hook), P12, P13, P15, P17, P18 ([16](16-residual-gaps-and-risks.md)).

## Indicadores efetivamente obtidos

| Indicador | Valor |
|---|---:|
| Mecanismos de proteção inventariados | 35 (29 automatizados; 2 inexistentes; 1 nocivo) |
| Invariantes | 29 — protegidos 15 · parciais 8 · só documentados 2 · não protegidos 3 · indeterminado 1 |
| Invariantes sem proteção automatizada (DOC + NÃO + IND) | 6 |
| Gaps | 27 — confirmados 16 · plausíveis 6 · hipóteses 4 · indeterminado 1 |
| Por categoria | arquiteturais 6 · operacionais 5 · enforcement 4 · governança 3 · testes 3 · segurança 2 · funcionais 2 · tooling 2 |
| Ocorrências reais analisadas | 11 com relação a proteção (OC-P5-05, OC-P6-05, OC-P8-03/04/06, OC-P9-01..06), de 29 registradas nos Passos 5–9 (OC-P5-01..05, OC-P6-01..05, OC-P7-01..07, OC-P8-01..06, OC-P9-01..06) |
| Cenários hipotéticos de agentes | 18 |
| Candidatos | 16 — elegíveis 3 · pendentes 4 · não elegíveis 9 (correções de gate 3, redundantes 2, outros 4) |
| Rejeitados / adiados | 6 / 4 (+ 3 encaminhados como correção de gate) |
| Regras próprias selecionadas | **3** (mínimo do brief: 2) |
| Ferramentas consideradas / recomendadas | 6 / 2 (ambas já instaladas) |
| Exemplos válidos / de violação planejados | 13 / 6 |
| Cenários de validação planejados | 51 |
| Decisões arquiteturais | 1 ADR novo (ADR-016) |
| Riscos novos | 8 (R-72..R-79) |
| Gaps destinados a outras entregas | 23 |
