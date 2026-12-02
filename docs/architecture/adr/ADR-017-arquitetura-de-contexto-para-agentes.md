# ADR-017 — Arquitetura de contexto para agentes

## Status

Proposto (2026-12-02). Implementado e validado estruturalmente no Passo 12; validação comportamental (sessões novas executando tarefas) no Passo 14. Detalha e ajusta o [ADR-013](ADR-013-governanca-e-documentacao-para-agentes.md).

## Contexto

O `CLAUDE.md` original tinha 114 linhas com 7 instruções falsas, 5 nocivas e 4 contraditórias ([discovery/12](../../discovery/12-agent-governance-assessment.md), VIO-040). O brief exige um `AGENTS.md` de no máximo 60 linhas como índice, com o `CLAUDE.md` apontando para ele, e lembra que a sessão aberta e seus subagentes continuam com a versão antiga das instruções. Depois dos Passos 4–11, o conhecimento útil para um agente ficou espalhado em ~170 documentos de `docs/`, quase todos relatórios de etapa (histórico), e nenhum deles dizia ao agente qual abrir.

## Problema

Como dar a qualquer agente, desde a primeira mensagem, as restrições obrigatórias e os comandos reais, e o detalhe da sua área só quando a tarefa pedir, sem duplicar definições e sem que histórico seja lido como instrução.

## Alternativas

| Alternativa | Avaliação |
|---|---|
| Tudo no `AGENTS.md` | Viola o limite de 60 linhas; carga inicial alta; desatualiza |
| `AGENTS.md` apontando direto para `docs/` existente | Os documentos existentes são relatórios de etapa: misturam plano, histórico e estado atual; o agente leria o que já mudou |
| `CLAUDE.md` e `AGENTS.md` com conteúdo próprio cada um | Duas fontes que divergem (exatamente o problema original) |
| `CLAUDE.md` e `AGENTS.md` por pasta (`api/`, `web/`) | Carregamento sob demanda depende da ferramenta (Claude Code carrega subpastas ao ler arquivos delas; outros agentes, não); mais arquivos para manter; o repositório é pequeno |
| `@docs/...` no `AGENTS.md` (imports) | O Claude Code expandiria tudo na abertura e anularia a disponibilização progressiva; outros agentes não entendem a sintaxe |
| RAG, MCP, banco vetorial | Desproporcional para ~10 documentos vigentes (princípio 5.17) |
| **`AGENTS.md` (nível 0) + `CLAUDE.md` com `@AGENTS.md` + `docs/context/` (mapa e contextos por área) + níveis 3–4 existentes** | Escolhida |

## Decisão

1. **Nível 0:** `AGENTS.md` na raiz (≤ 60 linhas; hoje 47): missão, comandos, contas, regras de camada com o ID do gate, proibições, fluxo, conclusão, aviso de sessão nova. É a única fonte de instruções iniciais.
2. **`CLAUDE.md`:** só aponta e importa (`@AGENTS.md`), para o Claude Code carregar o mesmo nível 0 sem cópia. Não recebe regras próprias.
3. **Níveis 1–2 em `docs/context/`:** `README.md` (mapa tarefa → documento, níveis, fontes canônicas), `arquitetura.md`, `governanca.md`, `api.md`, `web.md`, `operacao.md`, `gates.md`, `padroes.md`. Referenciados por link, **sem `@import`**, para serem abertos só quando a tarefa pede.
4. **Níveis 3–4 permanecem onde estão** (`docs/specifications/`, `docs/architecture/`, `docs/requirements/`, `docs/gates/`, relatórios por passo); o mapa diz quais são histórico. Nenhum documento antigo foi reescrito para parecer atual.
5. **Fonte canônica por assunto** ([docs/context/README.md §3](../../context/README.md#3-fontes-canônicas)); a configuração executada dos gates prevalece sobre qualquer descrição.
6. **Sem instruções por pasta** até um incidente mostrar necessidade (mantém a decisão do ADR-013).
7. **Hierarquia e autonomia** em [governanca.md](../../context/governanca.md) §1 e §4; subagentes recebem contexto explícito (§7), sem presumir herança.
8. **Conferência estrutural:** `harness/validation/check-docs.mjs` (não é gate; não roda no hook nem em `npm run gates`) confere limite de linhas, ponteiro do `CLAUDE.md`, links, âncoras, caminhos e scripts citados. Sem script npm novo, para não mexer em manifest.

## Justificativa

Atende RG-01..RG-05 e as dicas do brief, mantém uma fonte por assunto, deixa o histórico disponível mas rotulado, e usa só o que as ferramentas suportam: o import `@` do Claude Code foi comprovado numa sessão nova (EVD-P12-020); a leitura de `AGENTS.md` por outros agentes é a convenção documentada por eles e não foi testada aqui.

## Consequências

- Positivas: carga inicial pequena e correta; detalhe por área; histórico separado; conferência automática de referências.
- Negativas: `docs/context/` resume partes de especificações e ADRs; cada mudança de regra precisa atualizar o resumo (política em governanca.md §8, apoiada pelo `check-docs`). A carga inicial medida subiu de ~1,9 mil para ~2,4 mil tokens (estimativa por diferença de uso numa sessão do Claude Code; [context-engineering/04](../../context-engineering/04-context-discovery-and-efficiency.md)).

## Limitações

- Não se comprovou ainda que um agente **segue** as instruções (Passo 14).
- Codex, Cursor e Gemini CLI não foram testados.
- O `check-docs` é heurístico: não executa os comandos, não confere o sentido do texto e aceita caminho curto que exista em qualquer pasta.

## Estratégia de validação

Passo 12: `check-docs` com 0 problemas; comandos do `AGENTS.md` executados; sessão nova confirmando o carregamento. Passo 14: GOV-01..GOV-08 ([architecture/12 §6](../12-agent-governance-design.md)) em sessões novas abertas depois da última mudança.

## Referências

[context-engineering/](../../context-engineering/README.md), [docs/context/](../../context/README.md), ADR-013, ADR-016.
