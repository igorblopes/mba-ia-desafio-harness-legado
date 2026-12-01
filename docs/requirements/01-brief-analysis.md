# 01 — Análise do Brief

> Passo 1 — Análise do brief e engenharia de requisitos.
> Fonte primária: [`ENUNCIADO.md`](../../ENUNCIADO.md). Fontes complementares: [`kit-gates/README.md`](../../kit-gates/README.md), [`kit-gates/verificar.sh`](../../kit-gates/verificar.sh) e os manifestos em `kit-gates/violacoes/`.
> Documentos relacionados: [02 — Catálogo](02-requirements-catalog.md) · [03 — Gates](03-mandatory-gates.md) · [04 — Critérios de aceite](04-acceptance-criteria.md) · [05 — Rastreabilidade](05-traceability-matrix.md) · [06 — Questões em aberto](06-open-questions.md) · [07 — Riscos](07-risk-register.md)

## 1. Convenção de referência à origem

Toda referência à origem usa as seções do `ENUNCIADO.md`:

| Código | Seção do `ENUNCIADO.md` |
|---|---|
| `§INTRO` | Introdução ("Balcão: domando um legado para agentes") |
| `§OBJ` | Objetivo |
| `§HOJE` | O Balcão hoje |
| `§FOCO` | Sobre o foco do desafio (inclui as quatro pistas) |
| `§R1` | Requisitos › 1. Um ambiente que sobe sozinho |
| `§R2` | Requisitos › 2. Gates que barram o desvio |
| `§R3` | Requisitos › 3. Documentação que não mente |
| `§R4` | Requisitos › 4. Registro de incidentes |
| `§NM` | O que não pode mudar |
| `§TEC` | Tecnologias e restrições |
| `§FE` | Fora de escopo |
| `§CA-AMB`, `§CA-GAT`, `§CA-DOC` | Critérios de aceite (blocos Ambiente, Gates, Documentação e registro) |
| `§FLX-n` | Fluxo do avaliador, passo *n* (1 a 11) |
| `§ENT` | Entregável |
| `§DICAS` | Dicas finais |
| `KIT` | `kit-gates/README.md` e `kit-gates/verificar.sh` |

## 2. Problema central

O Balcão é uma central de chamados que **funciona**, mas foi construída "às pressas, por várias mãos e vários agentes, sem revisão" (`§INTRO`). O time quer trabalhar nele com **vários agentes em paralelo, cada um na sua worktree, guiados por gates e documentação** — e a primeira tentativa falhou porque:

1. **Duas cópias do projeto não sobem juntas** (endereços fixos: portas, banco, anexos, URLs) — `§INTRO`, `§FOCO` pista 1.
2. **A subida é manual e frágil**: seis passos em três terminais (`§INTRO`, `§HOJE`), e a seed não aguenta uma segunda execução (`§FOCO` pista 3).
3. **A documentação para agentes mente**: o `CLAUDE.md` manda rodar comando que não existe e cita caminhos inexistentes (`§INTRO`, `§FOCO` pista 2).
4. **O código ensina maus padrões** aos agentes: variável de ambiente lida em qualquer lugar, rota falando direto com o banco, serviço que conhece o Express (`§INTRO`).
5. **Não há enforcement mecânico** que impeça um agente de repetir ou ampliar esses desvios (`§R2`).

Em uma frase: **o problema não é o Balcão não funcionar; é ele não ser um ambiente seguro e autônomo para agentes trabalharem em paralelo**.

## 3. Objetivo do Balcão × objetivo do harness

| Aspecto | Sistema Balcão | Harness a construir |
|---|---|---|
| Propósito | Central de chamados: clientes abrem, IA tria (worker), atendentes respondem, admin acompanha números (`§INTRO`). | Permitir que "qualquer agente consiga subir o ambiente, mexer no código e provar que não quebrou nada, sem ninguém do lado" (`§INTRO`). |
| O que muda | **Nada no comportamento** — nenhuma feature nova, nenhuma resposta diferente (`§FOCO`, `§NM`, `§FE`). A estrutura interna muda (refatoração para respeitar G4/G6 etc.). | Tudo: scripts de ambiente, isolamento entre cópias, gates, hook, `AGENTS.md`, README, registro de incidentes. |
| Contrato | A suíte `blackbox/` **do repositório base** (`§NM`, `§FLX-4`). | Os critérios de aceite de `§CA-*` verificados pelo `§FLX-1..11`. |
| Stack | Express, Prisma, Postgres, React, Vite — fixa (`§NM`). | Ferramentas de desenvolvimento livres (`§NM`, `§R2`: "as ferramentas são escolha sua"). |

A tensão declarada: "o harness codifica regras que o código de hoje ainda não respeita, e fazer o código passar a respeitá-las é parte do trabalho" (`§INTRO`). Logo, **a refatoração do código é parte obrigatória do escopo** (para os gates passarem na `main`), mas restrita a não alterar comportamento.

## 4. Motivação para o harness

- Escalar o trabalho com múltiplos agentes simultâneos (worktrees) sem conflitos de recursos.
- Substituir instruções textuais que desatualizam (CLAUDE.md) por **enforcement mecânico** (gates, hook) e por um índice enxuto (`AGENTS.md`, progressive disclosure) — `§R2`, `§R3`.
- Fechar o ciclo de aprendizado: cada erro de agente gera uma mudança no harness, registrada (`§R4`).
- Princípio orientador: "Harness bom não é o que barra mais; é o que faz o próximo agente acertar de primeira" (`§DICAS`).

## 5. Estado esperado após a entrega

Num **fork público**, branch `main` (`§OBJ`, `§ENT`):

1. Um comando sobe o Balcão inteiro (Postgres, migrations, seed, API, worker, front) a partir de um clone limpo, idempotente, e informa endereços, banco e pasta de anexos; outro comando derruba apenas o que aquela cópia iniciou.
2. Duas worktrees rodam simultaneamente com portas, banco, pasta de anexos e worker próprios; cada front fala com a sua API.
3. Um comando de gates verifica G1–G10 + ≥ 2 regras próprias, sem parar na primeira falha, emitindo uma linha `ID arquivo` por violação e saindo com código ≠ 0 em caso de falha; passa na `main` porque o código foi corrigido (sem supressões nem exclusões).
4. Um hook de pre-commit, ativo automaticamente após a subida, bloqueia commits com erro de tipo ou de lint.
5. `AGENTS.md` (≤ 60 linhas) como índice; `CLAUDE.md` apontando para ele; README reescrito para humanos.
6. Registro de incidentes com ≥ 3 erros reais de agentes, cada um ligado a um commit de mudança no harness.
7. API com comportamento idêntico (suíte caixa-preta base passa contra as duas cópias, sem chave de IA).

## 6. Problemas que o harness deve prevenir

| Problema | Mecanismo exigido pelo brief | Requisitos |
|---|---|---|
| Conflito de porta/banco/anexos/worker entre cópias | Subida com isolamento por cópia | RO-01..RO-05 |
| Subida manual, não reprodutível, seed que quebra na 2ª vez | Comando único, seed idempotente | RF-01..RF-03, RO-06 |
| Erros de tipo e lint introduzidos por agentes | G1, G2, hook | RT-01, RT-02, RF-14 |
| Regressão de testes unitários | G3 | RT-03 |
| Violação de camadas (rota→banco, serviço→HTTP, front→API) | G4, G6, G8 | RA-01, RA-03, RA-05 |
| Leitura de configuração espalhada | G5 | RA-02 |
| Acoplamento ao provedor de IA | G7 | RA-04 |
| Ciclos de dependência | G9 | RA-06 |
| Código e dependências mortas | G10 | RT-04 |
| Esconder violações (supressões, exclusões) | Proibição explícita | RT-05, RT-06 |
| Documentação mentirosa/desatualizada | `AGENTS.md` verificável | RG-01..RG-05 |
| Repetição dos mesmos erros pelos agentes | Registro de incidentes | RG-06..RG-08 |

## 7. Limites de atuação (escopo)

**Dentro do escopo** (`§R1`–`§R4`, `§ENT`): scripts de ambiente; isolamento por cópia; gates e hook; refatoração para cumprir G1–G10 sem mudar comportamento; documentação (`AGENTS.md`, `CLAUDE.md`, README); regras próprias; registro de incidentes; fork público.

**Fora do escopo** (`§FE`): features novas e mudanças de comportamento (mesmo bugs aparentes); CI, deploy e ambientes não locais; troca de framework, ORM ou banco; concorrência entre dois workers no mesmo banco; critérios sobre testes de integração (que "continuam existindo"); IA real (o modo `openai` só precisa continuar compilando); qualidade visual do front.

**Imutáveis** (`§NM`): API HTTP (rotas, corpos, status, códigos de erro); contas da seed; IA fake por padrão sem chave; pastas e entradas fixas; stack; worker como processo separado.

**Limites dos agentes** (implícitos no brief): os agentes atuam com autonomia **dentro** das regras G1–G10 e das regras próprias, verificadas mecanicamente; não podem suprimir verificações (`§R2`); devem conseguir operar só com o `AGENTS.md` e os caminhos que ele indexa (`§R3`).

## 8. Condições de sucesso e de entrega incompleta

**Sucesso**: todos os critérios de `§CA-AMB`, `§CA-GAT` e `§CA-DOC` atendidos ("Todos são obrigatórios"), verificados pelo fluxo `§FLX-1..11`. Detalhamento em [04](04-acceptance-criteria.md).

**Entrega incompleta** (declarado em `§FLX`, último parágrafo):
- "Se qualquer verificação dos passos 1 a 9 falhar, a entrega está incompleta."
- "Harness que só funciona com uma cópia, ou que só barra o que o código de hoje já não faz, não é harness."
- Gate que só reconhece as violações do `kit-gates/` não passa (`§R2`, `KIT`).

> Observação importante: o pedido do Passo 1 cita "nove passos de verificação", mas o `§FLX` tem **onze** passos. Os passos 1 a 9 são os explicitamente eliminatórios; os passos 10 e 11 verificam critérios de `§CA-DOC`, que também são obrigatórios. Ambos foram preservados com a numeração original. Ver [Q-01](06-open-questions.md#q-01).

## 9. Restrições consolidadas

- **Ambiente do avaliador**: apenas Linux ou macOS, Docker, Git e Node.js LTS; o resto roda em container. No Windows, desenvolver no WSL (`§TEC`).
- **Agentes**: Claude Code, Codex, Gemini CLI ou Cursor, combináveis (`§TEC`).
- **Sem supressão** (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`) em `api/src/` e `web/src/`; sem exclusão de arquivos dessas pastas das verificações, salvo as exceções que definem a regra (`§R2`, `§CA-GAT`, `§FLX-8`).
- **Lockfiles**: existe um modo de instalação que os respeita (`§DICAS`); combinado com a exigência de `git status` limpo do kit (`KIT`), isso gera requisito derivado (RO-08).

## 10. Entregáveis obrigatórios

| # | Entregável | Origem | Requisitos |
|---|---|---|---|
| E1 | Fork público, tudo na `main` | `§OBJ`, `§ENT` | RE-01, RE-02 |
| E2 | Comando de subida e comando de derrubada | `§OBJ`, `§R1` | RF-01..RF-06 |
| E3 | Isolamento de duas cópias simultâneas | `§OBJ`, `§R1` | RO-01..RO-05, RF-17, RF-18 |
| E4 | Comando de gates (G1–G10 + ≥ 2 próprias) | `§OBJ`, `§R2` | RF-07..RF-13, RT-*, RA-* |
| E5 | Código corrigido (gates passando na `main`) | `§R2`, `§FOCO` | RE-08 |
| E6 | Hook do Git (pre-commit) | `§OBJ`, `§R2` | RF-14..RF-16 |
| E7 | `AGENTS.md` enxuto + `CLAUDE.md` apontando para ele | `§OBJ`, `§R3` | RG-01..RG-05 |
| E8 | README reescrito com seções definidas | `§R3`, `§ENT` | RE-03..RE-07 |
| E9 | Regras próprias documentadas, com exemplos de violação versionados | `§R2` | RG-09, RG-10 |
| E10 | Registro de incidentes (≥ 3) | `§OBJ`, `§R4` | RG-06..RG-08 |
| E11 | API funcionando exatamente como antes | `§OBJ`, `§NM` | RN-01..RN-06 |

## 11. As quatro pistas (travas propositais)

| Pista (`§FOCO`) | Implicação para requisitos | Evidência preliminar observada (a confirmar no Passo 2) |
|---|---|---|
| "O Balcão acha que é a única cópia no mundo" — endereço fixo dos dois lados | RO-01..RO-05, RF-17 | `docker-compose.yml` publica `5432:5432` com volume nomeado fixo; `api/.env.example` fixa `PORT=4000` e `UPLOAD_DIR=/tmp/balcao/uploads`; `api/src/http/app.ts:12` fixa CORS em `http://localhost:5173`; `web/vite.config.ts:7` fixa a porta 5173; `web/src/api/client.ts:1` e outros pontos usam `http://localhost:4000` como padrão. |
| "A documentação mente" | RG-04, RG-05 | O `CLAUDE.md` cita `api/src/controllers/`, `api/src/middlewares/`, `api/tests/`, `web/src/store/` (inexistentes na listagem atual) e `npm run migrate` (script inexistente em `api/package.json`); manda colocar testes fora de `src/`, contrariando `§HOJE` e G3. |
| "A seed não aguenta uma segunda subida" | RF-03, RO-06 | O README atual documenta "Unique constraint failed" na segunda execução. |
| "Os gates vão acender o código inteiro" | RE-08 | Inferência do brief; diagnóstico no Passo 2. |

Essas evidências são observações superficiais feitas apenas para ancorar as pistas; a engenharia reversa é escopo do Passo 2.

## 12. Fatos do ambiente de trabalho relevantes à análise

- O repositório local está em `D:\Projetos\...` (Windows) e os arquivos do working tree estão com terminação **CRLF**, inclusive `kit-gates/verificar.sh`. Visto de um Git Linux sem `core.autocrlf`, os 124 arquivos aparecem como modificados (somente diferença de fim de linha). O brief exige que scripts rodem em Linux/macOS e recomenda WSL no Windows (`§TEC`). Registrado como [Q-27](06-open-questions.md#q-27) e [R-15](07-risk-register.md).
- Node.js observado no ambiente de análise: v22.23.5; `engines` de `api/` e `web/` exigem `>=22`.
