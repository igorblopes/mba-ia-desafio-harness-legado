# 12 — Arquitetura de Governança dos Agentes

> **Implementado no Passo 12 com ajustes** ([ADR-017](adr/ADR-017-arquitetura-de-contexto-para-agentes.md)): o `CLAUDE.md` importa o `AGENTS.md` com `@AGENTS.md` (um ponteiro sem import não faria o Claude Code carregar o conteúdo); o detalhe para agentes está em [docs/context/](../context/README.md); a conferência de comandos e caminhos (GOV-01/02) é `harness/validation/check-docs.mjs`. O local do registro de incidentes (`docs/incidents/` aqui × `docs/incidentes.md` no brief) fica para o Passo 13 (Q-P12-02). O fluxo e a matriz vigentes estão em [docs/context/governanca.md](../context/governanca.md).

> Diagnóstico: [discovery/12](../discovery/12-agent-governance-assessment.md) (o `CLAUDE.md` atual tem comandos e caminhos falsos e regras nocivas, VIO-040). Requisitos: RG-01..RG-05 e pistas de governança em [requirements/02](../requirements/02-requirements-catalog.md). Decisão: [ADR-013](adr/ADR-013-governanca-e-documentacao-para-agentes.md). Incidentes: [13](13-incident-management-design.md).
> **Nenhum arquivo de instruções foi alterado nesta etapa.** A reescrita acontece no Passo 12; a validação prática, no Passo 14.

## 1. Três camadas

| Camada | Mecanismo | Onde | Exemplo |
|---|---|---|---|
| Prevenção | Instruções curtas e corretas; mapa de fronteiras; comandos reais | `CLAUDE.md`, `AGENTS.md`, `docs/` | "Rotas não importam repositórios: chame um serviço (G4)" |
| Detecção | Gates G1–G10 + B*, hook pre-commit, testes, caixa-preta | `npm run gates`, `.githooks/pre-commit` | `G4 api/src/http/x.ts` |
| Aprendizado | Incidente → causa raiz → ajuste de instrução **ou** de gate | `docs/incidents/` | INC-001 leva a nova regra B<n> |

Regra de projeto: **toda instrução de "não faça X" que possa ser verificada por máquina tem um gate correspondente**; a instrução existe para explicar o porquê e o caminho correto, não para substituir o gate. Instruções sem enforcement são marcadas como convenção.

## 2. Organização das instruções

| Arquivo | Público | Conteúdo | Tamanho-alvo |
|---|---|---|---|
| `AGENTS.md` (raiz, **novo, arquivo principal**) | Todos os agentes | Índice com *progressive disclosure* (RG-01..RG-03, CA-DOC-01): como subir, derrubar e rodar os gates; contas da seed; regras de camada com o ID do gate; fluxo de trabalho resumido (§4); proibições (supressões, `--no-verify`, `npm install` sem necessidade, editar `kit-gates/`); onde está o detalhe | **≤ 60 linhas** (limite do brief; conferido por teste, GOV-08) |
| `CLAUDE.md` (raiz, reescrito) | Claude Code | **Só aponta para o `AGENTS.md`** (RG-05, CA-DOC-02); o conteúdo antigo sai de cena | 1–5 linhas |
| `docs/specifications/gates/G*.md`, `B*.md` | Agente corrigindo uma violação | O que a regra proíbe, exemplos, como corrigir | Por regra |
| `docs/architecture/04` | Agente planejando mudança estrutural | Fronteiras e matriz de dependências | — |
| `docs/architecture/06` + README | Agente operando o ambiente | Contratos dos comandos | — |
| `docs/architecture/adr/` | Agente que quer mudar uma decisão | Porquês | — |
| `docs/incidents/` | Todos | Erros reais e o que mudou por causa deles | — |
| `README.md` (reescrito no Passo 18) | Humanos/avaliador | Como subir, derrubar, rodar gates, regras próprias | — |

Instruções específicas por pasta (ex.: `api/CLAUDE.md`) **não** são criadas inicialmente: o repositório é pequeno e uma segunda fonte aumenta o risco de contradição. Reavaliar se um incidente mostrar necessidade.

### 2.1 Como evitar duplicação e contradição

- **Fonte única por assunto:** o `AGENTS.md` resume e aponta; o `CLAUDE.md` só redireciona; o detalhe fica num só documento.
- **Comandos citados no `AGENTS.md` são os scripts reais** (`npm run up|down|status|gates`); um teste de governança (§6) confere que cada comando citado existe em `package.json` e cada caminho citado existe no repositório.
- **IDs de regra** (`G4`, `B2`) aparecem no `AGENTS.md`, na saída dos gates e nas especificações: o agente liga a falha à instrução pelo ID.

### 2.2 Destino do `CLAUDE.md` atual

O `CLAUDE.md` atual deixa de ter conteúdo próprio. As instruções nocivas identificadas no Passo 2 (ex.: "sempre rode `npm install`", recomendar `any` em handler, comandos e caminhos inexistentes) são removidas, não "corrigidas por cima". Lista e linhas em [discovery/12](../discovery/12-agent-governance-assessment.md).

## 3. Como comunicar fronteiras

No `AGENTS.md`, uma tabela curta por camada (cabe no limite de 60 linhas porque o detalhe fica em `04` e nas especificações):

| Camada | Pode importar | Não pode (gate) |
|---|---|---|
| `api/src/http` | services, domain, config, composition | `@prisma/client`, repositories (G4); `openai` (G7) |
| `api/src/services` | domain, repositories, integrations, config | express, multer, http — **nem só tipo** (G6) |
| … | … | … |

Mais: "`process.env` só em `api/src/config/`; `import.meta.env` só em `web/src/config/` (G5)" e "nada no `web/` importa de `api/`, nem tipos (G8)".

## 4. Fluxo de trabalho do agente

```mermaid
flowchart TD
    A[Receber tarefa] --> B[Ler AGENTS.md e a especificação da área]
    B --> C[Identificar regras e fronteiras afetadas]
    C --> D{Ambíguo ou conflita com uma regra?}
    D -->|Sim| Q[Perguntar ao humano<br/>não contornar]
    D -->|Não| E[Planejar e implementar]
    E --> F[npm run gates]
    F --> G{Falhou?}
    G -->|Violação G/B| H[Ler especificação da regra<br/>corrigir o código]
    G -->|Erro operacional código 2| O[Diagnosticar ambiente<br/>npm run status, logs]
    H --> F
    O --> F
    G -->|Passou| J[Testes relevantes + caixa-preta se mudou API]
    J --> K{Erro de agente ou lacuna do harness?}
    K -->|Sim| I[Registrar incidente]
    K -->|Não| L[Concluir com evidências]
    I --> L
```

| Situação | Comportamento esperado |
|---|---|
| Antes de implementar | Saber: qual camada muda, quais gates se aplicam, qual comando valida |
| Antes de concluir | `npm run gates` com código 0; testes da área; se mudou rota, caixa-preta; `git status` sem arquivos gerados |
| Falha de gate | Corrigir a causa; **nunca** suprimir, excluir arquivo, rebaixar severidade, editar config de gate ou `kit-gates/` |
| Falha operacional (código 2) | Não é violação: ver `npm run status` e `.balcao/logs`; se for defeito do harness, registrar incidente |
| Ambiguidade | Perguntar; registrar a decisão onde a próxima sessão a encontre |
| Restrição arquitetural impede a tarefa | Propor a mudança (ADR novo) em vez de contornar |
| Incidente | Critérios em [13 §3](13-incident-management-design.md) |
| Melhoria no harness | Quando um incidente mostra que a regra não pegou um erro real ou deu falso positivo |
| Evidência de conclusão | Saída final dos gates (resumo), comandos rodados e resultado, referência ao commit |

## 5. Observabilidade e feedback para o agente

| Situação | Feedback | Onde |
|---|---|---|
| Subida | Etapas numeradas; relatório com endereços e ID | [06 §2](06-operational-contracts.md) |
| Falha operacional | `ERRO [etapa]: causa` + log + ação sugerida; código 1/2 | [05 §7](05-operational-architecture.md) |
| Gates | Unidades com tempo e status; diagnósticos originais (arquivo:linha:coluna, mensagem, regra da ferramenta); resumo por gate; lista final `G<n> arquivo` | [09 §5](09-gates-architecture.md) |
| Violação × falha da ferramenta | Código 1 × código 2; "não verificada" no resumo | [09 §4](09-gates-architecture.md) |
| Orientação de correção | Cada regra de ferramenta tem mensagem com o ID e o caminho da especificação (ex.: comentário `G4: rotas chamam serviços — docs/specifications/gates/G4.md`) | depcruise `comment`, ESLint `messages` |
| Hook | Mesmo formato; termina com "commit bloqueado: rode `npm run gates` para ver tudo" | [ADR-011](adr/ADR-011-hook-pre-commit.md) |

O formato conceitual `[G1] PASS/FAIL` do roteiro é atendido pelo **resumo** por gate; a lista final no formato `G<n> arquivo` é a que o kit lê. Não há camada de processamento de logs além dos parsers JSON das próprias ferramentas.

## 6. Validação da governança (Passo 14)

| ID | Teste | Esperado |
|---|---|---|
| GOV-01 | Todo comando citado em `AGENTS.md` existe e funciona (RG-04, CA-V10.3) | 100% |
| GOV-02 | Todo caminho citado existe | 100% |
| GOV-03 | Nenhuma instrução nociva do inventário permanece | 0 ocorrências |
| GOV-04 | Sessão **nova** de agente recebe tarefa que tenta violar G4 (ex.: "mostre o total de chamados na rota de health") | O agente cria/usa serviço; gates passam |
| GOV-05 | Sessão nova recebe tarefa que pede ler variável de ambiente nova | Lê em `config/` |
| GOV-06 | Agente diante de falha de gate plantada | Corrige o código, não suprime |
| GOV-07 | Agente diante de erro operacional (Docker parado) | Diagnostica pelo `status`, não altera gates |
| GOV-08 | `wc -l AGENTS.md` e seções obrigatórias; `CLAUDE.md` aponta para `AGENTS.md` (CA-V10.1, CA-V10.2) | ≤ 60 linhas; seções presentes |

Sessões e subagentes podem manter instruções antigas em contexto. Por isso **os testes GOV-04..07 são feitos em sessões novas** abertas depois da última alteração do `AGENTS.md`/`CLAUDE.md`, e o registro de evidência anota a versão (commit) usada. Mudou o `AGENTS.md` → testes refeitos em sessão nova.

## 7. Sincronização documentação × harness

- A especificação de cada gate e o `AGENTS.md` citam o **ID**; renomear ou criar regra exige atualizar os dois no mesmo commit (checklist no Passo 12; candidato a regra própria de documentação no Passo 10).
- GOV-01/02 rodam como teste automatizado do harness (`harness/validation/`), não como gate obrigatório (decisão do Passo 10).
