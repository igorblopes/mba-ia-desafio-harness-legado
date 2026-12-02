# 12 — Resumo da Remediação (Passo 9)

## Resultado

As 55 linhas que `npm run gates` listava em `282a4bf` (37 IDs de violação, G2 e G4–G10) foram corrigidas **no código**, em oito unidades (REM-01..REM-08). Nenhuma configuração de gate, nenhum arquivo do `kit-gates/` e nenhuma regra foi alterada; não há supressões nem exclusões. `npm run gates` termina **APROVADO, código 0**, com 10/10 regras, e o kit oficial barra 19/19 violações com a linha de base verde.

| Indicador | Antes | Depois |
|---|---|---|
| `npm run gates` | REPROVADO, código 1, 55 linhas | APROVADO, código 0, 0 linhas |
| Regras aprovadas | 2/10 | 10/10 |
| Kit oficial | 19/19 barradas, linha de base vermelha (não vale) | 19/19 barradas, linha de base verde (vale) |
| Unitários da API | 33 | 52 (19 novos) |
| Caixa-preta | 51/51 | 51/51 |
| Contrato antigo × novo (69 requisições, inclusive erros e casos de borda) | — | idêntico |
| Front no navegador (7 verificações) | — | 7/7 |

## O que mudou na arquitetura

Raiz de composição (`api/src/composition.ts`) e rotas como fábricas (G4); serviços novos de saúde, estatística e sugestão; erros de domínio traduzidos em `http/` (G6); configuração em `config/` dos dois lados (G5); sugestão de resposta via `integrations/` com o prompt que a rota usava (G7, DP-10); tipos próprios no front (G8); `formatTicketRef` no domínio (G9); código e dependências mortos removidos (G10); tipos reais no lugar de `any` (G2). Ver [06](06-architecture-after-remediation.md) e [ADR-015](../architecture/adr/ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md).

## Decisões para o Igor

DEC-P9-01..06 ([04 §3](04-remediation-decisions.md)) e Q-P9-01/02 ([requirements/06](../requirements/06-open-questions.md#14-atualizações-do-passo-9-correção-das-violações)). Nenhuma bloqueia.

## Limitações

- Validado só em Linux (container); Windows/WSL do Igor continua pendente (Q-27, Q-41).
- Modo `openai` não exercitado (sem chave; R-70).
- Quatro testes do próprio harness foram ajustados por dependerem de caminhos do código antigo (OC-P9-02, DEC-P9-06).
- Entregue sem commit: a conformidade na `main` depende do commit do Igor.

## Próximo passo

Passo 10 (gaps e regras próprias): usar as oportunidades de [11 §3](11-residual-risks-and-gaps.md) e as ocorrências OC-P9-01..06 como insumo, a partir da baseline de [10](10-compliance-baseline.md).
