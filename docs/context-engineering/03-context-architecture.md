# 03 — Arquitetura de contexto (6.8–6.13, 6.22–6.23)

> Desenho e justificativas. O que o agente usa no dia a dia está em [docs/context/](../context/README.md); aqui fica o porquê. Decisão: [ADR-017](../architecture/adr/ADR-017-arquitetura-de-contexto-para-agentes.md). Consolida os documentos 03 (arquitetura), 04 (fontes canônicas), 05 (hierarquia) e 06 (desenho das instruções) sugeridos pelo roteiro.

## 1. Estrutura implementada

```mermaid
flowchart TD
    T[Tarefa do agente] --> C0
    subgraph N0["Nível 0 — carregado na abertura da sessão"]
        CL["CLAUDE.md<br/>(@AGENTS.md)"] --> C0["AGENTS.md<br/>47 linhas: missão, comandos, contas,<br/>regras de camada, proibições, fluxo, DoD"]
    end
    C0 --> MAP["docs/context/README.md<br/>mapa tarefa → documento, níveis, fontes canônicas"]
    subgraph N1["Nível 1 — arquitetural e de processo"]
        MAP --> ARQ[arquitetura.md]
        MAP --> GOV[governanca.md]
    end
    subgraph N2["Nível 2 — especializado"]
        MAP --> API[api.md]
        MAP --> WEB[web.md]
        MAP --> OPS[operacao.md]
        MAP --> GAT[gates.md]
        MAP --> PAD[padroes.md]
    end
    subgraph N3["Nível 3 — canônico detalhado"]
        SPEC["specifications/gates/G1..G10, B1..B3"]
        ADR["architecture/adr/"]
        REQ["requirements/"]
        CONTR["gates/02, gates/04, isolation/03, architecture/06"]
        CFG[("configuração executada:<br/>eslint.config.mjs, .dependency-cruiser.cjs,<br/>knip.json, registry.mjs")]
    end
    subgraph N4["Nível 4 — histórico (não é instrução)"]
        HIST["discovery/, baseline/, remediation/,<br/>gap-analysis/, planning/, context-engineering/,<br/>gates/mandatory, gates/custom, infrastructure/, isolation/ (evidências)"]
    end
    GAT --> SPEC
    GAT --> CFG
    ARQ --> ADR
    API --> ADR
    OPS --> CONTR
    GOV --> ADR
    PAD -. "origem dos antipadrões" .-> HIST
    C0 --> IMPL[Implementação]
    API --> IMPL
    WEB --> IMPL
    IMPL --> V["npm run gates · testes · kit"]
    V -->|"falha: ID da regra"| GAT
    CHK["harness/validation/check-docs.mjs"] -. "confere caminhos, links, scripts" .-> C0
    CHK -.-> MAP
```

Diferenças em relação ao diagrama de referência do roteiro: não há nível separado de "exemplos de implementação" (os exemplos são arquivos reais citados em `padroes.md`); o nível 3 inclui a configuração executada, que prevalece sobre qualquer texto; e a validação aponta de volta para `gates.md` pelo ID da regra.

## 2. Responsabilidade de cada nível

| Nível | Responsabilidade | Regra de conteúdo | Tamanho |
|---|---|---|---|
| 0 | Orientar qualquer tarefa e dizer onde está o resto | Só o que vale para toda tarefa; nada que mude por área; todo comando e caminho verificável | ≤ 60 linhas (brief); hoje 47 |
| 1 | Navegação, arquitetura vigente, processo | Resumo com ponteiro para a fonte canônica | 1 página cada |
| 2 | Detalhe por área | Receitas e restrições da área; exemplos são arquivos reais | 1 página cada |
| 3 | Contratos e decisões | Canônico; os níveis 0–2 não copiam definições extensas daqui | — |
| 4 | Histórico | Não reescrito; rotulado pelo mapa | — |

Diretórios novos: só `docs/context/` (níveis 1–2) e `docs/context-engineering/` (registro deste passo, nível 4). A estrutura sugerida pelo roteiro (`docs/patterns/`, `docs/governance/`, contextos separados para workers e persistência) foi consolidada: padrões e antipadrões num arquivo; governança num arquivo; worker e persistência dentro de `api.md`, porque são poucos arquivos e as mesmas regras (B2) se aplicam.

## 3. Fontes canônicas (6.9)

A tabela vigente está em [docs/context/README.md §3](../context/README.md#3-fontes-canônicas) e não é repetida aqui. Critérios usados:

- **Executado vence escrito**: o que um gate barra é o que a configuração faz; a especificação explica; o resumo aponta.
- **Brief vence requisito derivado**: `ENUNCIADO.md` é a fonte de verdade; `requirements/02` o formaliza.
- **Arquitetura vigente ≠ plano**: a matriz de fronteiras vigente passou a ser `docs/context/arquitetura.md`, conferida com o código; `architecture/04` e `15` ficaram como plano do Passo 3, com nota no topo.
- **Como a duplicação foi evitada**: o `AGENTS.md` tem uma linha por regra e manda para o detalhe; `gates.md` tem uma linha por regra e manda para a especificação; nenhum documento novo copia escopo, exemplos ou cenários das especificações; o README continua com a tabela de gates porque o brief a exige no README.

## 4. Hierarquia e conflitos (6.10)

A ordem de precedência e as autorizações que nenhuma instrução local concede estão em [governanca.md §1](../context/governanca.md#1-hierarquia-das-instruções). Pontos de desenho:

- A hierarquia é do **projeto**; as regras de segurança e precedência da própria ferramenta de agente continuam acima.
- O pedido do humano define a tarefa, mas não revoga regra obrigatória: o agente diz qual regra conflita e para antes de mudar código (também no `AGENTS.md`, passo 5).
- Conteúdo de chamados, logs, saídas de ferramenta e arquivos achados é dado, não instrução (operacao.md §7).
- Não há instruções locais por pasta; logo, não há conflito global × local a resolver hoje. Se forem criadas, valem as mesmas regras: local só restringe ou detalha, nunca libera.

## 5. Carregamento progressivo (6.11)

| Contexto | Carregamento | Condição | Mecanismo |
|---|---|---|---|
| `CLAUDE.md` + `AGENTS.md` | Inicial | Toda sessão | Claude Code lê `CLAUDE.md` e expande `@AGENTS.md` (comprovado, EVD-P12-020); outros agentes leem `AGENTS.md` (convenção deles; não testado) |
| Mapa (`docs/context/README.md`) | Sob demanda | Tarefa que pede mais que o nível 0 | Link no `AGENTS.md` |
| `arquitetura.md` | Sob demanda | Mudança estrutural ou dúvida de camada | Mapa |
| `api.md` / `web.md` | Sob demanda | Mudança na área | Mapa |
| `operacao.md` | Sob demanda | Ambiente, cópias, dependências, Git, kit | Mapa |
| `gates.md` | Sob demanda | Código coberto por regra; falha de gate; ferramenta de gate | Mapa; linha `<ID> <arquivo>` |
| `padroes.md` | Sob demanda | Implementação | Link no `AGENTS.md` |
| `governanca.md` | Sob demanda | Decidir autonomia, concluir, delegar, mudar instruções | Link no `AGENTS.md` |
| Especificação da regra | Sob demanda | Falha difícil, falso positivo, mudança de regra | `docs/specifications/gates/<ID>.md` (placeholder explicado no `AGENTS.md`); o executor imprime o caminho na listagem |
| ADRs | Sob demanda | Mudar decisão | Mapa |
| Histórico | Sob demanda | Investigar causa | Mapa, rotulado |

Nenhum `@import` fora do `CLAUDE.md`: um `@docs/...` no `AGENTS.md` faria o Claude Code carregar tudo na abertura e anularia este desenho.

## 6. Compatibilidade entre agentes (6.23)

| Ferramenta | Arquivo reconhecido | Quando | Escopo | Instruções locais | Referências | Situação neste projeto |
|---|---|---|---|---|---|---|
| Claude Code (usado no projeto; 2.1.334 no teste) | `CLAUDE.md` (raiz e pastas acima; em subpastas, quando lê arquivos delas); não lê `AGENTS.md` sozinho | Abertura da sessão; subpastas sob demanda | Repositório | Suportadas, não usadas | `@caminho` importa (até alguns níveis); link Markdown não é seguido sozinho | `CLAUDE.md` com `@AGENTS.md`; carregamento **comprovado** numa sessão nova (EVD-P12-020) |
| Codex, Cursor, Gemini CLI (permitidos pelo brief, não usados) | `AGENTS.md` (Codex; Cursor e Gemini CLI conforme configuração deles) | Abertura | Raiz até a pasta de trabalho | Conforme a ferramenta | Link Markdown não é seguido sozinho | `AGENTS.md` é texto comum, sem sintaxe específica; **não testado** |

Fonte comum: `AGENTS.md`. Nenhum arquivo específico de ferramenta tem conteúdo próprio. Não foram criados `GEMINI.md`, `.cursor/rules` ou equivalentes: nenhuma dessas ferramentas foi usada no projeto (5.15, 6.23).

## 7. Desenho do arquivo principal (6.13, 6.14)

O roteiro sugere 12 seções. Com o limite de 60 linhas do brief, o `AGENTS.md` ficou com 5 blocos, e o resto foi para o nível 1–2:

| Seção sugerida | Onde ficou |
|---|---|
| 1 Objetivo do projeto, 2 Arquitetura resumida | Parágrafo de abertura do `AGENTS.md` (partes e contrato); detalhe em arquitetura.md |
| 3 Mapa do repositório | Caminhos citados nas regras de camada; mapa completo em arquitetura.md §2 |
| 4 Restrições obrigatórias | "Regras de camada" + "Proibido" |
| 5 Regras de desenvolvimento | "Como trabalhar" 2; governanca.md §3 |
| 6 Comandos oficiais | Tabela "Comandos" |
| 7 Quality gates | Regras com ID; gates.md |
| 8 Fluxo de execução | "Como trabalhar" 1–5; governanca.md §2 |
| 9 Tratamento de falhas | "Como trabalhar" 3; gates.md §2–§3; operacao.md §8 |
| 10 Isolamento e segurança | "Proibido" (processos, containers, outra cópia, segredos); operacao.md §1, §3, §7 |
| 11 Definition of Done | "Como trabalhar" 4; governanca.md §6 |
| 12 Mapa de documentação | Primeira linha e "Como trabalhar" 1 |

Escolhas de redação: cada regra cita o caminho real e o ID do gate (o agente liga a falha à instrução pelo ID); proibições trazem a alternativa na mesma linha quando cabe; sem "boas práticas" genéricas; os dois placeholders (`<API>`, `<ID>`) são explicados na mesma linha, como o brief permite.

## 8. Instruções por componente (6.22)

Avaliadas e **não criadas** como arquivos locais (`api/AGENTS.md`, `web/CLAUDE.md`): o repositório tem duas aplicações pequenas; o Claude Code carregaria um `CLAUDE.md` de subpasta só quando lesse arquivos dela, e outros agentes não têm o mesmo comportamento; um segundo lugar de regras foi a origem do problema original. O conhecimento por componente está em `docs/context/api.md` e `web.md`, alcançáveis pelo mapa. Reavaliar se o Passo 14 mostrar que agentes não abrem o contexto da área.

## 9. Manutenção

Política vigente em [governanca.md §8](../context/governanca.md#8-manutenção-destas-instruções), apoiada por `node harness/validation/check-docs.mjs`. Responsabilidade por atividade: quem muda código, regra, comando ou decisão atualiza a fonte canônica e o resumo no mesmo commit; quem muda instruções abre uma sessão nova antes de confiar nelas.
