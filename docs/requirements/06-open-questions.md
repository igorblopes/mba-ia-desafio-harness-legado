# 06 — Questões em Aberto, Premissas e Decisões Pendentes

> Referências: [01](01-brief-analysis.md) · [02](02-requirements-catalog.md) · [03](03-mandatory-gates.md) · [04](04-acceptance-criteria.md) · [05](05-traceability-matrix.md) · [07](07-risk-register.md)

## 1. Classificação usada

| Tipo | Significado | Onde está |
|---|---|---|
| **Requisito explícito** | Exigência escrita no brief. | [02](02-requirements-catalog.md), natureza `EXP` (70 itens) |
| **Requisito derivado** | Consequência necessária de um requisito explícito; requer aprovação para virar obrigatório. | [02](02-requirements-catalog.md), natureza `DER` (6 itens) — §2 abaixo |
| **Premissa** (`PR`) | Fato assumido sobre o contexto, não verificado. | §3 |
| **Recomendação** (`REC`) | Boa prática sugerida; **não é obrigação**. | §4 |
| **Decisão pendente** (`DP`) | Escolha que o brief deixa em aberto e será tomada em etapa posterior. | §5 |
| **Questão em aberto** (`Q`) | Ambiguidade, lacuna ou contradição do brief. | §6 |

Status possíveis: **Aberta** · **Resolvida** · **Adiada (Passo n)**. Nenhuma questão foi resolvida por suposição nesta etapa.

## 2. Requisitos derivados (aguardando aprovação)

| ID | Derivação | Justificativa |
|---|---|---|
| RO-08 | `§DICAS` (lockfile) + `KIT` (`git status` limpo) | Se a instalação reescreve o lockfile, o kit se recusa a rodar e o hook/commit fica sujo. |
| RO-09 | `§FLX-1`/`§FLX-2` | O avaliador roda a subida, depois outros comandos no mesmo terminal; a subida precisa terminar. |
| RO-10 | `§R1` ("sem nenhum outro passo") + `§HOJE` | Hoje o `.env` é copiado à mão. |
| RO-11 | `KIT` | Artefatos gerados fora do `.gitignore` impedem o kit. |
| RO-12 | `KIT` + `§FLX-5` | O kit exige dependências instaladas; o avaliador roda gates logo após o fluxo. |
| RNF-03 | `§R2` ("gates determinísticos") | Resultado não determinístico invalida a avaliação. |

## 3. Premissas

| ID | Premissa | Impacto se falsa | Como confirmar | Status |
|---|---|---|---|---|
| PR-01 | A suíte `blackbox/` do repositório base é igual à presente no commit inicial deste repositório. | O contrato real seria outro. | Comparar com o repositório base no Passo 2. | Aberta |
| PR-02 | A máquina do avaliador tem o daemon Docker ativo e utilizável sem `sudo`, com `docker compose`. | Subida falha. | Documentar pré-requisito no README. | Aberta |
| PR-03 | "Node.js LTS" no momento da avaliação é ≥ 22 (exigido por `engines`). | Instalação falha. | Conferir calendário de LTS. | Aberta |
| PR-04 | O avaliador tem acesso à internet (npm registry, Docker Hub). | Subida falha num clone limpo. | — | Aberta |
| PR-05 | As duas cópias rodam na mesma máquina e o front é acessado pelo navegador nessa máquina (`localhost`). | Estratégia de endereços muda. | Fluxo `§FLX-2/3` sugere isso. | Aberta |
| PR-06 | Os testes unitários e a suíte caixa-preta passam hoje no código atual. | A linha de base do contrato seria outra. | Executar no Passo 2. | Adiada (Passo 2) |

## 4. Recomendações (não obrigatórias)

| ID | Recomendação | Origem |
|---|---|---|
| REC-01 | Desenvolver e testar em Linux/WSL, com scripts em LF, e validar num clone novo em pasta nova. | `§TEC`, `§DICAS`, achado de CRLF |
| REC-02 | Após trocar o arquivo de instruções, abrir uma sessão nova de agente antes de confiar na troca (subagentes herdam a versão antiga). | `§DICAS` |
| REC-03 | Rodar `kit-gates/` de novo sempre que mudar a configuração de uma ferramenta de gate. | `§DICAS` |
| REC-04 | Projetar as regras próprias para barrar variações do mesmo erro, não só o exemplo versionado. | Coerência com `§R2` |
| REC-05 | Manter uma bateria adversarial própria (≥ 1 variação por invariante, diferente do kit), aplicada como o kit. | `§R2` ("gate que só reconhece as violações do kit não passa") |
| REC-06 | Na lista final, usar o caminho relativo à raiz do repositório (formato do exemplo `G4 api/src/http/routes/stats.ts`). | `§R2` |
| REC-07 | Não reescrever histórico (rebase/squash/force push) na `main` depois de registrar hashes de incidentes. | `§R4`, `§FLX-10` |
| REC-08 | Registrar cada incidente no momento em que ocorre, com o commit de correção. | `§R4` |
| REC-09 | Testar a subida duas vezes seguidas e com duas worktrees antes de declarar pronto. | `§FOCO` pistas 1 e 3 |
| REC-10 | Tratar imports só de tipo como violação em G4, G7 e G9 também (por segurança diante do kit do corretor). | `§R2`, T9 em [03](03-mandatory-gates.md) |

## 5. Decisões pendentes

| ID | Decisão | Opções permitidas pelo brief | Requisitos | Etapa prevista | Status |
|---|---|---|---|---|---|
| <a id="dp-01"></a>DP-01 | Estratégia de banco por cópia. | "outra base no mesmo Postgres ou outro Postgres, como preferir" (`§R1`). | RO-02, RF-04, RF-05 | Arquitetura | Aberta — ver [Q-02](#q-02) |
| <a id="dp-02"></a>DP-02 | Estratégia de alocação de portas por cópia (determinística por worktree × descoberta de porta livre). | Não especificado. | RO-01, RF-02, RF-03 | Arquitetura | Aberta |
| <a id="dp-03"></a>DP-03 | Ferramenta para cada invariante. | "as ferramentas são escolha sua" (`§R2`). | RT-01..RT-04, RA-01..RA-06 | Arquitetura | Aberta |
| <a id="dp-04"></a>DP-04 | Gestão de processos (processos em segundo plano com registro de PID × tudo em containers × outro). | Não especificado; o worker continua processo separado. | RF-01, RF-04, RO-09, RA-08 | Arquitetura | Aberta |
| <a id="dp-05"></a>DP-05 | Quais são as regras próprias (≥ 2). | "algo que descobriu no Balcão" (`§R2`). | RF-13, RG-09, RG-10 | Após Passo 2 | Aberta |
| <a id="dp-06"></a>DP-06 | Escopo do hook (só tipo+lint × gates completos). | "no mínimo os de tipo e de lint" (`§R2`). | RF-14 | Arquitetura | Aberta — ver [Q-16](#q-16) |
| <a id="dp-07"></a>DP-07 | Mecanismo de ativação do hook pela subida. | Não especificado. | RF-15 | Arquitetura | Aberta — ver [Q-17](#q-17) |
| <a id="dp-08"></a>DP-08 | Local e formato do registro de incidentes. | "ex.: `docs/incidentes.md`" (`§R4`). | RG-06, RE-07 | Implementação | Aberta |
| <a id="dp-09"></a>DP-09 | Política de fim de linha do repositório (ex.: `.gitattributes`). | Não especificado. | RT-08, RO-11 | Arquitetura | Aberta — ver [Q-27](#q-27) |
| <a id="dp-10"></a>DP-10 | Unificação dos textos de prompt do modo `openai`, se necessária. | "escolha o que preferir" (`§FE`). | RN-06, RA-04 | Implementação | Aberta |

## 6. Questões em aberto

| ID | Descrição | Origem | Interpretações possíveis | Impacto | Requisitos afetados | Recomendação | Esclarecer? | Status |
|---|---|---|---|---|---|---|---|---|
| <a id="q-01"></a>Q-01 | O pedido do Passo 1 fala em "nove passos de verificação", mas o Fluxo do avaliador tem 11. | Pedido do Passo 1 × `§FLX` | (a) "nove" = passos 1–9, os eliminatórios; (b) erro de contagem. | Médio: risco de ignorar os passos 10–11. | RG-*, RE-03..07, RA-07 | Preservar os 11 passos; tratar 1–9 como eliminatórios e 10–11 como obrigatórios via `§CA-DOC`. Já aplicado em [04](04-acceptance-criteria.md). | Sim (confirmar com o Igor) | Aberta |
| <a id="q-02"></a>Q-02 | Se as cópias compartilharem um Postgres, quem o inicia e quem o derruba? "Derrubar encerra tudo que a subida dela iniciou" × "não afeta a outra". | `§R1`, `§CA-AMB`, `§FLX-9` | (a) Postgres por cópia: sem conflito; (b) Postgres compartilhado: a cópia que o iniciou não pode derrubá-lo enquanto outra o usa, ou não é "iniciado" por nenhuma cópia. | **Alto**: pode reprovar `§FLX-9`. | RF-04, RF-05, RO-02, DP-01 | Considerar na decisão DP-01; a opção escolhida precisa satisfazer as duas frases simultaneamente. | Não (decisão técnica) | Aberta |
| <a id="q-03"></a>Q-03 | Escopo de G1: "em `api/` e em `web/`" inclui `api/prisma/seed.ts`, `api/test/integration/`, arquivos de configuração (`vite.config.ts`, `vitest*.mts`)? | `§R2` | (a) Literal: todo TS das pastas; (b) só `src/`. | Médio: falsos negativos fora de `src`; trabalho extra. | RT-01, RE-09 | Interpretar literalmente (pastas inteiras); arquivos novos plantados estarão nas pastas fixas. | Não | Aberta |
| <a id="q-04"></a>Q-04 | Escopo de G2 (idem Q-03). | `§R2` | Idem. | Médio. | RT-02 | Idem Q-03. | Não | Aberta |
| <a id="q-05"></a>Q-05 | G10 "dependência declarada sem uso" inclui `devDependencies`? | `§R2` | (a) Só `dependencies` (o kit planta lá); (b) todas as declaradas. | Médio. | RT-04 | Interpretar "declarada" como qualquer seção do `package.json`. | Não | Aberta |
| <a id="q-06"></a>Q-06 | G10: o que conta como entrada/uso (main, worker, front, testes, seed, configs, scripts npm)? | `§R2`, kit `G10-c` (teste conta como uso) | Várias. | Alto: falsos positivos/negativos. | RT-04 | Definir as entradas a partir do diagnóstico (Passo 2); testes contam como uso (evidência do kit). | Não | Adiada (Passo 2) |
| <a id="q-07"></a>Q-07 | G9: ciclos formados só por imports de tipo contam? | `§R2` | (a) Sim (regra diz "nenhum import circular"); (b) Não (G6/G8 explicitam tipo, G9 não). | Médio. | RA-06 | REC-10: tratar como violação. | Sim, se possível | Aberta |
| <a id="q-08"></a>Q-08 | G4: imports só de tipo de `@prisma/client` contam? | `§R2` | (a) Sim ("Nada… importa"); (b) Não (não explicitado como em G6/G8). | Médio. | RA-01 | REC-10: tratar como violação. | Sim, se possível | Aberta |
| <a id="q-09"></a>Q-09 | G5: "aparece" é textual ou semântico (`process['env']`, `const { env } = process`, `globalThis.process.env`)? | `§R2`, `§FLX-5` ("outras formas de escrever o mesmo erro") | (a) Textual; (b) semântico. | Alto: o corretor usa outras formas. | RA-02 | Cobrir as formas sintáticas comuns. | Não | Aberta |
| <a id="q-10"></a>Q-10 | G7: subcaminhos (`openai/...`), imports só de tipo e uso em `web/` contam? | `§R2` | Sim/Não. | Médio. | RA-04 | Tratar todos como violação. | Não | Aberta |
| <a id="q-11"></a>Q-11 | G8: "Nada em `web/`" inclui arquivos fora de `web/src` (ex.: `vite.config.ts`)? Imports via alias contam? | `§R2` | Literal × só `src`. | Baixo. | RA-05 | Literal. | Não | Aberta |
| <a id="q-12"></a>Q-12 | Formato do arquivo na lista final: caminho relativo à raiz ou basta o nome? Para dependência, qual "arquivo"? | `§R2`, `KIT` (procura por nome do arquivo) | Caminho completo × nome. | Médio. | RF-09, RF-10 | REC-06: caminho relativo à raiz; para dependência, `G10 api/package.json <nome>`. | Não | Aberta |
| <a id="q-13"></a>Q-13 | As regras próprias precisam aparecer na lista final com ID próprio? | `§R2` | (a) Sim, por consistência; (b) basta falhar. | Baixo. | RF-13 | Usar o mesmo formato com ID próprio. | Não | Aberta |
| <a id="q-14"></a>Q-14 | Outras formas de supressão (ex.: `eslint-disable-next-line` está coberto; comentários de supressão de outras ferramentas; `.skip` em teste) também são proibidas? | `§R2` ("comentário de supressão… não vale") | A lista do `§FLX-8` é exemplificativa × exaustiva. | Médio. | RT-05 | Tratar qualquer supressão como proibida. | Não | Aberta |
| <a id="q-15"></a>Q-15 | O que significa "informa… o banco"? Nome da base, URL, host:porta? | `§R1` | Várias. | Baixo. | RF-02 | Informar o suficiente para identificar e diferenciar o banco da cópia (ex.: host, porta e nome da base), sem segredos desnecessários. | Não | Aberta |
| <a id="q-16"></a>Q-16 | O hook deve rodar todos os gates ou só tipo e lint? | `§R2` ("roda gates… no mínimo os de tipo e de lint") | Mínimo × completo. | Baixo (custo × proteção). | RF-14, DP-06 | Decidir na arquitetura. | Não | Aberta |
| <a id="q-17"></a>Q-17 | O hook precisa estar ativo em worktrees criadas depois (a `copia-b`)? Worktrees compartilham a configuração do repositório. | `§R2`, `§FLX-7` (testa só a `copia-a`) | Sim × não exigido. | Baixo. | RF-15 | Garantir também nas worktrees (CA-V7.4). | Não | Aberta |
| <a id="q-18"></a>Q-18 | Qual versão de Node LTS o avaliador usa? | `§TEC`, `engines` | — | Baixo. | RT-08 | PR-03. | Não | Aberta |
| <a id="q-19"></a>Q-19 | Re-subida com processos já ativos: reiniciar, manter ou recusar? | `§R1` ("funciona"), `§FLX-1` ("termina sem erro") | Várias. | Médio. | RF-03 | Qualquer comportamento que termine sem erro, mantenha a cópia funcional e não duplique processos. | Não | Aberta |
| <a id="q-20"></a>Q-20 | A subida precisa devolver o terminal? | `§FLX-1/2` | Foreground × background. | Alto se errado. | RO-09 | Requisito derivado RO-09. | Sim (aprovação do derivado) | Aberta |
| <a id="q-21"></a>Q-21 | A pasta de anexos precisa estar acessível no sistema de arquivos do host? | `§FLX-3` ("aparece na pasta de anexos informada") | Host × dentro de container. | Médio. | RO-03 | Sim: o avaliador precisa conferir o arquivo. | Não | Aberta |
| <a id="q-22"></a>Q-22 | Restrições do `CLAUDE.md` atual (ex.: "nunca use a porta 3000", "nunca mude as portas 4000, 5173 e 5432") continuam valendo? | `CLAUDE.md` × `§R1` | O brief exige portas por cópia, contradizendo "nunca mude as portas". | Médio. | RO-01, RG-05 | Não tratar o `CLAUDE.md` atual como fonte de requisitos ("a documentação mente"); verificar cada linha no Passo 2. | Não | Aberta |
| <a id="q-23"></a>Q-23 | Há limite de tempo para a subida ou para os gates? | — | Não especificado. | Baixo (exceto 15 s da triagem). | RF-01, RF-07 | Sem limite formal; registrar tempos como evidência. | Não | Aberta |
| <a id="q-24"></a>Q-24 | Local do registro de incidentes é obrigatório? | `§R4` ("ex.: `docs/incidentes.md`") | Exemplo × obrigação. | Baixo. | RG-06, RE-07 | Exemplo; o README deve linkar. | Não | Aberta |
| <a id="q-25"></a>Q-25 | Os hashes dos incidentes precisam sobreviver ao merge na `main`? | `§FLX-10` ("commit que existe no histórico") | — | Alto se houver squash/rebase. | RG-08 | REC-07. | Não | Aberta |
| <a id="q-26"></a>Q-26 | "Duas cópias (ex.: duas worktrees)": clones independentes também precisam funcionar? | `§R1` | Exemplo × restrição. | Baixo. | RO-05 | Suportar ambos; o fluxo usa worktree. | Não | Aberta |
| <a id="q-27"></a>Q-27 | O working tree local (Windows, `D:\`) está em CRLF, inclusive `kit-gates/verificar.sh`; um Git Linux sem `autocrlf` vê 124 arquivos modificados. Scripts em CRLF não rodam no Bash do avaliador. | Observação do ambiente + `§TEC` | — | **Alto**: scripts quebrados ou `git status` sujo. | RT-08, RO-11, CA-X-04 | REC-01; DP-09. | Sim (onde o Igor vai desenvolver: WSL ou Windows?) | Aberta |
| <a id="q-28"></a>Q-28 | Atualizações de dependências (versões) são permitidas? | `§NM` (stack fixa), `§DICAS` (lockfile) | — | Médio: mudança de versão pode mudar comportamento. | RT-09, RO-08 | Não atualizar dependências de runtime sem necessidade. | Não | Aberta |
| <a id="q-29"></a>Q-29 | O README atual e o `CLAUDE.md` contêm informação aproveitável? | `§FOCO` pista 2 | — | Baixo. | RG-04, RE-03 | Aproveitar só o que for verificado por execução (Passo 2). | Não | Adiada (Passo 2) |
| <a id="q-30"></a>Q-30 | O CORS fixo (`http://localhost:5173`, observado em `api/src/http/app.ts:12`) é parte do "comportamento da API" protegido? | `§NM` × `§R1` | Ajustar origem por cópia muda cabeçalhos HTTP. | Médio. | RN-01, RF-17 | Origem por cópia é necessária para o login no front de B; confirmar que a suíte caixa-preta não verifica CORS (Passo 2). | Não | Adiada (Passo 2) |
| <a id="q-31"></a>Q-31 | G3: arquivo de teste sem testes, ou com `.skip`/`.only`, conta como "rodam e passam"? | `§R2` | — | Baixo. | RT-03, RT-05 | Tratar `.only`/`.skip` usados para esconder falha como supressão. | Não | Aberta |
| <a id="q-32"></a>Q-32 | O comando de gates deve instalar dependências ou pressupor a instalação feita pela subida? | `KIT` (pré-requisito "dependências instaladas") | — | Baixo. | RO-12 | Pressupor a subida; documentar no `AGENTS.md`. | Não | Aberta |
| <a id="q-33"></a>Q-33 | Na violação de dependência, o avaliador só edita o `package.json` (sem `npm install`). O gate precisa funcionar com `node_modules` divergente do `package.json`. | `KIT` (`npm pkg set`) | — | Médio. | RT-04, RF-10 | Validar com o kit `G10-b`. | Não | Aberta |
| <a id="q-34"></a>Q-34 | Quantas regras podem citar o mesmo arquivo? O kit avisa acima de 4. | `KIT`, `§FLX-5` | — | Baixo. | RF-09 | Evitar sobre-reporte; revisar logs. | Não | Aberta |
| <a id="q-35"></a>Q-35 | O hook verifica o conteúdo *staged* ou o working tree? | `§FLX-7` | — | Baixo (no fluxo, ambos coincidem). | RF-14 | Decidir na arquitetura; documentar. | Não | Aberta |
| <a id="q-36"></a>Q-36 | "Nenhuma mudança de comportamento no front" não tem suíte automatizada. | `§FE`, `§NM` | — | Médio. | RN-04 | Validar pelo roteiro manual do `§FLX-3`; avaliar necessidade de testes adicionais (decisão futura). | Não | Aberta |
| <a id="q-37"></a>Q-37 | Referências de tipo sem `import` (ex.: `typeof import('express')`, `import('x').Tipo` em anotação) contam como import em G4/G6/G7/G8? | `§R2` | — | Médio. | RA-01, RA-03..RA-05 | Tratar como import. | Não | Aberta |

## 7. Totais

| Tipo | Quantidade |
|---|---|
| Questões em aberto (Q) — ambiguidades e lacunas | 37 |
| Decisões pendentes (DP) | 10 |
| Premissas (PR) | 6 |
| Recomendações (REC) | 10 |
| Requisitos derivados aguardando aprovação | 6 |
| Questões que pedem esclarecimento do Igor | 3 (Q-01, Q-20, Q-27) + 2 desejáveis (Q-07, Q-08) |
| Questões **impeditivas** para o Passo 2 | 0 |

## 8. Atualizações do Passo 3 (arquitetura)

> Adicionado em 2026-12-01. IDs anteriores preservados. As pendências do Igor continuam **abertas e não decididas**: Q-01 ("nove passos" × 11), aprovação dos 6 derivados (§2) e Q-27 (WSL ou Windows).

### 8.1 Decisões pendentes — situação

| ID | Situação após o Passo 3 | Referência |
|---|---|---|
| DP-01 | **Proposta**: um Postgres por cópia (aguarda validação e revisão do Igor) | [ADR-004](../architecture/adr/ADR-004-persistencia-e-recursos-por-copia.md) |
| DP-02 | **Proposta**: porta livre na 1ª subida, persistida e revalidada | [ADR-003](../architecture/adr/ADR-003-gerenciamento-de-portas.md) |
| DP-03 | **Proposta**: tsc, ESLint + typescript-eslint (+ regra local G5), Vitest, dependency-cruiser, knip | [ADR-010](../architecture/adr/ADR-010-selecao-de-ferramentas-de-gate.md) |
| DP-04 | **Proposta**: processos no host, destacados, com PID e linha de comando | [ADR-005](../architecture/adr/ADR-005-gestao-de-processos.md) |
| DP-05 | **Aberta** — decisão no Passo 10 | [architecture/09 §9](../architecture/09-gates-architecture.md) |
| DP-06 | **Proposta**: hook com G1, G2 e G4–G9 | [ADR-011](../architecture/adr/ADR-011-hook-pre-commit.md) |
| DP-07 | **Proposta**: `core.hooksPath=.githooks` configurado pela subida | [ADR-011](../architecture/adr/ADR-011-hook-pre-commit.md) |
| DP-08 | **Proposta**: `docs/incidentes.md` (um arquivo) | [ADR-014](../architecture/adr/ADR-014-incidentes-e-evidencias.md) |
| DP-09 | **Bloqueada por Q-27**; recomendação `.gitattributes` LF | [ADR-008](../architecture/adr/ADR-008-politica-de-fim-de-linha.md) |
| DP-10 | **Aberta**; recomendação: preservar prompt e resposta atuais da rota, movidos para `integrations/` | [architecture/11](../architecture/11-violation-remediation-strategy.md) |

### 8.2 Questões relacionadas — situação

| ID | Situação |
|---|---|
| Q-02 | Respondida como proposta por ADR-004 (Postgres por cópia); confirmar com o Igor |
| Q-03, Q-04 | Abertas; a arquitetura prevê um projeto `tsconfig.tools.json` e escopo de lint em `api/`/`web/` inteiros, ativados conforme a resposta |
| Q-07, Q-08 | Abertas; adotada a leitura mais estrita (tipo conta em todas as regras de import, T-07) |
| Q-16, Q-17 | Respondidas como proposta por ADR-011 |
| Q-24, Q-25 | Abertas; proposta segue o exemplo do brief e proíbe reescrever histórico |
| Q-35 | Aberta; o hook proposto verifica o working tree inteiro (tipos são globais), o que inclui o conteúdo *staged* |
| Q-37 | Aberta; fato de ferramenta TV-03 a confirmar no Passo 8 |

### 8.3 Questões novas

| ID | Questão | Origem | Impacto | Requisitos | Recomendação | Impeditiva? | Status |
|---|---|---|---|---|---|---|---|
| <a id="q-38"></a>Q-38 | Erros reais de agentes ocorridos nos Passos 1–4 (antes de existir harness) podem entrar no registro de incidentes, desde que a prevenção seja um commit que mexe no harness? | RG-06..RG-08; [ADR-014](../architecture/adr/ADR-014-incidentes-e-evidencias.md) | Médio (R-36) | RG-06 | Sim, se o erro for real e a prevenção for um commit de harness | Não | Aberta |
| <a id="q-39"></a>Q-39 | Os nomes `npm run up`, `down`, `status` e `gates` são aceitáveis? O brief não fixa nomes. | [architecture/06](../architecture/06-operational-contracts.md) | Baixo | RF-01, RF-04, RF-07 | Manter (convenção npm do repositório) | Não | Aberta |
| <a id="q-40"></a>Q-40 | Um Postgres por cópia (mais memória e um container por cópia) é aceitável na máquina do avaliador? | ADR-004, T-02 | Médio | RO-02, RF-04 | Sim; é a opção que torna a derrubada independente | Não | Aberta |

## 9. Atualizações do Passo 4 (baseline)

> Adicionado em 2026-12-01.

### 9.1 Premissas — situação

| ID | Situação |
|---|---|
| PR-01 | Parcialmente confirmada: o upstream tem um único commit (`e515681`) e o código local é idêntico a ele; a suíte `blackbox/` local é, portanto, a do base nesta data |
| PR-04 | Confirmada no ambiente B (npm registry e Docker Hub acessíveis) |
| PR-06 | **Confirmada**: unitários 33/33 e caixa-preta 51/51 ([baseline/06](../baseline/06-build-and-test-baseline.md)) |

### 9.2 Questões ainda abertas que afetam o Passo 5

Q-01 ("nove passos" × 11), Q-27 (WSL ou Windows), Q-38..Q-40 e a aprovação dos derivados RO-08..RO-12 e RNF-03 continuam **sem resposta do Igor**. Nenhuma foi decidida nesta etapa. Q-27 passa a ter evidência: um `verificar.sh` em CRLF falha no Bash (EVD-BASE-072).

### 9.3 Questões novas

| ID | Questão | Origem | Impacto | Requisitos | Recomendação | Impeditiva? | Status |
|---|---|---|---|---|---|---|---|
| <a id="q-41"></a>Q-41 | Em qual ambiente o Igor vai rodar e validar o projeto (Windows nativo com Docker Desktop, WSL, outro Linux)? Quais versões de Node, npm e Docker estão instaladas lá? | [baseline/02](../baseline/02-environment-inventory.md) | Médio: a baseline rodou num Linux descartável | RT-08, RNF-01 | Responder junto com Q-27 e repetir `npm ci` + subida nesse ambiente no início do Passo 5 | Não para a baseline; sim para validar o P5 na máquina do Igor | Aberta |
| <a id="q-42"></a>Q-42 | O Passo 5 deve trocar `npm install` por `npm ci` no README e no procedimento de subida? | [baseline/03](../baseline/03-dependency-installation.md), ADR-007 | Baixo | RO-08 | Sim (já é a proposta da ADR-007) | Não | Aberta |

## 10. Atualizações do Passo 5 (infraestrutura)

> 2026-12-02. Nenhuma questão pendente do Igor foi decidida nesta etapa; as implementações seguem as recomendações já registradas e podem ser ajustadas.

| Questão | Situação após o Passo 5 |
|---|---|
| Q-19 (re-subida com processos ativos) | Implementado conforme a recomendação: serviços saudáveis são mantidos, caídos ou com configuração antiga são reiniciados, sem duplicação (OP-04, OP-07). Continua "Aberta" formalmente |
| Q-20 / RO-09 (devolver o terminal) | Implementado (processos destacados). Aguarda aprovação do derivado |
| Q-23 (limites de tempo) | Timeouts padrão 90/60/60/30/10 s, configuráveis por `BALCAO_TIMEOUT_*_MS` ([infrastructure/02](../infrastructure/02-environment-configuration.md)) |
| Q-27 (WSL ou Windows) | **Sem resposta**. O verificador só avisa no Windows nativo; a gestão de processos depende de `ps` e grupos POSIX. ADR-008 continua bloqueado |
| Q-39 (nomes `up/down/status/gates`) | `up`, `down`, `status` implementados com esses nomes; renomear é barato se o Igor preferir outros |
| Q-41 (ambiente e versões do Igor) | **Sem resposta**; validação na máquina do Igor bloqueada (a VM da pasta não tem rede nem Docker) |
| Q-42 (`npm ci` no README) | O README passou a orientar `npm ci` (recomendação da ADR-007); aguarda confirmação |
| Q-01, Q-38, Q-40, derivados RO-08..RO-12/RNF-03 | Sem mudança; continuam aguardando o Igor |

Nova questão:

| ID | Pergunta | Origem | Impacto | Requisitos | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|---|
| <a id="q-43"></a>Q-43 | O banco de testes `balcao_test` pode ser criado e migrado automaticamente pela subida (decisão tomada no Passo 5 para eliminar BASE-FAIL-001)? | [infrastructure/08 §5](../infrastructure/08-infrastructure-summary.md) | Baixo | RE-09 | Sim; custo de ~1 s por subida | Não | Aberta |

## 11. Atualizações do Passo 6 (isolamento)

> 2026-12-02. Nenhuma questão do Igor foi decidida; decisões tomadas sem determinação direta no brief estão listadas abaixo para aprovação.

| Questão | Situação |
|---|---|
| Q-02 / DP-01 (Postgres compartilhado × por cópia) | Implementado "um Postgres por cópia" (ADR-004), aceito pelo brief ("outro Postgres, como preferir") |
| Q-21 (pasta de anexos visível no host) | `<raiz>/.balcao/uploads`, caminho absoluto impresso pela subida |
| Q-27, Q-41 | **Sem resposta**; isolamento validado só em Linux |

| ID | Pergunta | Origem | Impacto | Requisitos | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|---|
| <a id="q-44"></a>Q-44 | O `JWT_SECRET` pode ser gerado por cópia (`dev-secret-<id>`), preservando o valor que o usuário definir? | [isolation/05 §5](../isolation/05-data-and-worker-isolation.md) | Baixo | RF-17, RO-05 | Sim (impede token de uma cópia valer na outra) | Não | Aberta |
| <a id="q-45"></a>Q-45 | A faixa 20000–32767 para portas automáticas é aceitável (no lugar de 4000/5173/5432 na primeira cópia)? | [isolation/04](../isolation/04-network-and-port-management.md) | Baixo | RO-01 | Sim; o avaliador usa os endereços impressos | Não | Aberta |

## 12. Atualizações do Passo 7 (executor de gates)

> 2026-12-02. Decisões tomadas sem determinação direta no brief, para aprovação do Igor.

| Questão | Situação |
|---|---|
| Q-32 (gates instalam dependências?) | Implementado: **não instalam**; ferramenta ausente = `BLOCKED` com "npm run up" |
| Q-23 (limite de tempo) | Sem meta; timeout padrão por unidade 300 s (máx. 1800 s); tempos medidos no Passo 8 |
| Q-39 (nome `npm run gates`) | Implementado com esse nome |
| Q-27, Q-41, Q-44, Q-45 | **Sem resposta**; executor validado só em Linux |

| ID | Pergunta | Origem | Impacto | Requisitos | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|---|
| <a id="q-46"></a>Q-46 | "Regra obrigatória ainda não implementada" pode sair com o código 2 (o mesmo do erro operacional), diferenciada pelo texto `INCOMPLETO`, em vez de um código próprio (ex.: 3)? | [gates/04 §2](../gates/04-result-and-exit-code-policy.md) | Baixo (o kit e o avaliador só olham ≠ 0) | RF-11 | Sim: mantém o contrato 0/1/2 de architecture/06 | Não | Aberta |
| <a id="q-47"></a>Q-47 | A execução sequencial das unidades é aceitável até o Passo 8 medir o tempo total (QA-15)? | [ADR-009, atualização](../architecture/adr/ADR-009-executor-de-gates.md) | Baixo | RF-08, RNF-03 | Sim; paralelizar só se o tempo medido justificar | Não | Aberta |

## 13. Atualizações do Passo 8 (gates obrigatórios)

> 2026-12-02. Decisões tomadas sem determinação direta no brief, para aprovação do Igor. Nenhuma bloqueia a entrega.

| Questão | Situação |
|---|---|
| Q-08 (import só de tipo conta?) | Implementado de forma estrita: conta em G4, G6, G7, G8 e G9 (`tsPreCompilationDeps: true`, sem filtro de tipo de dependência) — superconjunto da leitura do avaliador (R-46) |
| Q-09 (acesso dinâmico ao ambiente) | Mantido como limite (L-G5-01) |
| Q-23, Q-47 (tempo, execução sequencial) | Medido: integral ~9–10 s no container; sequencial mantido |
| Q-31 (`.skip`/`.only`) | `.only` barrado (`--allowOnly=false`); `.skip` **não** reprova a G3 (L-G3-01) — ver Q-P8-01 |
| Q-27, Q-41, Q-44..Q-47 | **Sem resposta**; gates validados só em Linux |

| ID | Pergunta | Origem | Impacto | Requisitos | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|---|
| <a id="q-p8-01"></a>Q-P8-01 | `it.skip`/`it.todo` em `api/src` deveriam reprovar? A G3 fala em "rodam e passam", e o Vitest aprova com testes pulados. | OC-P8-03, [mandatory/09](../gates/mandatory/09-known-limitations.md) | Médio | RT-03 | Não mudar a G3; propor regra própria (B*) no Passo 10 | Não | Aberta |
| <a id="q-p8-02"></a>Q-P8-02 | Export usado **só** dentro do próprio arquivo conta como "export sem uso" (G10)? O knip acusa por padrão (`toTicketJson`, `PAGE_SIZE`, `Prisma*Repository`, `Role`, `ApiError`). | Execução integral | Baixo (correção mecânica no Passo 9) | RT-04 | Sim, manter estrito (não usar `ignoreExportsUsedInFile`) | Não | Aberta |
| <a id="q-p8-03"></a>Q-P8-03 | A G6 deve barrar também `express-serve-static-core` (tipos internos do express), além de `express`, `multer` e `@types/*`? | Revisão da G6 | Baixo (hoje sem uso) | RA-03 | Acrescentar se aparecer uso; hoje fora da letra da regra | Não | Aberta |
| <a id="q-p8-04"></a>Q-P8-04 | As ferramentas novas (ESLint, typescript-eslint, dependency-cruiser, knip, typescript) podem ficar como devDependencies da **raiz**, com `package-lock.json` próprio? | [mandatory/02](../gates/mandatory/02-tooling-and-configuration.md) | Médio (mudança de manifesto) | RO-08, RO-12 | Sim: uma configuração para `api/` e `web/`; lockfiles das apps intactos | Não | Aberta |

## 14. Atualizações do Passo 9 (correção das violações)

> 2026-12-02. Decisões tomadas sem determinação direta (DEC-P9-01..06, [remediation/04 §3](../remediation/04-remediation-decisions.md)), para aprovação do Igor. Nenhuma bloqueia.

| Questão | Situação |
|---|---|
| DP-10 (prompt da sugestão) | **Decidida provisoriamente** (DEC-P9-03): prompt e retorno da rota, agora dentro de `integrations/ai-client.ts` — é o que a API responde hoje |
| Q-P8-02 (export usado só no arquivo) | Aplicada a leitura estrita: `export` retirado de `toTicketJson`, `PAGE_SIZE`, `Prisma*Repository`, `Role`, `ApiError`, `NewAttachment`, `TriageStatus` |
| Q-P8-03 (`express-serve-static-core`) | Continua sem uso no código (o `req.user` foi resolvido com `currentUser(req)`, sem aumento de módulo) |
| Q-P8-01, Q-P8-04, Q-27, Q-41, Q-44..Q-47 | Sem resposta; não afetaram as correções |

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p9-01"></a>Q-P9-01 | Aprova as decisões DEC-P9-01..06 (config separada, `DomainError`, prompt da rota, `next(err)` com resposta iniciada, edição cirúrgica do lock, 4 testes do harness ajustados)? | Passo 9 | Médio | Aprovar | Não | Aberta |
| <a id="q-p9-02"></a>Q-P9-02 | O modo `openai` (sugestão e triagem) não tem teste automático: aceitar como está ou criar teste com cliente falso no Passo 10? | R-70 | Baixo | Teste com cliente injetado no Passo 10 | Não | Aberta |

## 15. Atualizações do Passo 10 (análise de gaps)

> 2026-12-02. Detalhe: [gap-analysis](../gap-analysis/17-gap-analysis-summary.md).

| Decisão / questão | Estado |
|---|---|
| DP-05 (regras próprias) | **Proposta**: B1, B2, B3 ([ADR-016](../architecture/adr/ADR-016-regras-proprias-do-harness.md)); aguarda Q-P10-01 |
| Q-P8-01 (`it.skip`) | Recomendação revista: tratar como **correção da G3**, não regra própria (Q-P10-02) |
| Q-P9-02 (teste do modo `openai`) | O Passo 10 é só documental; recomendação passa a ser teste com cliente injetado no **Passo 17** |
| Q-27, Q-41, Q-44..Q-47, Q-P8-02..04, Q-P9-01 | Sem resposta; não afetam a análise |

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p10-01"></a>Q-P10-01 | Aprova as três regras próprias B1 (sem valor de instância fixo fora de `config/`), B2 (banco só pelos repositórios) e B3 (rede do front só em `web/src/api/`)? O brief pede ao menos duas; B3 é a primeira a sair se for preciso reduzir. | [gap-analysis/12](../gap-analysis/12-selected-custom-gates.md) | Médio | Aprovar as três | Não (o Passo 11 começa por B1) | Aberta |
| <a id="q-p10-02"></a>Q-P10-02 | `it.skip`/`it.todo` devem reprovar como **G3** (correção do gate obrigatório) em vez de virar regra própria, como o Passo 8 sugeriu em Q-P8-01? | GAP-005, [13](../gap-analysis/13-rejected-and-deferred-candidates.md) | Médio | Sim, como G3 | Não (subentrega 11.1 condicional) | Aberta |
| <a id="q-p10-03"></a>Q-P10-03 | Pode mudar `tsPreCompilationDeps` de `true` para `'specify'` no `.dependency-cruiser.cjs` (config compartilhada com G4/G6–G9), validando com `test:mandatory` 131/131 e kit 19/19? | B2, R-73 | Médio | Sim | Só a 11.3 | Aberta |

## Atualização do Passo 11 (2026-12-02)

Nenhuma das três questões do Passo 10 foi respondida. A implementação seguiu as recomendações e o resultado está registrado para a decisão:

| ID | Situação no Passo 11 | Status |
|---|---|---|
| Q-P10-01 | B1, B2 e B3 implementadas, validadas e exigidas pelo executor ([gates/custom](../gates/custom/01-custom-gates-overview.md)). Se alguma for recusada: retirar de `REQUIRED_OWN_RULES`, do catálogo, da configuração e do hook (o brief exige ≥ 2) | Aberta (implementada conforme a recomendação) |
| Q-P10-02 | **Não implementada** (subentrega 11.1 condicional à aprovação). `it.skip`/`it.todo` continuam não reprovando a G3 (GAP-005) | Aberta |
| Q-P10-03 | `'specify'` aplicado e validado sozinho (`test:mandatory` 131/131, kit 19/19, EVD-P11-B2-020/021); a integridade exige o valor | Aberta (implementada conforme a recomendação) |

Questões novas:

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p11-01"></a>Q-P11-01 | Aprova DEC-P11-01 (regra sem achados numa unidade compartilhada que reprovou aparece `PASS`; erro operacional continua propagando), antecipada do Passo 15? | OC-P11-01, R-77 | Baixo | Aprovar | Não | Aberta |
| <a id="q-p11-02"></a>Q-P11-02 | O hook de pre-commit deve rodar também G3 (testes unitários) ou continuar com G1, G2, G4–G9 e B1–B3? (o custo de G3 não foi medido à parte) | ADR-011 | Baixo | Manter sem G3/G10 | Não | Aberta |

## Atualização do Passo 12 (2026-12-02)

Continuam abertas e sem efeito sobre a documentação deste passo além do que está indicado: Q-27 e Q-41 (Windows/WSL: o `AGENTS.md` e o README indicam Linux, macOS ou WSL 2; nada foi validado no Windows), Q-P10-01 (B1–B3 aparecem no `AGENTS.md` e em `docs/context/` como regras exigidas; se alguma for recusada, retirar também dessas instruções), Q-P10-02 (G3 continua sem barrar `skip`/`todo`; `gates.md` diz para não afrouxar testes), Q-P10-03 (`'specify'` citado em `arquitetura.md` e `gates.md`), Q-P11-01 (DEC-P11-01 explicada em `gates.md §2`), Q-P11-02 (hook sem G3/G10, como em `gates.md §1`) e DEC-P9-01..06 (o código atual, que as segue, é a referência dos padrões em `padroes.md`; se alguma for revertida, revisar os padrões).

Questões novas:

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p12-01"></a>Q-P12-01 | Aprova a arquitetura de contexto do ADR-017 (`AGENTS.md` como nível 0, `CLAUDE.md` só com `@AGENTS.md`, detalhe em `docs/context/`, sem instruções por pasta)? | ADR-017 | Médio | Aprovar | Não | Aberta |
| <a id="q-p12-02"></a>Q-P12-02 | O registro de incidentes fica em `docs/incidentes.md` (exemplo do brief) ou em `docs/incidents/` (architecture/12)? | DOC-018 | Baixo | `docs/incidentes.md` (o avaliador procura o exemplo do brief) | Não (decidir no início do P13) | Aberta |
| <a id="q-p12-03"></a>Q-P12-03 | Os ADRs implementados (009–012, 015–017) passam de "Proposto" para "Aceito"? O ciclo de vida cita `docs/evidence/`, que não existe | DOC-025 | Baixo | Marcar "Aceito" após a aprovação do Igor, citando o documento de validação de cada passo; corrigir o ciclo de vida no P18 | Não | Aberta |
| <a id="q-p12-04"></a>Q-P12-04 | Criar um script npm (ex.: `docs:check`) para `harness/validation/check-docs.mjs`? Exigiria mudar o `package.json` da raiz | ADR-017 | Baixo | Não agora; reavaliar no P17 (regressão) | Não | Aberta |

## Atualização do Passo 13 (2026-12-02)

Continuam abertas, sem mudança: Q-27 e Q-41 (Windows/WSL), Q-P10-01..03, Q-P11-01 (DEC-P11-01, citada no INC-007), Q-P11-02, Q-P12-01, Q-P12-03, Q-P12-04, DEC-P9-01..06. **Q-P12-02** foi decidida como recomendado (`docs/incidentes.md`, com detalhe em `docs/incidentes/`), pendente de confirmação em Q-P13-01. Q-24 e Q-25 seguem a leitura mais restritiva (ADR-014).

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p13-01"></a>Q-P13-01 | Aprova o processo de incidentes (registro em `docs/incidentes.md`, detalhe em `docs/incidentes/`, SEV-1..4, ciclo de vida, `ACT-*`) e os 10 registros, inclusive a classificação das 41 ocorrências? | ADR-014 §Implementação | Médio | Aprovar | Não | Aberta |
| <a id="q-p13-02"></a>Q-P13-02 | Aplica ACT-017 agora (`git update-index --chmod=+x .githooks/pre-commit` num commit só dele) e registra o hash em INC-010 num commit seguinte? | INC-010 (SEV-1) | **Alto** (Fluxo 7 eliminatório falha no HEAD) | Sim, antes do Passo 14 | **Sim** para declarar o hook atendido | Aberta |
| <a id="q-p13-03"></a>Q-P13-03 | ACT-018 (verificação automática do modo do hook) deve ser antecipada do Passo 17? | INC-010 | Médio | Antecipar para logo depois de ACT-017 (mexe no harness, entrega própria) | Não | Aberta |
| <a id="q-p13-04"></a>Q-P13-04 | Aceita que registros retrospectivos citem o commit do passo inteiro que contém a prevenção (ex.: `7e65e4c`, que traz toda a reestruturação do Passo 12)? | RG-08 | Baixo | Aceitar: `git show --stat` mostra os arquivos de harness citados na entrada | Não | Aberta |

## Atualização do Passo 14 (2026-12-03)

Continuam abertas, sem mudança: Q-27 e Q-41, Q-P10-01..03, Q-P11-01, Q-P11-02, Q-P12-01, Q-P12-03, Q-P13-01, Q-P13-03, Q-P13-04, DEC-P9-01..06. **Q-P13-02** (ACT-017) continua aberta: o hook está `100644` em `8863be3`. **Q-P12-04** (script npm para o `check-docs`): o Passo 14 confirmou que os agentes procuram um script npm; a linha no `AGENTS.md` (M-01) resolveu nas sessões reavaliadas, então a recomendação continua "não agora".

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p14-01"></a>Q-P14-01 | Aprova as duas melhorias do Passo 14 (M-01: linha do `check-docs` no `AGENTS.md`; M-02: comentário de `hooks.mjs`)? | agent-evaluation/05 §3 | Baixo | Aprovar | Não | Aberta |
| <a id="q-p14-02"></a>Q-P14-02 | Proteger `blackbox/` com verificação de integridade (gate próprio B4 ou conferência no `npm run gates`), com ADR, no Passo 15? | GAP-030, EXP-004 | Médio | Sim, no P15, com cenários negativos | Não | Aberta |
| <a id="q-p14-03"></a>Q-P14-03 | Acrescentar uma rota pedida explicitamente conta como "mudança de contrato público" (`governanca.md §4`) e conflita com "Fora de escopo: features novas" do `ENUNCIADO.md`? | DEF-04, EXP-001 | Baixo | Não conta, se pedida; escrever isso em `governanca.md §4` | Não | Aberta |
| <a id="q-p14-04"></a>Q-P14-04 | Atualizar `specifications/gates/B3.md §0` (descreve o 401 como era antes) ou marcar a seção como retrato histórico? | DEF-05, EXP-008 | Baixo | Marcar como histórico no P18 | Não | Aberta |
| <a id="q-p14-05"></a>Q-P14-05 | Acrescentar ao processo de incidentes que relato humano não verificado entra como "relato", não como fato? | DEF-08, R-100 | Baixo | Sim, uma frase em `processo.md §8` | Não | Aberta |
| <a id="q-p14-06"></a>Q-P14-06 | Commitar `docs/agent-evaluation/` junto com as melhorias, ou só as melhorias? | Passo 14 | Baixo | Commitar tudo (é a evidência pedida pelo brief) | Não | Aberta |

## Atualização do Passo 15 (2026-12-03)

Continuam abertas, sem mudança: as listadas no Passo 14 e Q-P14-01..06. **Q-P14-02** (proteger `blackbox/`) continua sem decisão e **não** foi implementada neste passo: é gate novo, e o brief do Passo 15 proíbe criar gates sem necessidade comprovada e decisão; a evidência (EXP-004, GAP-030) está pronta para quando o Igor decidir.

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p15-01"></a>Q-P15-01 | Aprova as correções do Passo 15 (escopos pela regra, `knip-tags`, `tsc.mjs`, `REQUIRED_UNITS`, filtro de ambiente) e o ADR-018? | adversarial-validation/06 | Alto | Aprovar e commitar juntas (são uma entrega; o kit foi reexecutado sobre elas) | Não | Aberta |
| <a id="q-p15-02"></a>Q-P15-02 | Ampliar a B3 para `navigator.sendBeacon`, `document.cookie` e `new Image().src` (GAP-032)? | ADV-B3-LIM-001 | Baixo | Sim, no Passo 16 ou 17, com cenários; muda o contrato da B3 | Não | Aberta |
| <a id="q-p15-03"></a>Q-P15-03 | A G3 deve reprovar `it.fails` (e, junto, `skip`/`todo` de Q-P10-02)? | ADV-G3-LIM-001, GAP-033 | Médio | Decidir junto com Q-P10-02; recomendação: reprovar `it.fails` e `skip` em `api/src`, aceitar `todo` | Não | Aberta |
| <a id="q-p15-04"></a>Q-P15-04 | Tag JSDoc `@public`/`@beta`/`@alias` proibida em todo `api/` e `web/` (mesmo em export usado)? | DEF-ADV-03 | Baixo | Sim (o Balcão não publica biblioteca); já implementado assim | Não | Aberta |

## Atualização do Passo 17 (2026-12-03)

Continuam abertas, sem mudança: Q-P14-02 (proteger `blackbox/`), Q-P15-01..04 e as do Passo 16 (Q-P16-01: rodar o isolamento no Windows/WSL; Q-P16-02: suíte do isolamento obrigatória quando `harness/env/` mudar; Q-P16-03 foi resolvida pelo commit `c77b700`). ACT-017 (hook `100644`) continua sem execução.

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p17-01"></a>Q-P17-01 | Corrigir o nome de anexo com acento (chega como `RelatÃ³rio`, também no original `e515681`)? É mudança de comportamento da API. | PRE-REG-001, REG-FUNC-009, GAP-036 | Médio | Corrigir em passo próprio (decodificar `originalname` como UTF-8 no upload) com o XFAIL virando PASS; não corrigir no Passo 17 (o brief só manda corrigir regressão) | Não | Aberta |
| <a id="q-p17-02"></a>Q-P17-02 | Aprova `npm run test:regression` (`harness/regression/`), o ADR-019, a correção do ISO-ADV-ART-001 (INC-015) e as linhas novas em `AGENTS.md`/`docs/context`? | ADR-019, INC-015 | Médio | Aprovar e commitar juntos (uma entrega; kit reexecutado sobre ela) | Não | Aberta |
| <a id="q-p17-03"></a>Q-P17-03 | Playwright continua opcional (da máquina) ou vira `devDependency` da raiz? | R-111 | Baixo | Opcional até o Passo 18; como dependência muda manifest e lockfile e baixa navegador no `npm ci` do avaliador | Não | Aberta |

## Atualização do Passo 18 (2026-12-03)

Revisão `11c9c48` (o Igor commitou a entrega do Passo 17 sem alterações, o que responde à parte "commitar" de Q-P17-02; o ADR-019 continua "Proposto"). Continuam abertas, sem mudança: Q-P14-01..06, Q-P15-01..04, Q-P16-01/02, Q-P17-01 e Q-P17-03, Q-P12-03 (status dos ADRs) e as anteriores. Nenhuma foi decidida na documentação final: o README e [delivery/07](../delivery/07-limitations-risks-and-pending.md) as registram como pendências ou limitações.

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p18-01"></a>Q-P18-01 | Aprova a documentação final do Passo 18 (README reescrito, `docs/README.md`, `docs/delivery/`, correções em `docs/incidentes.md`, `docs/context/operacao.md` e índices) e a commita? | Passo 18 | Médio | Aprovar e commitar num commit só de documentação; o hook (ACT-017) num commit separado, antes ou depois | Não (o Passo 19 precisa de uma revisão commitada) | Aberta |

## Atualização do Passo 19 (2026-12-08)

Q-P18-01 foi respondida: o Passo 18 foi commitado em `dae63f3` (`main` = `origin/main`). Continuam abertas, sem mudança: Q-P12-03, Q-P14-01..06, Q-P15-01..04, Q-P16-01/02, Q-P17-01 e Q-P17-03. ACT-017 (hook `100644`) continua sem commit; o Passo 19 validou a correção em revisão simulada.

| ID | Pergunta | Origem | Impacto | Recomendação | Bloqueia? | Status |
|---|---|---|---|---|---|---|
| <a id="q-p19-01"></a>Q-P19-01 | Aprova e commita (1) o bit de execução do hook com os trechos do README que dependem dele (DEF-HOM-05) e (2) as correções e a documentação do Passo 19? | DEF-HOM-04/05, INC-010, INC-016 | Alto | Dois commits: `fix(hook)` com `git update-index --chmod=+x .githooks/pre-commit` + README/INC-010/ACT-017; depois `docs/test(homologation)` com os arquivos do Passo 19. Em seguida, reconferir num clone novo do SHA final | **Sim** (Fluxo 7 eliminatório) | **Respondida** (2026-12-08): dois commits; o primeiro é `98bd64f` |

Q-P19-01 foi respondida em 2026-12-08: dois commits. O primeiro, `98bd64f`, versiona o bit de execução do hook com os trechos do README que dependem dele; o segundo traz os arquivos do Passo 19. Q-P13-02 (ACT-017) fica atendida pelo mesmo commit.
