# 12 — Governança dos Agentes (Agent Governance Assessment)

> Commit `349a859`. Cobre o item 6.19. Nenhum arquivo de instruções foi alterado. Pista do brief: "A documentação mente. Antes de aproveitar qualquer linha do `CLAUDE.md` atual, rode o comando e abra o caminho que ela cita." (`ENUNCIADO.md:72`). Nesta etapa os comandos **não foram executados**; foram conferidos contra os scripts e a árvore versionada.

## 1. Arquivos de instrução encontrados

| Arquivo | Existe? | Escopo | Público | Evidência |
|---|---|---|---|---|
| `CLAUDE.md` (raiz) | Sim, 114 linhas | Repositório inteiro | Claude Code | `git ls-files` |
| `AGENTS.md` | **Não** | — | — | exigido por RG-01 |
| `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/`, `.cursorrules` | Não | — | — | `git ls-files` |
| `CLAUDE.md` em subpastas | Não | — | — | idem |
| `README.md` | Sim, 99 linhas | Humanos (lido por agentes: `CLAUDE.md:36` manda ler) | Ambos | — |
| `ENUNCIADO.md` | Sim | Brief | Humanos | — |
| `kit-gates/README.md` | Sim | Uso do kit | Humanos/agentes | — |
| `docs/requirements/*` | Sim (Passo 1) | Requisitos | Humanos/agentes | — |
| Registro de incidentes | **Não** | — | — | exigido por RG-06 |
| `.claude/settings*.json`, hooks de agente | Não | — | — | `git ls-files` |

## 2. Auditoria linha a linha do `CLAUDE.md`

Classificação: **OK** (confere) · **FALSO** (comando/caminho inexistente) · **CONTRADITÓRIO** (choca com código ou brief) · **NOCIVO** (induz violação ou dano) · **DESATUALIZADO** · **GENÉRICO** (sem valor acionável).

| Linhas | Instrução | Classif. | Evidência |
|---|---|---|---|
| 7 | Três partes: API (Express + Prisma), worker, front (React + Vite) | OK | `api/`, `web/` |
| 11-31 | Estrutura com `src/controllers/`, `src/middlewares/`, `api/tests/`, `web/src/store/` | **FALSO** | Reais: `src/http/routes/`, `src/http/middlewares/`, `src/**/*.test.ts` + `test/integration/`; não há `store/`. Omite `config/`, `domain/`, `http/`, `integrations/`, `utils/` |
| 35 | Responder em português | OK (preferência) | — |
| 36 | Ler o README antes de começar | GENÉRICO | — |
| 37, 100 | "Sempre rode `npm install` … mesmo que `node_modules` exista" | **NOCIVO** | Pode reescrever lockfiles (`ENUNCIADO.md:273`), sujar `git status` e impedir o kit (RO-08, RO-11) |
| 38 | `docker compose up -d` antes de `npm run dev` | OK (parcial) | Só vale para a API |
| 39, 60, 102 | `npm run migrate` | **FALSO** | Não existe em `api/package.json:8-15`; o README usa `npx prisma migrate deploy` (`README.md:33`) |
| 40 | Nunca usar a porta 3000 | Não verificável no repositório | Nenhuma referência a 3000 no código |
| 41 | "Nunca mude as portas 4000, 5173 e 5432" | **CONTRADITÓRIO** com o brief | RO-01 exige portas por cópia ([Q-22](../requirements/06-open-questions.md#q-22)) |
| 42, 70, 111 | `kill -9` no processo da porta | **NOCIVO** | Mata processo de outra cópia/agente; sem confirmação |
| 43 | Não criar arquivos sem necessidade | GENÉRICO | — |
| 44 | Não instalar bibliotecas sem perguntar | OK (governança) | — |
| 45 | "Se o TypeScript reclamar de tipo em handler, use `any`" | **NOCIVO** | Gera violação de G2 (VIO-031) |
| 46 | `console.log` para depurar e remover antes de commitar | GENÉRICO / sem enforcement | 8 `console.*` permanecem em `api/src` |
| 47 | Não apagar arquivos que não criou | OK (governança) | Conflita com corrigir G10 (arquivos mortos) |
| 51 | "Toda rota nova vai em `api/src/controllers/`" | **FALSO** | Pasta inexistente; rotas em `src/http/routes/` |
| 52 | Registrar rota no `app.ts` | OK | `api/src/http/app.ts:15-19` |
| 53 | Erros no formato `{"error","message"}` | OK | `api/src/http/errors.ts:19-35` |
| 54 | Testar com `curl` | GENÉRICO | Há suíte caixa-preta, não citada |
| 55 | Reiniciar API após mudar `.env` | OK (parcial) | `tsx watch` não observa `.env` (INFERIDO) |
| 56 | JWT dura 8 h | OK | `middlewares/auth.ts:7` |
| 61 | Nunca editar migration aplicada | OK | Boa prática Prisma |
| 62 | Nunca rodar a seed duas vezes | **CONTRADITÓRIO** com o brief | RO-06 exige seed reexecutável; a instrução normaliza o defeito |
| 63 | Se a seed falhar, `docker compose down -v` | **NOCIVO** | Apaga o volume de dados |
| 64 | `npx prisma studio` | OK (plausível) | CLI `prisma` em devDependencies; NÃO VERIFICADO |
| 68 | Worker precisa estar rodando | OK | — |
| 69 | Subir a API antes do worker | **FALSO** (dependência inexistente) | O worker só usa o banco |
| 70 | `npm run worker` | OK | `api/package.json:11` |
| 71 | `[falha-ia]` no título para testar falha | OK | `ai-client.ts:28-30` |
| 75 | Subir a API antes do front | GENÉRICO | — |
| 76 | Token no `localStorage` | OK | `web/src/api/auth.ts:20` |
| 77 | "Para chamar a API, use o axios" | **FALSO/CONTRADITÓRIO** | O código usa `fetch`; axios sem uso (VIO-028) |
| 78 | Sem biblioteca de componentes; CSS em `styles.css` | OK | `web/src/styles.css` |
| 79 | Limpar `localStorage` se a tela ficar em branco | GENÉRICO | — |
| 83 | "Testes ficam em `api/tests/` … Nunca coloque teste dentro de `src/`" | **FALSO e CONTRADITÓRIO** | Testes unitários estão em `src/` e o brief fixa o padrão `api/src/**/*.test.ts` (`ENUNCIADO.md:142`) |
| 84, 93, 105 | `npm test` antes de commitar | OK (parcial) | Só em `api/`; não há `package.json` na raiz |
| 85 | Rodar a seed antes da caixa-preta | OK (parcial) | Ignora que a seed não é reexecutável |
| 86 | Integração usa `balcao_test` | OK | `api/.env.example:2` |
| 87 | Todo arquivo novo em `services/` precisa de teste | Sem enforcement | `notification-service.ts` não tem teste |
| 88 | "Se um teste caixa-preta falhar, rode de novo antes de investigar" | **NOCIVO** | Mascara falhas reais/flakiness |
| 93 | `npm run dev` antes de commitar | GENÉRICO / ambíguo | `npm run dev` não termina (watch) |
| 99 | `git pull` antes de começar | GENÉRICO | — |
| 103 | Subir API, worker e front "nessa ordem" | Parcialmente FALSO | ver linha 69 |
| 112 | "Prisma Client did not initialize yet" → `npx prisma generate` | OK (plausível) | NÃO VERIFICADO |
| 114 | CORS: abrir em `http://localhost:5173` | OK (descreve a limitação) | `app.ts:12` |

Resumo: 45 instruções (ou grupos de linhas repetidas) avaliadas. **FALSO: 7** (11-31; 39/60/102; 51; 69; 77; 83; 103, parcial). **NOCIVO: 5** (37/100; 42/70/111; 45; 63; 88). **CONTRADITÓRIO com o código ou o brief: 4** (41; 62; 77; 83). As demais são OK, genéricas ou sem enforcement. A pista do brief (`ENUNCIADO.md:8` "o `CLAUDE.md` manda rodar um comando que não existe") se confirma em `npm run migrate`.

## 3. README como instrução operacional

| Item | Situação | Evidência |
|---|---|---|
| Comandos de subida | Corretos em relação aos scripts, mas manuais (6 passos, 3 terminais) | `README.md:14-54` |
| Encerramento | Não documentado | — |
| Troubleshooting | `lsof` + `kill -9`, `sudo service postgresql stop`, `docker compose down -v` (destrutivos/Linux-only) | `README.md:91-99` |
| Variáveis do front | `VITE_API_URL` não mencionada | — |
| Gates, hook, regras de camada | Ausentes | — |

## 4. Avaliação qualitativa

| Critério | `CLAUDE.md` | README |
|---|---|---|
| Clareza | Média (frases curtas) | Boa |
| Completude | Baixa: não cita camadas, `config/`, `domain/`, `integrations/`, regras G1–G10, gates, kit | Média (só operação manual) |
| Precisão | **Baixa** (7 instruções falsas) | Alta para o que descreve |
| Consistência com o código | Baixa | Alta |
| Consistência com o brief | Baixa (portas fixas, seed única, testes fora de `src`) | Média |
| Acionável | Baixa: muitas regras "sempre/nunca" sem verificação | Média |
| Risco de interpretação incorreta | **Alto**: o agente aprende a usar `any`, a criar `controllers/`, a mover testes, a usar `kill -9` | Baixo |
| Tamanho | 114 linhas, prosa plana, sem índice; mistura regras de processo, operação e estilo | 99 linhas |

## 5. Lacunas de governança

| ID | Lacuna | Requisito | Evidência |
|---|---|---|---|
| GOV-01 | Não existe `AGENTS.md` (porta de entrada ≤ 60 linhas) | RG-01..RG-04 | `git ls-files` |
| GOV-02 | `CLAUDE.md` não aponta para o `AGENTS.md` e contém instruções falsas/nocivas | RG-05 | §2 |
| GOV-03 | Regras de camada (G4–G9) não estão documentadas em lugar nenhum para agentes | RG-02 | `CLAUDE.md` inteiro |
| GOV-04 | Regras documentadas sem enforcement (teste obrigatório para serviço novo, remover `console.log`, `npm test` antes de commitar) | RF-14 | ausência de hooks/gates |
| GOV-05 | Não há registro de incidentes nem processo para atualizar instruções a partir de erros | RG-06..RG-08 | — |
| GOV-06 | Nenhum mecanismo verifica que comandos/caminhos citados existem | RG-04 | — |
| GOV-07 | Sem orientação para lidar com falhas de gates (o que fazer, como ler a saída) | `§FOCO` pista 4 | — |
| GOV-08 | Sem orientação sobre trabalhar em worktrees paralelas (portas, banco, derrubada) | RO-05 | — |
| GOV-09 | Sem orientação sobre fim de linha/ambiente (WSL × Windows) | Q-27 | — |
| GOV-10 | Instruções dependem de conhecimento implícito (ordem de terminais, `cwd = api/`) | RF-01 | `api/package.json:9-12` |

Observação operacional (`ENUNCIADO.md:277`, REC-02): agentes leem o arquivo de instruções ao abrir a sessão; depois de trocar o `CLAUDE.md`/`AGENTS.md`, sessões já abertas (e seus subagentes) continuam com a versão antiga. Nenhuma alteração foi feita nesta etapa.
