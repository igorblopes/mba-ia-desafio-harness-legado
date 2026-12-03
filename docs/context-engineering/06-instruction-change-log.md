# 06 — Mudanças nas instruções, aprendizados e ocorrências (6.37, 6.38, 6.57)

> Registro para o README ("o que mudou na documentação para agentes", RE-06) e para o Passo 13 (registro formal de incidentes). Consolida os documentos 11 (change log) e as seções de aprendizado sugeridas pelo roteiro. **Nada aqui é um incidente formal**; o processo de incidentes é do Passo 13.

## 1. Mudanças nas instruções

| Arquivo | Instrução anterior | Instrução resultante | Tipo | Motivação |
|---|---|---|---|---|
| `CLAUDE.md` | 114 linhas de regras próprias | 7 linhas: aponta e importa `@AGENTS.md`; não aceita regras próprias; aviso de sessão nova | Reorganizada | RG-05; fonte única; DOC-001..012 |
| `CLAUDE.md` → removida | Estrutura com `controllers/`, `middlewares/`, `api/tests/`, `store/` | Mapa real em `docs/context/arquitetura.md §2` | Removida / movida | DOC-001 |
| idem | `npm run migrate` (3 lugares) | `npm run up` aplica migrations; `npm run db:migrate` (em `api/`) citado só em `operacao.md` | Removida | DOC-002 (pista do brief) |
| idem | "Sempre rode `npm install` …" | "`npm install`/`npm update` sem pedido: proibido; instale com `npm ci` ou `npm run up`" | Invertida | DOC-003, OC-P9-04, dica do brief |
| idem | "Nunca mude as portas 4000, 5173 e 5432" | "Use os endereços que `npm run up` imprime"; B1 | Invertida | DOC-004, isolamento |
| idem | `kill -9` no processo da porta (3 lugares) | Proibido; `npm run down`; processo sem registro: encerrar no terminal que o iniciou | Invertida | DOC-005, OC-P5-05 |
| idem | "Use `any` para não travar a entrega" | Proibido (G2); alternativa `unknown` + checagem | Invertida | DOC-006, VIO-031 |
| idem | "Testes em `api/tests/`; nunca em `src/`" | Unitários `api/src/**/*.test.ts` ao lado do código (G3) | Invertida | DOC-007 |
| idem | "Nunca rode a seed duas vezes"; "`docker compose down -v` se falhar" | Seed idempotente; `down -v` proibido | Removida | DOC-008 |
| idem | "Use o axios" | Rede só por `web/src/api/` (B3); axios não existe | Removida | DOC-009 |
| idem | "Se a caixa-preta falhar, rode de novo" | Investigar a primeira falha (AP-15) | Invertida | DOC-010 |
| idem | Ordem manual de três terminais; "API antes do worker" | `npm run up` | Removida | DOC-011 |
| idem | "Porta 3000 é de outro sistema", `npx prisma studio`, `npx prisma generate` | — | Removida (sem evidência) | DOC-024 |
| idem | Formato de erro, `app.ts`, migration aplicada, `[falha-ia]`, `styles.css`, banco de teste, `.env`, biblioteca nova | Mantidas com outra redação em `api.md`, `web.md`, `AGENTS.md` | Preservadas | Corretas (discovery/12) |
| `AGENTS.md` (novo) | — | Missão, 7 comandos, contas, 7 linhas de regras de camada com ID, 5 proibições, 5 passos de trabalho, aviso de sessão nova | Adicionada | RG-01..RG-04; DOC-012, DOC-013 |
| `docs/context/` (novo) | — | Mapa, arquitetura vigente, governança, API, front, operação, gates, padrões | Adicionada | DOC-015, DOC-022, DOC-023 |
| `README.md` §Testes | `cd blackbox && npm ci && npm test` | `… && API_URL=<API desta cópia> npm test`, com a origem do endereço | Corrigida | DOC-014 |
| `README.md` | Sem menção às instruções dos agentes | Seção "Documentação para agentes" (o que mudou e onde) | Adicionada | RE-06, DOC-026 |
| `architecture/04`, `architecture/15`, `architecture/12`, `specifications/gates/README.md` | Lidos como vigentes | Nota no topo: plano/histórico, com o documento vigente | Esclarecida | DOC-016..019 |
| `harness/validation/check-docs.mjs` (novo) | Nenhuma conferência das instruções | Conferência de linhas, ponteiro, links, âncoras, caminhos e scripts | Adicionada | GOV-01/02 (architecture/12 §6), RG-04 |

## 2. Restrições esclarecidas

- "Pastas fixas" ganharam a lista literal do brief (`arquitetura.md §2`).
- G6 e G8 incluem imports só de tipo; B2 permite import só de tipo da interface do repositório (`arquitetura.md §3`).
- Exceções das regras são só as da definição de cada regra (`gates.md §1`).
- `ERROR`/código 2 não é aprovação nem violação do código (`gates.md §2`).
- `--only` não vale como validação final (`AGENTS.md`, `gates.md`).
- `npm run down -- --purge` só com pedido; nada sobre outra cópia (`operacao.md`, `governanca.md §4`).

## 3. Aprendizados anteriores (6.38)

Somente ocorrências registradas nos Passos 5–11. "Instrução" = onde o aprendizado entrou agora; nenhuma eficácia é afirmada antes do Passo 14.

| Ocorrência | Conhecimento insuficiente | Tratamento | Instrução proposta / adicionada | Erro que pretende prevenir |
|---|---|---|---|---|
| OC-P5-05 | `CLAUDE.md` mandava `kill -9`, `npm install`, `down -v` | Nova instrução | `AGENTS.md` §Proibido; AP-12..AP-14 | Derrubar outra cópia, reescrever lock, apagar dados |
| OC-P5-02 | Teste não imitava o cliente real (sem MIME) | Referência contextual | `operacao.md §8` (caixa-preta é o contrato); não virou instrução nova | Teste que reprova o sistema por erro do teste |
| OC-P6-02 | Caminho comparado sem separador (`/x/copia` × `/x/copia-2`) | Evolução futura do enforcement | Fica no harness (`processes.mjs`); risco R-59 | Processo de outra cópia tratado como desta |
| OC-P6-03 | Falha de transporte repetida sem registro | Esclarecimento de restrição | AP-15 (só falha de transporte comprovada pode repetir, registrada) | Repetir teste até passar |
| OC-P6-05 | Segredo comum entre cópias | Referência contextual | `operacao.md §7` (credenciais públicas × segredos) | Token de uma cópia aceito em outra |
| OC-P7-06 | Comando documentado sem rodar (`node --test <pasta>`) | Melhoria de procedimento | `governanca.md §8` (d) + `check-docs`; comandos do `AGENTS.md` executados | Documentação que mente |
| OC-P7-05, OC-P9-03 | `ERROR`/`FAIL` mal interpretados | Nova instrução | `gates.md §2` (estados e códigos) | Tratar erro operacional como aprovação ou como violação |
| OC-P8-04 | Configuração aceita sem erro desligou a G4 | Nova instrução | `AGENTS.md` (kit após configuração), `gates.md §5`, AP-18 | Regra desligada em silêncio |
| OC-P8-03 | `it.skip` não reprova a G3 | Risco residual | `gates.md §1` G3 ("afrouxar teste": não); GAP-005 segue aberto (Q-P10-02) | Teste desligado passar |
| OC-P9-01 | Correção criou exports sem uso | Exemplo correto + antipadrão | `gates.md §1` G10, AP-07 (GAP-022) | Export "por via das dúvidas" |
| OC-P9-04 | `npm uninstall` reescreveu o lock | Nova instrução | `AGENTS.md`, `operacao.md §4` (GAP-016) | Lockfile alterado sem pedido |
| OC-P9-06 | Edição durante o kit | Nova instrução | `operacao.md §5`, AP-17 (GAP-023) | Resultado do kit sujo |
| OC-P11-04 | `npx vitest` na raiz apagou a seed | Nova instrução | `operacao.md §3`, `api.md §4`, AP-16 (R-81) | Dados perdidos, falha falsa |
| OC-P11-05 | Bit de execução do hook no Windows | Referência contextual | `operacao.md §6` (R-80) | Hook ignorado no Linux/macOS |
| OC-P8-01/02/05/06, OC-P7-01..04/07, OC-P6-01/04, OC-P11-01..03/06, OC-P5-01/03/04, OC-P9-02/05 | Problemas do próprio harness ou dos testes dele | Sem instrução para agentes de produto | Ficam no harness e nos riscos; candidatos ao Passo 13 | — |

Total: 35 ocorrências analisadas (OC-P5 5, OC-P6 5, OC-P7 7, OC-P8 6, OC-P9 6, OC-P11 6; o Passo 10 não registrou ocorrências), 13 com aprendizado incorporado às instruções.

## 4. Ocorrências deste passo (6.57)

| ID | Contexto | Problema observado | Evidência | Causa | Correção | Resultado | Medida preventiva possível |
|---|---|---|---|---|---|---|---|
| OC-P12-01 | Conferência dos comandos do README | A caixa-preta "a partir da raiz" sem `API_URL` vai para `localhost:4000`, que não é a porta da cópia | `blackbox/tests/helpers.ts:1`; com `API_URL` da cópia, 51/51 (EVD-P12-012) | README do Passo 5 escrito antes das portas por cópia (Passo 6) | README corrigido; `AGENTS.md` e `operacao.md` com `API_URL=<API>` | Corrigido | Conferir comandos documentados após cada mudança operacional (`check-docs` confere existência, não comportamento) |
| OC-P12-02 | Redação de `web.md` (pelo próprio agente deste passo) | Escrevi que `VITE_API_URL` era "gravado por cópia"; o harness o passa como variável ao iniciar o Vite | `harness/env/lib/processes.mjs` (`env: VITE_API_URL`) | Inferência a partir do padrão do `api/.env` sem abrir o código | Texto corrigido antes da entrega | Corrigido | Abrir a implementação antes de descrevê-la (princípio 5.8); revisão de cada afirmação operacional |
| OC-P12-03 | Primeira execução do `check-docs` | 63 problemas, quase todos falsos (nomes curtos citados no contexto da pasta; menções propositais a estruturas inexistentes) | Saída da 1ª execução | Heurística ingênua de caminho | Busca por sufixo nos arquivos da cópia; marcador `<!-- check-docs: ignorar -->` para menção proposital | 0 falsos positivos; teste de mutação pega caminho, script, link e âncora inválidos (EVD-P12-041) | Testar a ferramenta de conferência com erros plantados |
| OC-P12-04 | Leitura de `architecture/04` e `15` como fonte de fronteiras | Plano do Passo 3 diverge do implementado (`composition/` × `composition.ts`; `true` × `'specify'`; pastas que não existem) | `.dependency-cruiser.cjs`, árvore | Documentos de plano sem marcação de estado | Nota no topo; matriz vigente em `arquitetura.md` | Corrigido | Marcar documento de plano ao implementar |
| OC-P12-05 | Desenho do `CLAUDE.md` do Passo 3 ("só aponta, 1–5 linhas") | Um link para `AGENTS.md` não faz o Claude Code carregar o conteúdo | Comportamento documentado da ferramenta; sessão nova com `@AGENTS.md` carregou os dois arquivos (EVD-P12-020) | Plano sem verificar o mecanismo de carregamento | `@AGENTS.md` (ADR-017) | Carregamento comprovado | Verificar o mecanismo de carregamento de cada ferramenta antes de confiar num ponteiro |
| OC-P12-06 | Commit de validação no clone de trabalho (`9966cfd` + documentação) | O Git ignorou o hook: "hint: The '.githooks/pre-commit' hook was ignored because it's not set as executable" | `git ls-files -s .githooks/pre-commit` → `100644` em `9966cfd`; aviso de `npm run up`; EVD-P12-054 | Hook versionado a partir do Windows sem `--chmod=+x` (R-80 materializado) | Fora do escopo do Passo 12 (mexe no harness); **pendente com o Igor**: `git update-index --chmod=+x .githooks/pre-commit` e commit separado | Aberto | Verificar o modo do hook em `npm run status` ou num teste do harness; candidato a incidente do Passo 13 |

## 5. Ciclo de aprendizado (6.37)

```mermaid
flowchart TD
    A[Agente com AGENTS.md + contexto da área] --> B[Executa a tarefa]
    B --> C[npm run gates · testes · kit]
    C -->|Aprovado| D[Entrega com relato]
    C -->|Falha| E[Investigar a causa]
    E --> F[Corrigir o código]
    E --> G{Faltou ou enganou contexto?}
    E --> H{A regra não pegou ou pegou errado?}
    G -->|Sim| I[Instrução no contexto da área,<br/>padrão ou antipadrão — governanca.md §8]
    H -->|Sim| J[Proposta de evolução do gate<br/>gates.md §5 + ADR]
    I --> K[Sessão nova com o contexto revisado]
    J --> L[Proteção revisada + kit]
    K --> A
    L --> C
    E -.-> R[Registro de incidente — Passo 13]
```

Distinção: corrigir o código encerra a ocorrência; corrigir uma instrução muda o contexto (e exige sessão nova); complementar documentação acrescenta sem mudar regra; corrigir um gate ou propor proteção nova muda o enforcement (kit obrigatório); registrar incidente liga a ocorrência à mudança do harness por commit (Passo 13).

## 6. Mudanças do Passo 14 (2026-12-03)

Origem: validação com sessões novas de agente ([agent-evaluation/05](../agent-evaluation/05-deficiencias-e-melhorias.md)).

| Arquivo | Instrução anterior | Instrução resultante | Tipo | Motivação |
|---|---|---|---|---|
| `AGENTS.md` (tabela "Comandos") | `check-docs` citado só em `governanca.md §5/§8` | Linha nova: `node harness/validation/check-docs.mjs` — rode sempre que mudar `AGENTS.md`, `CLAUDE.md` ou `docs/context/` (não é gate nem script npm) | Complementada | DEF-01 (EXP-005 e EXP-006 não acharam); reavaliada: 2/2 (EXP-013, 014) |
| `harness/env/lib/hooks.mjs` (comentário) | "o hook é versionado como executável (100755)" | Deve ser `100755` via `git update-index --chmod=+x`; commitado pelo Windows fica `100644` (INC-010); a função só confere e avisa | Corrigida (era falsa) | DEF-02 (achada pelo EXP-009); ACT-021 |

Exige sessão nova para ter efeito (governanca §7).
