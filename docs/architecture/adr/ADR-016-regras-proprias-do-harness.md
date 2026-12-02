# ADR-016 — Regras próprias do harness (B1, B2, B3)

## Status

Proposto (2026-12-02, Passo 10). Seleção e especificação; **nenhuma regra implementada**. Aceite depende da validação do Passo 11 e da aprovação do Igor (Q-P10-01..03).

## Contexto

O brief exige "pelo menos duas regras suas: algo que descobriu no Balcão e que vale proteger", com motivação documentada e exemplo de violação versionado que faz os gates falharem (DP-05, RF-13, RG-09, RG-10). Não há máximo. Depois do Passo 9, G1–G10 passam e o kit barra 19/19, mas a análise de gaps ([gap-analysis](../../gap-analysis/17-gap-analysis-summary.md)) mostrou propriedades relevantes sem proteção: valores de instância fixos (causa das travas de isolamento), acesso ao banco fora dos repositórios (o worker) e rede do front fora da camada de acesso.

## Requisitos relacionados

RF-13, RG-09, RG-10, RE-05, CA-GAT-05, CA-V6.1/6.2, RT-05, RT-06 (nenhuma exclusão), RO-01..RO-05 (isolamento), ADR-006, ADR-012, ADR-015.

## Forças

Risco real × quantidade; não duplicar G1–G10; reaproveitar ferramentas instaladas; diagnóstico acionável para agentes; integração sem reformular o executor; nenhuma exclusão de `api/src`/`web/src` além da que a regra define; `main` nunca reprova.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| Duas regras (mínimo) — B1 e B2 | Atende o brief; deixa sem proteção a violação presente no front (VIO-047) |
| **Três regras — B1, B2, B3** | Cobre as três propriedades com evidência; B3 tem custo baixo e compartilha execução com B1 |
| Cinco regras (+ worker sem HTTP, domínio puro) | Sem evidência para as duas extras; custo sem benefício proporcional |
| `skip`/`todo` como regra própria (recomendação do Passo 8) | É a propriedade da G3; tratar como correção do gate obrigatório (5.12 do roteiro) |
| Semgrep / scripts de regex | Ferramenta nova ou análise textual frágil; ESLint e depcruise já cobrem |
| Regras core do ESLint (`no-restricted-syntax`, `no-restricted-globals`) | O adaptador classifica regra core como G2; `no-restricted-globals` não vê `window.fetch` (sonda) |

## Decisão

1. Selecionar **B1** (sem valor de instância fixo fora de `config/`), **B2** (banco só pelos repositórios, ligados nas raízes de composição) e **B3** (rede e sessão do front só em `web/src/api/`).
2. IDs `B<n>` (convenção do executor desde o Passo 7); specs em `docs/specifications/gates/B<n>.md`; exemplos em `harness/violacoes/B<n>-*/` no formato do kit (ADR-012).
3. Ferramentas: B1 e B3 como regras do **plugin ESLint local** (`balcao/b1-…`, `balcao/b3-…`) na unidade `eslint`; B2 como regras **dependency-cruiser** `b2-*` na unidade `depcruise`, com `tsPreCompilationDeps: 'specify'` para separar dependência de tipo de dependência de runtime.
4. Adaptadores mapeiam `balcao/b<n>-*` e `b<n>-*` para `B<n>`; nada muda em `run.mjs`/`lib/`.
5. Toda regra própria registrada é obrigatória no veredito; desligar/enfraquecer = ERROR pelas unidades `config-*` estendidas.
6. Exceções: só as que definem cada regra (`config/` na B1; raízes de composição e `http/` — coberto pela G4 — na B2; `web/src/api/` e `web/src/config/` na B3).
7. Violações existentes (worker na B2, página de detalhe na B3) são **corrigidas antes** de registrar a regra, sem mudar comportamento.
8. `skip`/`todo` na G3 é proposta como **correção da G3** (Q-P10-02).

## Justificativa

As três regras protegem propriedades com evidência no repositório, independentes de G1–G10 (B1 × G5: ler × dispensar o ambiente; B2 × G4: escopo disjunto; B3: fronteira interna do front), com viabilidade demonstrada por sondas descartáveis e sem dependências novas.

## Consequências positivas

- Código novo com endereço fixo, acesso direto ao banco ou chamada de rede fora da camada falha no gate, com diagnóstico que aponta o lugar certo.
- O contraexemplo do worker e o da página deixam de ensinar o padrão errado.

## Consequências negativas

- Mudança de opção compartilhada do depcruise (exige kit e `test:mandatory`).
- Duas remediações pequenas no Passo 11.
- Resumo por regra fica mais sujeito ao efeito de unidade compartilhada (OC-P9-03).

## Decisões tomadas sem determinação direta do brief

Quantidade (3), IDs `B<n>`, ferramentas, exceções, raízes de composição (`composition.ts` + `jobs/*.ts`), `'specify'`, exclusão de `http/` na B2, correção da G3 em vez de regra própria.

## Riscos

R-72..R-79 ([gap-analysis/16](../../gap-analysis/16-residual-gaps-and-risks.md)).

## Estratégia de validação

Passo 11: cenários POS/NEG/GEN/ERR/COP/RST das specs, exemplos versionados pelo runner do ADR-012, kit oficial 19/19 após cada mudança de configuração, `test:mandatory` 131/131, caixa-preta nas duas cópias.

## Referências

[gap-analysis/12](../../gap-analysis/12-selected-custom-gates.md), [B1](../../specifications/gates/B1.md), [B2](../../specifications/gates/B2.md), [B3](../../specifications/gates/B3.md), [ADR-012](ADR-012-validacao-dos-gates.md), [ADR-015](ADR-015-camadas-da-api-composicao-e-erros-de-dominio.md).

## Atualização do Passo 11 (2026-12-02) — implementação

Status: **Implementada** como proposta; aprovação formal ainda pendente (Q-P10-01, Q-P10-03). As três regras foram implementadas com as ferramentas e escopos decididos, sem exceções novas, e são **obrigatórias** no executor (`REQUIRED_OWN_RULES`). Resultados: 59/59 cenários, 4/4 em duas cópias, kit 19/19, seis exemplos barrados pelo juiz do kit. Violações corrigidas: worker (B2) e página de detalhe (B3). Detalhe: [gates/custom](../../gates/custom/01-custom-gates-overview.md).

Decisões novas, tomadas sem determinação direta do brief:

| ID | Decisão | Motivo |
|---|---|---|
| DEC-P11-01 | Numa unidade compartilhada que reprova, regra sem achados próprios aparece `PASS` (ERROR/BLOCKED/NOT RUN continuam propagando) | Com três regras por unidade o resumo ficaria enganoso (OC-P9-03, R-77); antecipa item do P15 |
| DEC-P11-02 | Lista fechada de 13 pacotes clientes HTTP na B3 | Fechar a lista prevista na spec; pacotes novos exigem mudança de lockfile, visível |
| DEC-P11-03 | Hook inclui B1–B3 | São exigidas e rodam nas mesmas execuções de G2/G4 |
| DEC-P11-04 | Canários de integridade com casos "não deve acusar" (`import type`, `composition.ts`, sonda em `web/src/api/`) | Barrar também o enfraquecimento ao contrário: exceção removida que tornaria a regra inutilizável |
| DEC-P11-05 | Exemplos de violação como `.modelo` em `harness/violacoes/`, julgados pelo kit copiado | Kit imutável; fixtures fora do código de produção |

Não implementado: correção da G3 para `skip`/`todo` (Q-P10-02 sem aprovação; subentrega 11.1 condicional).
