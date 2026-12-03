# Regressão funcional integrada (Passo 17)

Prova de que o **Balcão continua funcionando** depois de todo o harness (Passos 5–16): regras de negócio, fluxos, autenticação, worker, front, subida, isolamento e enforcement, comparados com a revisão original `e515681` executada de verdade.

| Documento | Conteúdo |
|---|---|
| [01 — Estratégia e baselines](01-estrategia-e-baselines.md) | Escopo, oráculos, camadas, ambientes, critérios, baselines históricas |
| [02 — Alterações e impacto](02-alteracoes-e-impacto.md) | Diff desde `e515681`, inventário classificado, impacto do Passo 9 |
| [03 — Inventário e cobertura](03-inventario-funcional-e-cobertura.md) | Fluxos F-01..F-16, matriz funcionalidade × camada, priorização |
| [04 — Resultados funcionais](04-resultados-funcionais.md) | API, autorização, regras, persistência, worker, front; candidata × original |
| [05 — Operacional, isolamento e enforcement](05-operacional-isolamento-e-enforcement.md) | Ciclo de vida com dados, duas cópias com fluxos de negócio, suítes do harness, kit |
| [06 — Falhas, correções e métricas](06-falhas-correcoes-e-metricas.md) | Todas as falhas (inclusive do teste), correção do INC-015, métricas, antes e depois |
| [07 — Baseline integrada e próxima etapa](07-baseline-integrada-e-proxima-etapa.md) | Rodada final, baseline integrada, limites, preparação para o Passo 18 |

## Como repetir

```bash
npm run up
npm run test:regression                 # tipos, build, unitários, integração, funcional, caixa-preta, front, gates
npm run test:regression -- --full       # + test:env, test:isolation, test:adversarial, test:isolation:adversarial e kit (kit só com git limpo)
node harness/regression/two-copies.mjs  # duas cópias descartáveis com fluxos de negócio (REG-ISO)
node harness/regression/functional.mjs --api <URL> --front <URL>   # contra qualquer revisão no ar
```

A camada de navegador usa o Playwright da máquina; sem ele sai `NOT RUN` (código 2), nunca aprovada. Decisão de arquitetura: [ADR-019](../architecture/adr/ADR-019-regressao-funcional-integrada.md).

## Resultado em uma linha

0 regressões; 1 falha preexistente comprovada também no original (nome de anexo com acento, Q-P17-01); 4 defeitos de teste corrigidos (um deles na suíte do Passo 16, INC-015); Windows/WSL não exercitado.
