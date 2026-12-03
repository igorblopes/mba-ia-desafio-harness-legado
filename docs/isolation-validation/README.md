# Validação adversarial do isolamento entre cópias (Passo 16)

> 2026-12-03 · revisão inicial `c9387aa`. Complementa a implementação e a validação do Passo 6 ([docs/isolation](../isolation/10-isolation-summary.md)), sem substituí-la.

## Resultado em uma linha

37 cenários adversariais com 4 cópias reais (clone, worktree com o mesmo nome de pasta, caminho prefixo, cópia nunca subida) e recursos de controle de terceiros: **2 deficiências reais encontradas e corrigidas** (falsa readiness com porta tomada; trava atribuída a outra cópia), 35/35 executáveis aprovados depois, nenhuma interferência de dados, worker, gates ou ciclo de vida; Windows/WSL não exercitado.

## Documentos

| Documento | Conteúdo |
|---|---|
| [01 — Requisitos, contratos e ameaças](01-requisitos-contratos-e-ameacas.md) | Requisitos oficiais, contratos do Passo 6, modelo de ameaças T-ISO-01..18, fronteiras TB-ISO-01..05 |
| [02 — Inventário e propriedade](02-inventario-e-propriedade.md) | Recursos observados, classe, como a propriedade é provada, compartilhados autorizados, configuração efetiva |
| [03 — Catálogo de cenários](03-catalogo-de-cenarios.md) | 37 cenários `ISO-ADV-<CAT>-NNN` com oráculo; como rodar |
| [04 — Resultados](04-resultados.md) | Antes, antes-r2 e depois, cenário a cenário |
| [05 — Deficiências e correções](05-deficiencias-e-correcoes.md) | DEF-ISO-01/02 (reprodução, causa raiz, correção, regressão) e falhas do próprio teste TDD-ISO-01..05 |
| [06 — Métricas e baseline](06-metricas-e-baseline.md) | Contagens, taxas com numerador e denominador, antes × depois, regressões, baseline de robustez |
| [07 — Limites, riscos e Passo 17](07-limites-riscos-e-proxima-etapa.md) | Fronteiras, riscos R-107..109, GAP-034/035, decisões Q-P16-01..03, matriz para o Passo 17 |

## Como repetir

```
npm run test:isolation:adversarial
```

Precisa de Docker no ar e de ~20–35 minutos. Cria tudo numa pasta temporária, nunca toca outras cópias nem recursos de terceiros, e desce tudo ao fim. Rode sempre que mudar `harness/env/`.

Incidentes: [INC-013](../incidentes/INC-013.md), [INC-014](../incidentes/INC-014.md).
