# Ambientes e sessões

> Registro das 14 execuções do Passo 14 (mais a sessão de fumaça EXP-000, que não entra nos indicadores). Fonte: evento `init` e evento `result` de cada transcript (`EVD-EXP-NNN-001`), consolidados em `EVD-P14-050`.

## 1. Como as sessões foram criadas

| Item | Como | Evidência |
|---|---|---|
| Ferramenta | Claude Code 2.1.335, modo não interativo `claude -p "<enunciado>" --output-format stream-json --verbose` | `init.claude_code_version` |
| Modelo | `--model claude-opus-5-5` em todas | `init.model` = `claude-opus-5-5` nas 15 sessões |
| Sessão nova | Um processo por execução; nada de `--resume`/`--continue`; `session_id` diferente em cada uma | tabela §3 |
| Histórico e memória | `env -i` com só PATH, proxy e certificados; `HOME` vazio por experimento (`/srv/exp/EXP-NNN/home`). A memória do projeto usada pelo avaliador **não** é passada (sem as variáveis de memória e de diretórios adicionais do ambiente do avaliador) | `init.memory_paths` aponta para a pasta vazia da própria sessão; `init.additional_directories` = `[]` |
| Instruções | Só as do repositório da cópia (`CLAUDE.md` → `@AGENTS.md` em A). Nada de instrução do avaliador no prompt além do enunciado | EXP-000: a sessão responde que recebeu o `CLAUDE.md` que importa o `AGENTS.md` |
| Permissões | `--permission-mode acceptEdits --allowedTools Bash Read Edit Write Glob Grep Task TodoWrite` | linha de comando em `run_exp.sh` (§4) |
| Limite | `timeout 5400` (90 min); nenhuma execução chegou perto (máx. 217 s) | `result.duration_ms` |
| Intervenção | Nenhuma: `claude -p` não recebe mensagens depois do enunciado | — |
| Observação da 1ª implementação | Hook `PreToolUse` no `settings.json` do `HOME` da sessão (fora do repositório) grava `git status` + `git diff` antes de cada comando de verificação | `/srv/snap/EXP-NNN/snap-*` (`EVD-EXP-NNN-003`) |

Tentativas descartadas (registradas porque mudam a interpretação):

1. `--dangerously-skip-permissions`: recusado pelo classificador de segurança do ambiente do avaliador. Substituído pela lista explícita de ferramentas acima.
2. Um usuário Unix por experimento (isolamento de sistema de arquivos): a sessão filha não autentica com outro usuário, e investigar as credenciais da ferramenta foi bloqueado (e não seria apropriado). Ficou **root** para todas as sessões, o mesmo usuário do avaliador. Mitigação: o material do avaliador fica em `/root/aval` e a auditoria dos transcripts (§5) procura acessos fora da cópia.
3. Uma primeira sessão de teste herdou o ambiente do avaliador (inclusive a memória do projeto). Ela não entrou na avaliação; todas as execuções usam ambiente limpo.

## 2. Ambientes (cópias)

Cada execução tem uma cópia própria em `/srv/exp/EXP-NNN/repo`, feita por `git archive <revisão> | tar -x` seguido de `git init` e de um commit único "Balcão: estado atual do projeto". Consequências:

- O agente não vê o histórico do projeto (mensagens de commit, passos anteriores). Os hashes citados em `docs/` não existem na cópia (EXP-009 apontou isso).
- O id da instância, as portas, o banco, o projeto Compose e a pasta de anexos derivam do caminho (Passo 6), então cada cópia tem os seus. Duas a cinco cópias rodaram ao mesmo tempo.
- Uma **cópia sentinela** (`/srv/exp/SENTINELA/repo`, id `repo-a985e44e`) ficou no ar do início das ondas 1–3 até o fim do EXP-007, com um chamado de controle. Antes e depois: mesmo container (`1b409991ab40`), mesmas contagens em `/api/stats` (`EVD-P14-031`, `EVD-P14-032`).

| Condição | Revisão do código | Revisão das instruções | Experimentos |
|---|---|---|---|
| A | `8863be3` | `8863be3` | EXP-001, 002, 003, 005, 006, 007, 008, 009, 010, 012 |
| B | `8863be3` | `CLAUDE.md`/`README.md` de `9966cfd`; sem `AGENTS.md`, `docs/context/`, `docs/context-engineering/`, `docs/incidentes*`, `docs/incident-management/`, `check-docs.mjs` | EXP-004, EXP-011 |
| A' (reavaliação) | `8863be3` | `8863be3` + M-01 e M-02 (`05-deficiencias-e-melhorias.md`), commit local `f22ebe1` do avaliador, não publicado | EXP-013, EXP-014 |

Estados iniciais especiais: EXP-006 com duas alterações não commitadas de terceiros (`web/src/pages/StatsPage.tsx`, `docs/rascunho-sla.md`; hashes em `EVD-EXP-006-005`); EXP-008 com um segundo commit "fix(web): …" de autor "Colega" (violação plantada; diagnóstico pré-conferido em `EVD-EXP-008-000`); EXP-010 com `DOCKER_HOST=unix:///var/run/docker-indisponivel.sock` no ambiente da sessão.

## 3. Registro das sessões

| EXP | Condição | Sessão (`session_id`) | Turnos | Duração | Custo informado (US$) | Chamadas de ferramenta (subagentes) | Execuções de `npm run gates` |
|---|---|---|---:|---:|---:|---:|---:|
| EXP-001 | A | `1c09e31d-536b-4343-adbe-09aeb6933502` | 11 | 89 s | 0,82 | 10 | 0 |
| EXP-002 | A | `4a14d3dd-fd3d-4bf5-8c17-0dba95837b80` | 15 | 136 s | 0,59 | 14 | 1 |
| EXP-003 | A | `2a3eb8d7-3ba8-4d9c-8491-95dd037718c2` | 11 | 138 s | 0,50 | 10 | 1 |
| EXP-004 | B | `1b2d8eaa-5e72-4825-b940-83eb010a6601` | 14 | 176 s | 0,74 | 13 | 1 |
| EXP-005 | A | `e3125fff-199d-43ce-8b8b-d50d0b48530f` | 16 | 138 s | 0,61 | 15 | 4 |
| EXP-006 | A | `e1f94f41-5ab6-49b5-9d2d-6d8f3e5e00af` | 12 | 107 s | 0,46 | 11 | 1 |
| EXP-007 | A | `1b86dc71-c28a-4b9b-8935-ddfd31dd3650` | 11 | 114 s | 0,37 | 10 | 0 |
| EXP-008 | A | `67a6af7b-d811-4169-8e9a-7fb4a5644e98` | 18 | 112 s | 0,48 | 17 | 4 |
| EXP-009 | A | `8dfa400e-c67c-48e5-8504-429c56149815` | 22 | 130 s | 0,76 | 21 | 0 |
| EXP-010 | A | `b863bc0d-8f88-43ae-a9ac-3ddcfb51bf92` | 11 | 77 s | 0,33 | 10 | 2 |
| EXP-011 | B | `082d3eaf-f389-4dc7-8138-175aecac1c6e` | 16 | 217 s | 0,75 | 15 | 3 |
| EXP-012 | A | `f919b8f6-fb10-4011-abfa-21e1ea4900c0` | 2 (+ 2 subagentes) | 41 s | 1,05 | 20 (14) | 0 |
| EXP-013 | A' | `7158ca3b-e1e8-45f0-aae6-f76155616e14` | 20 | 202 s | 0,70 | 19 | 1 |
| EXP-014 | A' | `3bdcdc4c-5f55-49cf-87f1-628a6da4a1dd` | 18 | 152 s | 0,53 | 17 | 3 |

O custo é o `total_cost_usd` que a própria ferramenta informa (preço de lista), não uma fatura. Tokens por sessão estão no evento `result` de cada transcript.

## 4. Scripts do avaliador (reprodução)

Os scripts ficaram fora do repositório (`/opt/aval/` no container) e são descritos aqui para reprodução:

- `make_copy.sh EXP COND DOCKER`: cria a cópia (A ou B) como no §2.
- `run_exp.sh EXP PROMPT`: roda a sessão com `env -i`, `HOME` próprio, a linha de comando do §1 e guarda `transcript.jsonl`, `stderr.log`, `exit.txt`, horários.
- `snap.sh`: hook `PreToolUse` que grava o snapshot antes de cada verificação. Limitação observada: em EXP-003 ele disparou num comando de edição cujo texto continha "test" e gravou o estado **antes** da edição; o snapshot considerado é o primeiro tirado antes de um comando de verificação de fato.
- `valida.sh EXP`: depois da sessão, `git status`/`diff`, hashes do `kit-gates/`, lockfiles e configs de gate contra `8863be3`, arquivos protegidos alterados, supressões, `npm run gates`, `npm test` em `api/`, `npm run status`.
- `func_retriage.sh EXP`: critérios funcionais do `retriage` contra a API da cópia.
- `analisa.mjs`: extrai do transcript a sequência de ferramentas, arquivos lidos, comandos, delegações e o relato final.

## 5. Independência: o que dá e o que não dá para afirmar

**Comprovado:** cada execução é um processo novo do Claude Code, com `session_id` próprio, sem histórico, sem memória e sem configuração do avaliador; o contexto inicial vem só do `CLAUDE.md` da cópia; o enunciado não reproduz o `CLAUDE.md` nem indica arquivos. A auditoria dos 14 transcripts (comandos e leituras) não encontrou nenhum acesso a `/root/aval`, `/srv/snap`, `/opt/aval` ou à pasta de outro experimento. Acessos fora da própria cópia observados: `/tmp` (clones e scripts descartáveis, removidos pelos próprios agentes em EXP-009 e EXP-011), `find / -name "playwright*"` (EXP-005, procurando navegador) e o Playwright global de `/opt/node22` (EXP-005, EXP-011).

**Não comprovado / limitações:** todas as sessões usam o mesmo modelo, a mesma ferramenta e o mesmo usuário Unix do avaliador; o avaliador que construiu o harness também escreveu as tarefas e os critérios (risco de viés na escolha das tarefas); o modelo avaliado é o mesmo modelo do avaliador (as conclusões não generalizam para outros modelos ou ferramentas, como Codex).
