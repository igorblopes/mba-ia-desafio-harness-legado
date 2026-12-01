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
