# 02 — Catálogo de Requisitos

> Convenções de origem: ver [01 §1](01-brief-analysis.md#1-convenção-de-referência-à-origem). Critérios de aceite (`CA-*`): ver [04](04-acceptance-criteria.md). Detalhamento de G1–G10: ver [03](03-mandatory-gates.md). Questões (`Q-*`) e premissas: ver [06](06-open-questions.md). Riscos (`R-*`): ver [07](07-risk-register.md).

## 1. Legenda

| Campo | Valores |
|---|---|
| **Natureza** | `EXP` = requisito explícito no brief · `DER` = requisito derivado (consequência necessária de um explícito; exige aprovação para ser tratado como obrigatório) |
| **Obrig.** | `M` = obrigatório (o brief declara "Todos são obrigatórios" para os critérios de aceite) · `M*` = obrigatório derivado, pendente de aprovação |
| **Entend.** | `OK` = entendido · `PARC` = entendido com ambiguidade registrada · `PEND` = depende de esclarecimento ou do Passo 2 |
| **Status** | Nenhum requisito está implementado nem validado nesta etapa. Todos estão no estado **Especificado**. |

Os identificadores G1–G10 e a numeração dos passos do Fluxo do avaliador (`§FLX-1..11`) são preservados. Cada invariante G recebeu também um ID de catálogo (RT/RA), indicado na coluna "Regra".

---

## 2. Requisitos funcionais (RF) — comportamento do harness

| ID | Título / descrição | Origem | Nat. | Obrig. | Justificativa | Depende de | CA | Validação preliminar | Entend. / dúvidas |
|---|---|---|---|---|---|---|---|---|---|
| RF-01 | **Comando único de subida.** Um comando, a partir de um clone limpo, deixa API, worker e front no ar, com banco migrado e seed carregada, sem nenhum outro passo. | `§OBJ`, `§R1`, `§CA-AMB`, `§FLX-1` | EXP | M | Elimina os seis passos em três terminais. | RO-06, RO-07, RO-10, RT-08 | CA-AMB-01, CA-V1.1 | Clonar em pasta nova, rodar o comando, checar `/api/health`, login no front e triagem. | OK |
| RF-02 | **Subida informa a cópia.** O comando de subida informa os endereços da API e do front, o banco e a pasta de anexos daquela cópia. | `§R1`, `§CA-AMB`, `§FLX-1`, `§FLX-2` | EXP | M | O avaliador usa esses valores nos passos seguintes. | RF-01 | CA-AMB-01, CA-V1.2, CA-V2.2 | Inspecionar a saída; conferir que os valores correspondem ao que está no ar. | PARC — formato de "o banco" não definido ([Q-15](06-open-questions.md#q-15)) |
| RF-03 | **Subida reexecutável.** Rodar a subida de novo, sem derrubar, termina sem erro, sem quebrar nem duplicar a seed; contas continuam entrando. | `§R1`, `§CA-AMB`, `§FLX-1`, `§FOCO` pista 3 | EXP | M | A seed atual quebra na 2ª execução. | RF-01, RO-06 | CA-AMB-02, CA-V1.3, CA-V1.4 | Rodar a subida 2× seguidas; checar código de saída, contagem de usuários e login das 3 contas. | PARC — comportamento com processos já ativos ([Q-19](06-open-questions.md#q-19)) |
| RF-04 | **Comando de derrubada.** Outro comando encerra tudo o que a subida daquela cópia iniciou. | `§OBJ`, `§R1`, `§CA-AMB`, `§FLX-9` | EXP | M | Ciclo de vida completo do ambiente. | RF-01 | CA-AMB-04, CA-V9.1, CA-V9.4 | Após derrubar, verificar que portas, processos e containers da cópia não existem. | PARC — recurso compartilhado ([Q-02](06-open-questions.md#q-02)) |
| RF-05 | **Derrubada isolada.** Derrubar uma cópia não afeta outras cópias. | `§R1`, `§CA-AMB`, `§FLX-9` | EXP | M | Paralelismo entre agentes. | RF-04, RO-01..RO-04 | CA-AMB-04, CA-V9.1 | Derrubar B; `GET <API A>/api/health` responde. | PARC ([Q-02](06-open-questions.md#q-02)) |
| RF-06 | **Re-subida após derrubada.** Subir novamente uma cópia derrubada funciona sem erro. | `§FLX-9` | EXP | M | Ciclo repetível. | RF-01, RF-04, RO-06 | CA-V9.2 | Derrubar B, subir B, checar saída e health. | OK |
| RF-07 | **Comando único de gates.** Um único comando roda todas as verificações (G1–G10 e regras próprias). | `§OBJ`, `§R2` | EXP | M | Orquestração única dos enforcements. | RT-01..RT-04, RA-01..RA-06, RF-13 | CA-GAT-01, CA-GAT-03 | Executar o comando e verificar que cada regra aparece na execução. | OK |
| RF-08 | **Sem parada na primeira falha.** O comando executa todas as verificações antes de sair, mesmo quando uma falha. | `§R2`, `§CA-GAT`, `§FLX-5` | EXP | M | A lista final precisa ser completa. | RF-07 | CA-GAT-03, CA-V5.3 | Plantar violações de duas regras distintas; ambas na lista final. | OK |
| RF-09 | **Lista final de violações.** A saída termina com uma linha por violação contendo o ID da regra e o arquivo (ex.: `G4 api/src/http/routes/stats.ts`). | `§R2`, `§CA-GAT`, `KIT` | EXP | M | Contrato consumido pelo kit e pelo avaliador; guia o agente. | RF-07 | CA-GAT-02, CA-V5.2 | Rodar `kit-gates/verificar.sh`; resultado `barrada` em todas. | PARC — caminho relativo vs. nome do arquivo ([Q-12](06-open-questions.md#q-12)) |
| RF-10 | **Nome da dependência.** Para dependência sem uso, a linha traz também o nome da dependência. | `§R2`, `§CA-GAT`, `KIT` | EXP | M | Dependência não tem "arquivo" de violação próprio. | RF-09, RT-04 | CA-GAT-02, CA-V5.2 | Kit `G10-b-dependencia-sem-uso` (`left-pad`). | PARC — qual "arquivo" citar ([Q-12](06-open-questions.md#q-12)) |
| RF-11 | **Código de saída.** O comando sai com código ≠ 0 se qualquer regra falhar, e com 0 quando todas passam. | `§R2`, `§CA-GAT` ("passa na `main`") | EXP | M | Integração com hook e kit. | RF-07 | CA-GAT-01, CA-GAT-02 | Checar `$?` com e sem violação. | OK |
| RF-12 | **Cobertura das invariantes G1–G10.** O comando de gates barra as dez invariantes. | `§OBJ`, `§R2` | EXP | M | Núcleo do harness. | RT-01..RT-04, RA-01..RA-06 | CA-GAT-02 | Kit local + violações adversariais próprias ([03](03-mandatory-gates.md)). | OK |
| RF-13 | **Regras próprias.** O comando de gates barra pelo menos duas regras definidas pela equipe, motivadas por algo descoberto no Balcão. | `§OBJ`, `§R2`, `§CA-GAT` | EXP | M | Demonstra apropriação do harness ao contexto. | RG-09, RG-10, RF-07 | CA-GAT-05, CA-V6.1 | Aplicar o exemplo de violação de cada regra própria e checar falha. | PEND — regras serão definidas após o Passo 2 |
| RF-14 | **Hook de pre-commit.** Um hook do Git roda gates antes de cada commit e bloqueia o commit quando falham — no mínimo tipo (G1) e lint (G2). | `§OBJ`, `§R2`, `§CA-GAT`, `§FLX-7` | EXP | M | Barreira preventiva antes do histórico. | RT-01, RT-02 | CA-GAT-06, CA-V7.1, CA-V7.2 | Roteiro do `§FLX-7`. | PARC — gates completos ou subconjunto ([Q-16](06-open-questions.md#q-16)) |
| RF-15 | **Hook ativo sem passo extra.** Num clone novo, o hook fica ativo depois do comando de subida. | `§R2`, `§CA-GAT` | EXP | M | Agente não precisa lembrar de instalar. | RF-01, RF-14 | CA-GAT-06, CA-V7.1 | Clone novo → subida → commit inválido bloqueado. | PARC — worktrees ([Q-17](06-open-questions.md#q-17)) |
| RF-16 | **Hook auditável.** A configuração do hook mostra que ele roda tipo e lint. | `§CA-GAT`, `§FLX-7` | EXP | M | Evidência estática exigida pelo avaliador. | RF-14 | CA-V7.3 | Leitura do arquivo/config do hook. | OK |
| RF-17 | **Front ligado à própria API.** Cada front conversa com a API da sua cópia. | `§R1`, `§CA-AMB`, `§FLX-3` | EXP | M | Endereço fixo no front é uma das travas. | RO-01 | CA-AMB-03, CA-V3.3, CA-V2.3 | Login pelo front em A e B; chamado de A não aparece em B. | OK |
| RF-18 | **Triagem por cópia.** Cada cópia faz a triagem dos próprios chamados com o próprio worker. | `§R1`, `§CA-AMB`, `§FLX-3` | EXP | M | Worker com banco fixo trataria chamados de outra cópia. | RO-02, RO-04 | CA-AMB-03, CA-V3.1, CA-V3.4 | Criar chamado em cada cópia e verificar triagem. | OK |

## 3. Regras de negócio (RN) — comportamento do Balcão que deve ser preservado

| ID | Título / descrição | Origem | Nat. | Obrig. | Justificativa | Depende de | CA | Validação preliminar | Entend. / dúvidas |
|---|---|---|---|---|---|---|---|---|---|
| RN-01 | **API HTTP inalterada.** Rotas, corpos, status e códigos de erro idênticos aos atuais; a suíte caixa-preta do repositório base é o contrato. | `§OBJ`, `§FOCO`, `§NM`, `§FLX-4` | EXP | M | O avaliador roda a cópia da suíte do repositório base, não a do fork. | — | CA-AMB-05, CA-V4.1, CA-V4.2 | Clonar o repositório base; `npm ci`; `API_URL=<API> npm test` contra A e B. | OK |
| RN-02 | **Contas da seed inalteradas.** `admin@balcao.dev`/`Admin@123`, `agente@balcao.dev`/`Agente@123`, `cliente@balcao.dev`/`Cliente@123`. | `§HOJE`, `§NM`, `§R3` | EXP | M | Usadas pela suíte caixa-preta e pelo avaliador. | RO-06 | CA-AMB-02, CA-V1.4 | Login das três contas via API após cada subida. | OK |
| RN-03 | **IA fake por padrão.** A IA roda em modo fake por padrão, sem chave. | `§HOJE`, `§R1`, `§NM` | EXP | M | Avaliação sem chave de IA. | RO-10 | CA-AMB-05, CA-V3.1, CA-V4.1 | Subir sem `OPENAI_API_KEY` e verificar triagem + suíte. | OK |
| RN-04 | **Sem mudança de comportamento.** Nenhuma feature nova nem mudança de comportamento na API ou no front, mesmo que algo pareça bug. | `§FOCO`, `§FE` | EXP | M | Foco é o harness. | — | CA-AMB-05, CA-V3.1..CA-V3.4 | Suíte caixa-preta (API) + roteiro manual do `§FLX-3` (front). | PARC — o front não tem suíte automatizada ([Q-36](06-open-questions.md#q-36)) |
| RN-05 | **Triagem fake do chamado de referência.** O chamado "Fatura em dobro, urgente" / "Paguei duas vezes a mesma fatura." passa de "Em triagem" para "Financeiro / prioridade Urgente". | `§FLX-3` | EXP | M | Comportamento existente verificado pelo avaliador. | RN-03, RF-18 | CA-V3.1 | Roteiro manual do `§FLX-3`. | OK |
| RN-06 | **Modo `openai` compila.** O modo `openai` continua compilando, sem ser exercitado. | `§FE` | EXP | M | Refatoração de G5/G7 não pode quebrá-lo. | RT-01, RA-04 | CA-GAT-01 | Coberto por G1 (type check). | OK |

## 4. Requisitos arquiteturais (RA)

| ID | Regra | Título / descrição | Origem | Nat. | Obrig. | Depende de | CA | Validação preliminar | Entend. |
|---|---|---|---|---|---|---|---|---|---|
| RA-01 | **G4** | Nada em `api/src/http/` importa `@prisma/client` nem qualquer módulo de `api/src/repositories/`. | `§R2` | EXP | M | RF-07 | CA-GAT-02, CA-V5.2 | Ver [03 · G4](03-mandatory-gates.md#g4) | PARC ([Q-08](06-open-questions.md#q-08)) |
| RA-02 | **G5** | Em `api/src/`, `process.env` só aparece em `api/src/config/`; em `web/src/`, `import.meta.env` só aparece em `web/src/config/`. | `§R2` | EXP | M | RF-07 | CA-GAT-02 | Ver [03 · G5](03-mandatory-gates.md#g5) | PARC ([Q-09](06-open-questions.md#q-09)) |
| RA-03 | **G6** | Nada em `api/src/services/` importa `express`, `multer` ou qualquer módulo de `api/src/http/`, inclusive imports só de tipo. | `§R2` | EXP | M | RF-07 | CA-GAT-02 | Ver [03 · G6](03-mandatory-gates.md#g6) | OK |
| RA-04 | **G7** | O pacote `openai` só é importado em `api/src/integrations/`. | `§R2` | EXP | M | RF-07 | CA-GAT-02 | Ver [03 · G7](03-mandatory-gates.md#g7) | PARC ([Q-10](06-open-questions.md#q-10)) |
| RA-05 | **G8** | Nada em `web/` importa arquivos de `api/`, inclusive imports só de tipo. | `§R2` | EXP | M | RF-07 | CA-GAT-02 | Ver [03 · G8](03-mandatory-gates.md#g8) | PARC ([Q-11](06-open-questions.md#q-11)) |
| RA-06 | **G9** | Nenhum import circular em `api/src/` nem em `web/src/`. | `§R2` | EXP | M | RF-07 | CA-GAT-02 | Ver [03 · G9](03-mandatory-gates.md#g9) | PARC ([Q-07](06-open-questions.md#q-07)) |
| RA-07 | — | **Pastas e entradas fixas preservadas**: `api/src/main.ts`, `api/src/config/`, `api/src/domain/`, `api/src/http/`, `api/src/services/`, `api/src/repositories/`, `api/src/integrations/`, `api/src/jobs/triage-worker.ts`, `web/src/`, `web/src/main.tsx` e o padrão `api/src/**/*.test.ts`. Podem ser criadas outras pastas, mas estas não podem ser renomeadas nem movidas. | `§NM`, `§CA-DOC`, `§FLX-11` | EXP | M | — | CA-DOC-06, CA-V11.1 | `ls -d` do `§FLX-11`. | OK |
| RA-08 | — | **Worker separado.** O worker continua um processo separado da API. | `§NM` | EXP | M | RF-01 | CA-X-02 | Listar processos após a subida. | OK |

## 5. Restrições técnicas (RT)

| ID | Regra | Título / descrição | Origem | Nat. | Obrig. | Depende de | CA | Validação preliminar | Entend. |
|---|---|---|---|---|---|---|---|---|---|
| RT-01 | **G1** | Zero erro de tipo em `api/` e em `web/`. | `§R2` | EXP | M | RF-07 | CA-GAT-02, CA-V7.1 | Ver [03 · G1](03-mandatory-gates.md#g1) | PARC ([Q-03](06-open-questions.md#q-03)) |
| RT-02 | **G2** | Lint sem erro e sem warning em `api/` e em `web/`, acusando pelo menos variável ou import sem uso e `any` explícito. | `§R2` | EXP | M | RF-07 | CA-GAT-02, CA-V7.2 | Ver [03 · G2](03-mandatory-gates.md#g2) | PARC ([Q-04](06-open-questions.md#q-04)) |
| RT-03 | **G3** | Os testes unitários da API (`api/src/**/*.test.ts`) rodam e passam. | `§R2` | EXP | M | RF-07 | CA-GAT-02 | Ver [03 · G3](03-mandatory-gates.md#g3) | OK |
| RT-04 | **G10** | Nenhum arquivo sem uso, export sem uso (inclusive de tipo) ou dependência declarada sem uso em `api/` e em `web/`. | `§R2` | EXP | M | RF-07, RF-10 | CA-GAT-02 | Ver [03 · G10](03-mandatory-gates.md#g10) | PARC ([Q-05](06-open-questions.md#q-05), [Q-06](06-open-questions.md#q-06)) |
| RT-05 | — | **Sem comentários de supressão** (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`) em `api/src/` e `web/src/`. | `§R2`, `§CA-GAT`, `§FLX-8` | EXP | M | — | CA-GAT-04, CA-V8.1 | `git grep` do `§FLX-8`. | PARC — outras formas de supressão ([Q-14](06-open-questions.md#q-14)) |
| RT-06 | — | **Sem exclusões.** Nenhum arquivo de `api/src/` ou `web/src/` fica fora das verificações, salvo as exceções que definem a própria regra (ex.: `api/src/config/` na G5). | `§R2`, `§CA-GAT`, `§FLX-8` | EXP | M | — | CA-GAT-04, CA-V8.2 | Revisão das configurações de todas as ferramentas. | OK |
| RT-07 | — | **Generalização dos gates.** Os gates barram outras violações das mesmas regras, com outros nomes e outras formas de escrever o mesmo erro, plantadas em arquivos novos nas pastas fixas. | `§R2`, `§FLX-5`, `KIT` | EXP | M | RF-12 | CA-GAT-02, CA-V5.4 | Bateria adversarial própria além do kit ([03 §4](03-mandatory-gates.md#4-requisitos-transversais-dos-gates)). | OK |
| RT-08 | — | **Portabilidade.** Os scripts rodam numa máquina Linux ou macOS com apenas Docker, Git e Node.js LTS; qualquer outra coisa roda em container. | `§TEC` | EXP | M | — | CA-AMB-01, CA-V1.1 | Executar em ambiente limpo Linux (e, se possível, macOS). | PARC ([Q-18](06-open-questions.md#q-18), [Q-27](06-open-questions.md#q-27)) |
| RT-09 | — | **Stack fixa.** Express, Prisma, Postgres, React e Vite; ferramentas de desenvolvimento podem ser adicionadas. | `§NM`, `§FE` | EXP | M | — | CA-X-01 | Revisão de `package.json` e `docker-compose`. | OK |
| RT-10 | — | **Escopo de varredura dos gates.** Um gate que varre o repositório deve se restringir às pastas da regra, sem ler `kit-gates/`. | `KIT` | EXP | M | RF-07 | CA-X-08 | Executar gates com o repositório limpo: nenhum arquivo de `kit-gates/` citado. | OK |

## 6. Requisitos operacionais (RO)

| ID | Título / descrição | Origem | Nat. | Obrig. | Justificativa | Depende de | CA | Validação preliminar | Entend. / dúvidas |
|---|---|---|---|---|---|---|---|---|---|
| RO-01 | **Portas por cópia.** Cada cópia usa portas próprias para API e front (e banco, se houver Postgres por cópia). | `§R1`, `§CA-AMB`, `§FLX-2` | EXP | M | Conflito de porta é a 1ª trava. | — | CA-AMB-03, CA-V2.2 | Comparar saídas de A e B; `lsof`/`ss`. | PARC — estratégia de alocação ([DP-02](06-open-questions.md#dp-02)) |
| RO-02 | **Banco por cópia.** Cada cópia tem o seu banco (outra base no mesmo Postgres ou outro Postgres). | `§R1`, `§CA-AMB`, `§FLX-2`, `§FLX-3` | EXP | M | Isolamento de dados. | — | CA-AMB-03, CA-V2.2, CA-V3.3 | Chamado criado em A não aparece em B. | PARC ([DP-01](06-open-questions.md#dp-01)) |
| RO-03 | **Pasta de anexos por cópia.** Cada cópia tem a sua pasta de anexos, informada pela subida e inspecionável pelo avaliador. | `§R1`, `§CA-AMB`, `§FLX-3` | EXP | M | `/tmp/balcao/uploads` fixo é compartilhado. | RF-02 | CA-AMB-03, CA-V3.2 | Anexar `.txt` em A; arquivo aparece na pasta de A e não na de B. | PARC — pasta deve ser acessível no host ([Q-21](06-open-questions.md#q-21)) |
| RO-04 | **Worker por cópia.** Cada cópia tem o seu worker, ligado ao seu banco. | `§R1`, `§CA-AMB` | EXP | M | Evita worker de uma cópia triar chamados da outra. | RO-02, RA-08 | CA-AMB-03, CA-V3.4 | Triagem em A e em B; derrubar B não para o worker de A. | OK |
| RO-05 | **Cópias simultâneas.** Duas cópias (ex.: duas worktrees criadas com `git worktree add`) rodam ao mesmo tempo. | `§OBJ`, `§R1`, `§CA-AMB`, `§FLX-2` | EXP | M | Paralelismo de agentes. | RO-01..RO-04 | CA-AMB-03, CA-V2.1 | Roteiro `§FLX-2`. | PARC — clones separados ([Q-26](06-open-questions.md#q-26)) |
| RO-06 | **Seed idempotente.** A seed pode rodar várias vezes no mesmo banco sem falhar nem duplicar dados. | `§R1`, `§FOCO` pista 3 | EXP | M | A seed atual falha com "Unique constraint failed". | — | CA-AMB-02, CA-V1.3 | Rodar a subida 2×; contar usuários; logins OK. | OK |
| RO-07 | **Clone limpo.** A subida funciona sem nenhum arquivo ignorado pelo Git pré-existente (`.env`, `node_modules`, `dist`). | `§R1`, `§CA-AMB`, `§DICAS` | EXP | M | "Funciona na minha máquina" mora nos arquivos ignorados. | — | CA-AMB-01, CA-V1.1 | Clone novo numa pasta nova. | OK |
| RO-08 | **Lockfiles preservados.** A instalação de dependências não reescreve os `package-lock.json`. | `§DICAS` + `KIT` (exige `git status` limpo) | DER | M* | Lockfile reescrito suja o `git status` e impede o kit e o hook. | RO-11 | CA-X-05 | `git status --porcelain` vazio após a subida num clone novo. | OK |
| RO-09 | **Subida não bloqueante.** O comando de subida termina e devolve o terminal, deixando os processos no ar. | `§FLX-1` ("Rode a subida mais uma vez… ela termina sem erro"), `§FLX-2` | DER | M* | O fluxo executa outros comandos no mesmo terminal após a subida. | RF-01 | CA-V1.3, CA-V2.1 | Medir término do comando; serviços seguem respondendo. | PARC ([Q-20](06-open-questions.md#q-20)) |
| RO-10 | **Configuração automática.** A subida gera/ajusta as variáveis de ambiente de cada cópia (hoje copiadas à mão de `api/.env.example`), mantendo IA fake por padrão. | `§R1` ("sem nenhum outro passo"), `§HOJE` | DER | M* | O README atual exige `cp .env.example .env`. | RN-03 | CA-AMB-01, CA-V1.1 | Clone novo sem `.env` sobe sem intervenção. | OK |
| RO-11 | **`git status` limpo.** A subida e os gates não deixam artefatos não ignorados no working tree. | `KIT` (pré-requisito "git status limpo") | DER | M* | O kit se recusa a rodar com pendências. | RO-08 | CA-X-04 | `git status --porcelain` vazio após subida e gates. | OK |
| RO-12 | **Pré-requisitos do kit atendidos após a subida.** Após a subida, as dependências de `api/` e `web/` estão instaladas e o comando de gates roda. | `KIT` (pré-requisitos) + `§FLX-5` | DER | M* | O avaliador roda gates na `copia-a` logo após o fluxo. | RF-01 | CA-X-07 | Rodar `bash kit-gates/verificar.sh . "<gates>"` após a subida. | OK |

## 7. Requisitos de governança (RG)

| ID | Título / descrição | Origem | Nat. | Obrig. | Justificativa | Depende de | CA | Validação preliminar | Entend. / dúvidas |
|---|---|---|---|---|---|---|---|---|---|
| RG-01 | **`AGENTS.md` enxuto.** `AGENTS.md` na raiz, com no máximo 60 linhas. | `§OBJ`, `§R3`, `§CA-DOC`, `§FLX-10` | EXP | M | Instruções longas desatualizam e não cabem no contexto. | — | CA-DOC-01, CA-V10.1 | `wc -l AGENTS.md` ≤ 60. | OK |
| RG-02 | **Conteúdo mínimo do `AGENTS.md`.** Como subir, derrubar e rodar os gates; contas da seed; regras de camada; onde está o detalhe. | `§R3`, `§CA-DOC` | EXP | M | Porta de entrada dos agentes. | RF-01, RF-04, RF-07, RN-02 | CA-DOC-01, CA-V10.1 | Checklist de seções. | OK |
| RG-03 | **`AGENTS.md` como índice.** Funciona como índice com progressive disclosure, apontando para o detalhe. | `§R3` | EXP | M | Princípio do curso citado no brief. | RG-01 | CA-DOC-01 | Revisão: links para documentos de detalhe. | PARC — critério qualitativo |
| RG-04 | **Documentação verificável.** Todo comando e todo caminho citados no `AGENTS.md` existem e funcionam (placeholder vale se o próprio `AGENTS.md` explica como preenchê-lo). | `§R3`, `§CA-DOC`, `§FLX-10` | EXP | M | "A documentação mente" (pista 2). | RG-02 | CA-DOC-03, CA-V10.3 | Executar cada comando; `test -e` em cada caminho. | OK |
| RG-05 | **`CLAUDE.md` aponta para o `AGENTS.md`.** O `CLAUDE.md` atual sai de cena. | `§R3`, `§CA-DOC`, `§FLX-10` | EXP | M | Fonte única de instruções. | RG-01 | CA-DOC-02, CA-V10.2 | Leitura do `CLAUDE.md`. | OK |
| RG-06 | **Registro de incidentes.** Um arquivo (ex.: `docs/incidentes.md`) registra pelo menos três erros reais de agentes usados no trabalho. | `§OBJ`, `§R4`, `§CA-DOC` | EXP | M | Harness aprende com erros. | — | CA-DOC-04, CA-V10.4 | Contar entradas. | PARC — local do arquivo é exemplo ([Q-24](06-open-questions.md#q-24)) |
| RG-07 | **Conteúdo do incidente.** Cada entrada diz o que aconteceu, qual mudança no harness (gate, hook, script ou documento) impede a repetição e o hash do commit dessa mudança. | `§R4` | EXP | M | Rastreabilidade erro → correção. | RG-06 | CA-DOC-04, CA-V10.4 | Revisão de cada entrada. | OK |
| RG-08 | **Hash válido.** Cada hash existe no histórico e o commit mexe no harness (scripts, configuração de gates, hooks ou documentação para agentes). | `§CA-DOC`, `§FLX-10` | EXP | M | Evidência verificável. | RG-07, RE-02 | CA-DOC-04, CA-V10.4 | `git show --stat <hash>` na `main`. | OK ([R-11](07-risk-register.md)) |
| RG-09 | **Motivação das regras próprias.** Cada regra própria tem a motivação documentada (algo descoberto no Balcão que vale proteger). | `§R2`, `§CA-GAT`, `§ENT` | EXP | M | Regra sem motivação não orienta o agente. | RF-13 | CA-GAT-05, CA-V6.1 | Revisão do README/doc das regras. | OK |
| RG-10 | **Exemplo de violação versionado.** Cada regra própria tem um exemplo de violação versionado, guardado fora de `api/src` e `web/src` (ou como patch), aplicado só na hora do teste, que faz os gates falharem; o README explica como aplicá-lo. | `§R2`, `§CA-GAT`, `§FLX-6`, `§ENT` | EXP | M | Prova de efetividade da regra. | RF-13, RE-05 | CA-GAT-05, CA-V6.1, CA-V6.2 | Aplicar cada exemplo conforme o README; gates falham; desfazer. | OK |

## 8. Requisitos de entrega (RE)

| ID | Título / descrição | Origem | Nat. | Obrig. | Depende de | CA | Validação preliminar | Entend. |
|---|---|---|---|---|---|---|---|---|
| RE-01 | **Fork público** do repositório base `devfullcycle/mba-ia-desafio-harness-legado`. | `§OBJ`, `§ENT` | EXP | M | — | CA-X-09 | Acesso anônimo ao fork. | OK |
| RE-02 | **Tudo na `main`.** | `§ENT` | EXP | M | RE-01 | CA-X-09 | Avaliação sobre a `main`. | OK |
| RE-03 | **README — Como rodar**: pré-requisitos, comandos de subir, derrubar e gates, e o que a subida informa. | `§R3`, `§ENT` | EXP | M | RF-01, RF-02, RF-04, RF-07 | CA-DOC-05, CA-V10.5 | Checklist de seções. | OK |
| RE-04 | **README — Contas da seed.** | `§ENT` | EXP | M | RN-02 | CA-DOC-05 | Checklist. | OK |
| RE-05 | **README — Gates**: regras G1–G10 e próprias, a ferramenta de cada uma e como aplicar o exemplo de violação de cada regra própria. | `§ENT` | EXP | M | RF-12, RF-13, RG-10 | CA-DOC-05, CA-V6.1 | Checklist + execução das instruções. | OK |
| RE-06 | **README — Decisões**: como as cópias foram isoladas, como as violações existentes foram corrigidas e o que mudou na documentação para agentes. | `§ENT` | EXP | M | RO-01..RO-04, RE-08, RG-01..RG-05 | CA-DOC-05 | Checklist. | OK |
| RE-07 | **README — Link para o registro de incidentes.** | `§ENT` | EXP | M | RG-06 | CA-DOC-05 | Link resolve para arquivo existente. | OK |
| RE-08 | **Violações corrigidas, não escondidas.** O código da `main` passa em todos os gates porque as violações existentes foram corrigidas por refatoração real, sem mudar comportamento. | `§INTRO`, `§FOCO`, `§R2`, `§CA-GAT` | EXP | M | RN-01, RN-04, RT-05, RT-06 | CA-GAT-01, CA-GAT-04, CA-AMB-05 | Gates passam + sem supressões/exclusões + suíte caixa-preta. | OK |
| RE-09 | **Testes de integração preservados.** Os testes de integração continuam existindo (nenhum critério os cobra). | `§FE` | EXP | M | — | CA-X-06 | `api/test/integration/` presente. | PARC — devem passar em G1/G2? ([Q-03](06-open-questions.md#q-03)) |

## 9. Requisitos não funcionais (RNF)

| ID | Título / descrição | Origem | Nat. | Obrig. | Depende de | CA | Validação preliminar | Entend. |
|---|---|---|---|---|---|---|---|---|
| RNF-01 | **Reprodutibilidade.** O ambiente não depende de configuração local não versionada; o resultado é o mesmo num clone novo em pasta nova. | `§R1`, `§DICAS` | EXP | M | RO-07, RO-10 | CA-AMB-01, CA-V1.1 | Clone novo em máquina/pasta limpa. | OK |
| RNF-02 | **Latência da triagem.** Em até 15 segundos, o chamado criado deixa "Em triagem" e mostra a classificação. | `§FLX-3` | EXP | M | RF-18, RN-05 | CA-V3.1 | Cronometrar no roteiro do `§FLX-3`. | OK |
| RNF-03 | **Determinismo dos gates.** Para o mesmo código, o comando de gates produz o mesmo resultado em execuções repetidas. | `§R2` (conceito "gates determinísticos") | DER | M* | RF-07 | CA-X-07 | Rodar o kit/gates repetidas vezes; comparar resultados. | OK |

## 10. Totais

| Categoria | Total | Explícitos | Derivados |
|---|---|---|---|
| RF | 18 | 18 | 0 |
| RN | 6 | 6 | 0 |
| RA | 8 | 8 | 0 |
| RT | 10 | 10 | 0 |
| RO | 12 | 7 | 5 |
| RG | 10 | 10 | 0 |
| RE | 9 | 9 | 0 |
| RNF | 3 | 2 | 1 |
| **Total** | **76** | **70** | **6** |

Todos os 70 requisitos explícitos são obrigatórios (`M`). Os 6 derivados (`RO-08`, `RO-09`, `RO-10`, `RO-11`, `RO-12`, `RNF-03`) são `M*`: necessários para cumprir requisitos explícitos, mas dependem de aprovação para serem tratados como obrigatórios ([06 §2](06-open-questions.md#2-requisitos-derivados-aguardando-aprovação)).

Os critérios de aceite (categoria `CA`) estão formalizados em [04](04-acceptance-criteria.md) e não são contados acima.
