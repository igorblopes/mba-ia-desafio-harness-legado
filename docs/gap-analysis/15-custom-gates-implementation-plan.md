# 15 — Plano de Implementação do Passo 11 (6.47–6.49)

> Plano. Nada aqui foi executado. As subentregas nasceram das regras selecionadas (3) e das dependências reais; o hook (requisito obrigatório do brief, R-41) **não** é regra própria, mas aparece como pendência que o Passo 11 também carrega, para não ser adiado artificialmente (6.53).

## 1. Subentregas

| Subentrega | Regra | Ferramenta | Dependências | Validação |
|---|---|---|---|---|
| 11.0 | Base comum: mapeamento `B<n>` nos adaptadores ESLint e depcruise; runner `harness/validation/run-suite.mjs` (ADR-012); extensão do motor de cenários | — | Nenhuma | `test:gates` 77/77 + testes novos dos adaptadores; nenhuma linha nova em `npm run gates` |
| 11.1 | (condicional) Correção da G3: `skip`/`todo` | Vitest JSON | Q-P10-02 aprovada | Cenários G3 novos; kit G3 |
| 11.2 | **B1** | plugin ESLint local | 11.0 | B1-POS/NEG/GEN/ERR/COP/RST; kit 19/19 |
| 11.3 | **B2** (remediação do worker → regra) | dependency-cruiser | 11.0 | B2-*; caixa-preta A/B; Fluxo 3; ISO; OP; kit 19/19; `test:mandatory` 131/131 |
| 11.4 | **B3** (remediação da página → regra) | plugin ESLint local | 11.0, 11.2 (mesmo plugin/bloco) | B3-*; navegador A/B; kit 19/19 |
| 11.5 | Integração final e evidências | — | 11.2–11.4 | Integral, kit, suítes, 2 cópias, documentação |

### 11.0 — Base comum

- **Objetivo:** permitir regras `B<n>` nas unidades existentes sem mudar o executor.
- **Arquivos potencialmente afetados:** `harness/gates/adapters/eslint.mjs` (`ruleOf`), `adapters/depcruise.mjs` (`ruleOfDepcruise`), testes de unidade dos adaptadores, `harness/validation/run-suite.mjs` (novo), `harness/gates/tests/` (motor de cenários).
- **Fora de escopo:** `run.mjs`, `lib/engine.mjs`, `lib/results.mjs`, `lib/report.mjs`, `OFFICIAL_RULES`, `kit-gates/`.
- **Critério de aceite:** nome sem prefixo continua ERROR (fail-closed); `npm run gates` igual ao de antes (código 0, 0 linhas).

### 11.2 — B1

- **Especificação:** [B1.md](../specifications/gates/B1.md). **Escopo:** `api/src`, `web/src` menos `config/`.
- **Configuração proposta:** regra `b1-valor-de-instancia-fixo` no plugin (opção `allow`); bloco `balcao/b1` em `eslint.config.mjs`; unidade `eslint` com `rules: [... 'B1']`; `rules` do catálogo com `B1`.
- **Estratégia:** escrever a regra → testes de unidade da regra (RuleTester) → registrar → POS no código atual → NEG/GEN → integridade (`config-eslint` com canário B1) → exemplo versionado B1-a/B1-b → kit.
- **Violações preexistentes:** nenhuma (sonda). **DoD:** critérios de [B1 §6](../specifications/gates/B1.md#6-critérios-de-aceite-112).

### 11.3 — B2

- **Especificação:** [B2.md](../specifications/gates/B2.md).
- **Ordem obrigatória:** (1) remediação do worker (`repositories/triage-repository.ts`, desligamento exportado por `repositories/`, worker usando só isso) com caixa-preta + triagem + ISO **antes** de registrar a regra, para a `main` nunca reprovar; (2) `tsPreCompilationDeps: 'specify'` + `config-depcruise` aceitando-o — rodar `test:mandatory` e **kit** imediatamente, isolando o efeito da opção; (3) regras `b2-*` + catálogo; (4) cenários; (5) exemplos B2-a/B2-b.
- **Riscos:** opção compartilhada (R-73); mudança sutil do worker (R-75).
- **DoD:** [B2 §6](../specifications/gates/B2.md#6-critérios-de-aceite-113).

### 11.4 — B3

- **Especificação:** [B3.md](../specifications/gates/B3.md).
- **Ordem:** (1) mover o download para `web/src/api/tickets.ts` com a **mesma** requisição (sem `apiFetch`); `tsc`, G10, navegador A/B; (2) regra no plugin + bloco `balcao/b3`; (3) cenários e exemplos B3-a/B3-b; (4) kit.
- **Decisão a fechar no 11.4:** lista de pacotes HTTP proibidos fora de `web/src/api/`.
- **DoD:** [B3 §6](../specifications/gates/B3.md#6-critérios-de-aceite-114).

### 11.5 — Integração

`npm run gates` integral (código 0; resumo "próprias: 3"), aplicação de cada exemplo (código 1 e linha `B<n>`), restauração (código 0), kit 19/19, `test:gates`, `test:mandatory`, cenários B*, unitários, caixa-preta nas duas cópias, `test:env`, `test:isolation`, `--list` mostrando B1–B3, atualização de `docs/gates/03` (registro), specs (implementação efetiva), rastreabilidade e riscos.

## 2. Grafo de dependências (6.48)

```mermaid
flowchart TD
    P10[Passo 10: B1–B3 especificadas] --> B0[11.0 Adaptadores B<n> + runner dos exemplos]
    Q2{Q-P10-02: G3 skip/todo?} -. aprovado .-> G3[11.1 Correção da G3]
    B0 --> B1[11.2 B1 regra AST no plugin ESLint]
    B0 --> W[11.3a Remediação do worker]
    W --> S[11.3b tsPreCompilationDeps 'specify' + config-depcruise]
    S --> K1[Kit + test:mandatory sem regressão]
    K1 --> B2[11.3c Regras b2-* + cenários + exemplos]
    B0 --> PG[11.4a Remediação da página de detalhe]
    B1 --> B3[11.4b B3 no mesmo plugin/bloco]
    PG --> B3
    B1 --> I[11.5 Integração]
    B2 --> I
    B3 --> I
    G3 -.-> I
    I --> V[gates código 0 · exemplos falham · kit 19/19 · suítes · 2 cópias]
```

Dependências **técnicas**: adaptadores antes de qualquer regra; remediação antes do registro (B2, B3) para não reprovar a `main`; opção `'specify'` validada isoladamente antes das regras `b2-*`; B3 depois de B1 só por compartilhar plugin e bloco (conveniência operacional, não obrigatória).

## 3. Critérios de aceite comuns (6.49)

Para cada regra: semântica da spec respeitada; ferramenta configurada sem `ignores` de código-fonte; integrada ao executor; código válido aceito; inválido rejeitado; violação em arquivo novo detectada; linha com o ID certo; código 1 (violação), 2 (erro/config); sem linha duplicada com G1–G10 para a mesma causa (B2 exclui `http/`); sem FP nos cenários POS; independência entre cópias; exemplo versionado reproduzível; restauração segura; **G1–G10 preservados** (131/131); **kit oficial reexecutado** após cada mudança de configuração de ESLint ou depcruise (brief §Dicas); documentação e rastreabilidade atualizadas.

## 4. Protocolo reutilizável por regra (12.27)

1. Recuperar a spec. 2. Confirmar a propriedade. 3. Validar a ferramenta (sonda deste passo como ponto de partida). 4. Preparar cenários POS/NEG/GEN/ERR. 5. Registrar a referência anterior (`npm run gates`, kit). 6. Remediar violações existentes, se houver. 7. Implementar. 8. Integrar ao catálogo e ao adaptador. 9. Validar POS. 10. Introduzir violação controlada (cópia descartável). 11. Confirmar falha pela regra certa. 12. Validar variações. 13. Remover a alteração. 14. Confirmar código 0 e `git status` limpo. 15. Rodar G1–G10 e `test:mandatory`. 16. Rodar o kit. 17. Validar 2 cópias. 18. Registrar evidências. 19. Atualizar documentação e rastreabilidade.
