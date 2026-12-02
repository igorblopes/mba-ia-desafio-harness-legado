# 04 — Descoberta de contexto e eficiência (6.46, 6.49)

> Avaliação **estrutural e documental**: segue, para cada tarefa, o caminho que as instruções indicam e confere se ele existe e leva às restrições certas. Nenhuma tarefa foi executada e isto não prova como um agente novo se comporta (Passo 14). Consolida os documentos 08 e 09 sugeridos pelo roteiro.

## 1. Descoberta por tarefa (6.49)

| Tarefa | Contexto inicial (nível 0) | Contexto especializado | Restrições encontradas | Padrões / comandos | Verificação de conclusão | Lacunas | Status |
|---|---|---|---|---|---|---|---|
| Criar um endpoint | `AGENTS.md`: contrato da API, G4, G6, B2, G5 | Mapa → [api.md §3](../context/api.md#3-receitas) (receita "endpoint novo"), [arquitetura.md §4](../context/arquitetura.md#4-onde-colocar-cada-coisa) | Endpoint novo muda a API (só com pedido); rota não importa repositório; serviço sem express; repositório ligado na composição | P-01..P-06; `npm test`, `npm run gates`, caixa-preta | governanca.md §5 linha "Rota" + §6 | Nenhum teste automatizado cobre rota **nova** (a caixa-preta é a do repositório base) | Localizado |
| Mudar um componente do front | `AGENTS.md`: G8, B3, G5, B1 | Mapa → [web.md](../context/web.md) | Sem `fetch`/`localStorage` fora de `web/src/api/`; tipo próprio | P-09, P-10; `npm run gates` | governanca.md §5 "Front" | Front sem testes automatizados; validação visual manual | Localizado (com limitação conhecida) |
| Mudar o worker | `AGENTS.md`: worker separado, B2 | Mapa → [api.md §3](../context/api.md#3-receitas) ("mudança no worker") | Banco só por `triageRepository`; encerramento gracioso; `[falha-ia]` | P-03, P-04; `npm run up` + `npm run status` + log do worker | governanca.md §5 "Worker" | Sem teste unitário do worker (só caixa-preta `triage.test.ts`) | Localizado |
| Mudar configuração operacional (porta, variável, `.env`) | `AGENTS.md`: comandos, G5, B1, proibições de processos | Mapa → [operacao.md](../context/operacao.md) §1–§3, [api.md](../context/api.md) "configuração nova" | Valor só em `config/`; chaves gerenciadas do `.env`; não fixar porta | P-07; `npm run test:env`, `npm run test:isolation` se mexer em `harness/env` | governanca.md §5 | Os testes de ambiente demoram e exigem Docker (documentado) | Localizado |
| Investigar falha `G4 api/src/http/x.ts` | `AGENTS.md`: G4 + passo 3 (`docs/specifications/gates/<ID>.md`) | [gates.md](../context/gates.md) §1 linha G4, §3 protocolo; [G4.md](../specifications/gates/G4.md) | Não suprimir, não mexer na configuração | AP-01; `npm run gates -- --only G4` e depois integral | gates.md §3 passos 5–7 | — | Localizado |
| Investigar falha `B2 api/src/jobs/x.ts` | `AGENTS.md`: B2 + passo 3 | gates.md §1 linha B2; [B2.md](../specifications/gates/B2.md) §0 e §7 | Job é raiz de composição, mas sem `@prisma/client` direto nem `repositories/prisma.ts` | AP-10, P-03, P-04 | idem | — | Localizado (uma sessão nova chegou ao mesmo caminho só com o nível 0, EVD-P12-020) |
| Introduzir dependência nova | `AGENTS.md`: `npm install` só com pedido; `npm ci` | Mapa → [operacao.md §4](../context/operacao.md#4-dependências-e-lockfiles); governanca.md §4 | Justificativa; pacote certo; lockfile só com o que foi pedido; G10; B3 lista clientes HTTP proibidos fora de `web/src/api/` | `git diff` do lock + `npm run gates` | governanca.md §5 "Dependência" | Não há instrução sobre qual versão do npm usar além de "a do Node 22" | Localizado |
| Mudar configuração de gate | `AGENTS.md`: proibido para o código passar; kit obrigatório | [gates.md §5](../context/gates.md#5-mudar-uma-ferramenta-de-gate-só-com-motivo-e-pedido) | Revisão + aprovação + `test:mandatory`/`test:custom` + kit | — | gates.md §5 | — | Localizado |

Contradições encontradas nos caminhos: nenhuma entre níveis 0–2. Entre nível 2 e documentos históricos: as conhecidas DOC-016/017/019 (com nota no topo de cada um).

## 2. Eficiência (6.46)

| Indicador | Antes (`9966cfd`) | Depois | Diferença | Método |
|---|---|---|---|---|
| Linhas do arquivo carregado na abertura | 114 (`CLAUDE.md`) | 54 (`CLAUDE.md` 7 + `AGENTS.md` 47) | −60 | `wc -l` |
| Palavras carregadas na abertura | 716 | 734 (63 + 671) | +18 | `wc -w` |
| Bytes carregados na abertura | 4 177 | 5 012 (404 + 4 608) | +835 | `wc -c` |
| Tokens carregados na abertura | ≈ 1 930 | ≈ 2 370 | ≈ +440 | Medido: diferença de tokens de entrada de uma sessão `claude -p` (Claude Code 2.1.334) numa pasta com só o arquivo de instruções × pasta vazia (EVD-P12-021). Inclui o cabeçalho que a ferramenta põe em volta de cada arquivo; o tokenizador é o do modelo da sessão, não exposto |
| Instruções falsas, nocivas ou contraditórias no nível 0 | 16 (7 falsas, 5 nocivas, 4 contraditórias; discovery/12) | 0 conhecidas | −16 | Auditoria + `check-docs` + execução dos comandos |
| Comandos citados no nível 0 que existem e funcionam | Parcial (`npm run migrate` e `npm test` na raiz falham) | 7 de 7 executados com sucesso | — | [05](05-documentation-validation.md) |
| Trechos de código/caminho entre crases no nível 0 | 45 | 88 | +43 | contagem |
| Links para detalhe a partir do nível 0 | 0 | 4 (3 destinos: mapa, padrões, governança) | +4 | contagem |
| Documentos a abrir por tarefa típica (§1) | Indefinido (sem índice) | 1–2 do nível 2 (+ 1 especificação em falha de gate) | — | §1 |
| Profundidade de navegação até o detalhe | — | 2 (`AGENTS.md` → mapa → contexto) ou 1 (links diretos do `AGENTS.md`) | — | estrutura |
| Definições duplicadas em documentos vigentes novos | — | 0 cópias de escopo/cenários das especificações; tabelas-resumo com uma linha por regra | — | revisão; DOC-021 continua para o README e documentos de etapa |
| Volume total de `docs/context/` | — | 8 arquivos, ~9 400 palavras (carregados só sob demanda) | — | `wc -w` |

Leitura: o custo inicial subiu ~23% em tokens, porque o arquivo antigo era prosa curta e falsa e o novo traz caminhos, IDs e comandos verificados. O ganho esperado (menos tentativas erradas, menos correções guiadas pelo gate) é **hipótese** até o Passo 14. O limite de 60 linhas do brief, e não um número de tokens escolhido aqui, é a restrição de tamanho do nível 0.

Limitações da medição: uma execução por configuração; a diferença de uso pode variar com a versão do Claude Code; outros agentes tokenizam de outra forma; "palavras" contam tabelas Markdown como texto.
