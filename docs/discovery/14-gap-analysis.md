# 14 — Análise de Gaps (Gap Analysis)

> Commit `349a859`. Compara o estado atual com os 76 requisitos do [catálogo do Passo 1](../requirements/02-requirements-catalog.md) (IDs preservados) e lista os gaps preliminares do harness. **Não antecipa soluções.** Os requisitos derivados (RO-08..RO-12, RNF-03) aguardam aprovação do Igor e aparecem como "dependente de decisão".
>
> Status: **AT** atendido · **PA** parcialmente atendido · **NA** não atendido · **NV** não verificável nesta etapa · **DD** dependente de decisão futura.
> "Entrega futura" usa os nomes das entregas do brief (Ambiente, Gates, Hook, Documentação, Incidentes, README) e os passos já conhecidos: Passo 3 (arquitetura), Passo 4 (baseline), Passo 9 (correção das violações), Passo 10 (gates próprios), Passo 19 (homologação em clone limpo).

## 1. Requisitos funcionais (RF)

| Requisito | Estado atual | Estado esperado | Gap | Impacto | Status | Entrega futura |
|---|---|---|---|---|---|---|
| RF-01 | 6 passos manuais em 3 terminais (`README.md:14-54`) | 1 comando a partir de clone limpo | Comando inexistente; `.env` manual; seed manual | Crítico | NA | Ambiente; homologação Passo 19 |
| RF-02 | Nada informa endereços, banco ou pasta | Saída com API, front, banco, pasta da cópia | Inexistente | Alto | NA | Ambiente |
| RF-03 | Seed falha na 2ª execução (VIO-035) | Subida reexecutável | Seed não idempotente; processos sem controle | Crítico | NA | Ambiente |
| RF-04 | Encerramento manual (Ctrl+C, `kill -9`, `down -v`) | Comando de derrubada da cópia | Inexistente; sem PIDs | Crítico | NA | Ambiente |
| RF-05 | Procedimentos documentados afetam outras cópias (I-22) | Derrubada isolada | Recursos compartilhados | Crítico | NA | Ambiente |
| RF-06 | Re-subida falha pela seed | Re-subida sem erro | Idem RF-03 | Alto | NA | Ambiente |
| RF-07 | Não há comando de gates | 1 comando com G1–G10 + próprias | Inexistente | Crítico | NA | Gates |
| RF-08 | — | Executa tudo antes de sair | Inexistente | Alto | NA | Gates |
| RF-09 | — | Lista `G<n> <arquivo>` | Inexistente | Crítico | NA | Gates |
| RF-10 | — | Linha com nome da dependência | Inexistente | Alto | NA | Gates |
| RF-11 | — | Código ≠ 0 em falha | Inexistente | Alto | NA | Gates |
| RF-12 | Nenhuma invariante protegida ([10](10-mandatory-gates-assessment.md)) | 10 invariantes barradas | 10 de 10 sem gate | Crítico | NA | Gates |
| RF-13 | Candidatos levantados ([06 §7](06-dependency-analysis.md#7-indesejável--proibido), §2 abaixo) | ≥ 2 regras próprias | Regras não definidas | Alto | DD (DP-05) | Passo 10 |
| RF-14 | Sem hooks (`.git/hooks/*.sample`) | pre-commit com tipo e lint | Inexistente | Crítico | NA | Hook |
| RF-15 | — | Hook ativo após a subida | Inexistente | Alto | NA | Hook + Ambiente |
| RF-16 | — | Config do hook mostra tipo e lint | Inexistente | Médio | NA | Hook |
| RF-17 | URL da API fixa no front (3×) e CORS fixo | Front fala com a API da própria cópia | Endereços fixos (I-04, I-05) | Crítico | NA | Ambiente + Passo 9 (G5) |
| RF-18 | Worker por processo, mas banco compartilhado por padrão | Triagem por cópia | Banco não isolado (I-14) | Crítico | NA | Ambiente |

## 2. Regras de negócio (RN)

| Requisito | Estado atual | Estado esperado | Gap | Impacto | Status | Entrega futura |
|---|---|---|---|---|---|---|
| RN-01 | O código atual **é** a referência do contrato (14 endpoints, [05 §2](05-business-flows.md#2-contratos-e-interfaces)) | Contrato preservado após refatorar | Suíte não executada (PR-06) | Crítico | NV | Passo 4 (baseline); proteção no Passo 9 |
| RN-02 | Seed cria as 3 contas (`seed.ts:7-32`) | Contas inalteradas | Nenhum (conteúdo); idempotência é RO-06 | Alto | AT | — |
| RN-03 | `AI_MODE=fake` no exemplo; qualquer valor ≠ `openai` usa fake (`ai-client.ts:76-79`) | Fake por padrão | Nenhum | Alto | AT | Preservar no Passo 9 (G5/G7) |
| RN-04 | Comportamento atual | Sem mudança | Nenhum hoje; risco na refatoração (R-08) | Crítico | AT | Passo 9 |
| RN-05 | Classificação fake de "Fatura em dobro, urgente" → `billing/urgent` (INFERIDO) | "Financeiro / prioridade Urgente" em ≤ 15 s | Não observado em execução | Alto | NV | Passo 4 |
| RN-06 | Modo `openai` presente em `ai-client.ts` e na rota | Continua compilando | G1 não executado | Médio | NV | Passo 4 / Passo 9 |

## 3. Requisitos arquiteturais (RA)

| Requisito | Estado atual | Estado esperado | Gap | Impacto | Status | Entrega futura |
|---|---|---|---|---|---|---|
| RA-01 (G4) | 5 rotas violam | Nenhuma | VIO-001..005 + gate | Alto | NA | Passo 9 + Gates |
| RA-02 (G5) | 9 arquivos violam; sem `web/src/config/` | Só em `config/` | VIO-006..014 + gate | Alto | NA | Passo 9 + Gates |
| RA-03 (G6) | 4 arquivos violam | Nenhum | VIO-015..018 + gate | Alto | NA | Passo 9 + Gates |
| RA-04 (G7) | 1 arquivo viola | Nenhum | VIO-019 + gate | Médio | NA | Passo 9 + Gates |
| RA-05 (G8) | 2 arquivos violam | Nenhum | VIO-020..021 + gate | Médio | NA | Passo 9 + Gates |
| RA-06 (G9) | 1 ciclo | Nenhum | VIO-022 + gate | Médio | NA | Passo 9 + Gates |
| RA-07 | Todas as pastas/entradas fixas existem (`git ls-files`) | Preservadas | Nenhum hoje; risco em refatorações | Alto | AT | Todas |
| RA-08 | Worker é processo separado (`api/package.json:11`) | Continua separado | Nenhum | Médio | AT | Ambiente |

## 4. Restrições técnicas (RT)

| Requisito | Estado atual | Estado esperado | Gap | Impacto | Status | Entrega futura |
|---|---|---|---|---|---|---|
| RT-01 (G1) | `strict` configurado; nada executa | Zero erro, com gate | Gate + verificação | Alto | NV | Passo 4 + Gates |
| RT-02 (G2) | Sem linter; 33 `any` | Lint limpo, com gate | Ferramenta, regras e correção (VIO-031..034) | Alto | NA | Gates + Passo 9 |
| RT-03 (G3) | `npm test` existe; não orquestrado | Testes passam, com gate | Orquestração; baseline | Médio | NV | Passo 4 + Gates |
| RT-04 (G10) | 6 itens mortos confirmados + potenciais | Nada sem uso | Ferramenta + correção (VIO-023..030) | Alto | NA | Gates + Passo 9 |
| RT-05 | 0 supressões em `api/src`/`web/src` | Nenhuma supressão | Sem barreira contra novas | Médio | PA | Gates |
| RT-06 | Não há ferramentas, logo não há exclusões | Nenhum arquivo excluído | Depende das configs futuras; tsconfig atuais já não cobrem `vite.config.ts`/`vitest*.mts` (fora de `src`) | Alto | NV | Gates |
| RT-07 | — | Gates generalizam além do kit | Inexistente | Crítico | NA | Gates (bateria adversarial) |
| RT-08 | Sem scripts; CRLF; README com `lsof`/`sudo` | Scripts em Linux/macOS só com Docker, Git, Node | Scripts, fim de linha (DP-09) | Crítico | NA | Ambiente + decisão Q-27 |
| RT-09 | Express, Prisma, Postgres, React, Vite | Mantidos | Nenhum | Alto | AT | — |
| RT-10 | — | Gates não leem `kit-gates/` | Depende das configs futuras | Médio | NV | Gates |

## 5. Requisitos operacionais (RO)

| Requisito | Estado atual | Estado esperado | Gap | Impacto | Status | Entrega futura |
|---|---|---|---|---|---|---|
| RO-01 | 4000 / 5173 `strictPort` / 5432 fixas | Portas por cópia | I-01..I-03 | Crítico | NA | Ambiente (DP-02) |
| RO-02 | `balcao` fixo | Banco por cópia | I-10, I-07/I-08 | Crítico | NA | Ambiente (DP-01) |
| RO-03 | `/tmp/balcao/uploads` | Pasta por cópia, visível no host | I-16 | Alto | NA | Ambiente |
| RO-04 | Worker separado, mas ligado ao banco padrão | Worker por cópia no banco da cópia | I-14, I-15 | Alto | PA | Ambiente |
| RO-05 | Impossível sem mudança manual ([08 §2](08-isolation-assessment.md#2-cenários-análise-conceitual)) | Duas cópias simultâneas | Todos os I-* de risco Alto | Crítico | NA | Ambiente |
| RO-06 | `create` com e-mail único | Seed idempotente | VIO-035 | Crítico | NA | Ambiente |
| RO-07 | Depende de `.env` e `node_modules` ignorados | Clone limpo sobe | Geração de configuração e instalação | Crítico | NA | Ambiente; Passo 19 |
| RO-08 | Lockfiles íntegros e coerentes ([07 §5](07-operational-assessment.md#5-dependências-e-lockfiles)); README/CLAUDE usam `npm install` | Instalação não reescreve lock | Modo de instalação | Alto | DD (aprovação) | Ambiente |
| RO-09 | Processos em primeiro plano em 3 terminais | Subida devolve o terminal | Gestão de processos (DP-04) | Alto | DD (Q-20) | Ambiente |
| RO-10 | `cp .env.example .env` manual | Configuração gerada por cópia | Inexistente | Alto | DD (aprovação) | Ambiente |
| RO-11 | Árvore limpa hoje | Subida/gates não sujam `git status` | Artefatos futuros (logs, PIDs, `.env`, uploads) | Alto | DD (aprovação) | Ambiente + Gates |
| RO-12 | Sem dependências instaladas | Após a subida, gates e kit rodam | Inexistente | Alto | DD (aprovação) | Ambiente |

## 6. Governança (RG) e entrega (RE)

| Requisito | Estado atual | Estado esperado | Gap | Impacto | Status | Entrega futura |
|---|---|---|---|---|---|---|
| RG-01 | Sem `AGENTS.md` | ≤ 60 linhas na raiz | Inexistente | Alto | NA | Documentação |
| RG-02 | — | subir/derrubar/gates/contas/camadas/detalhe | Inexistente | Alto | NA | Documentação |
| RG-03 | — | Índice com progressive disclosure | Inexistente | Médio | NA | Documentação |
| RG-04 | `CLAUDE.md` cita comando e caminhos inexistentes | Tudo citado existe e funciona | 7 instruções falsas ([12](12-agent-governance-assessment.md)) | Alto | NA | Documentação |
| RG-05 | `CLAUDE.md` com conteúdo próprio | Aponta para `AGENTS.md` | Substituição | Médio | NA | Documentação |
| RG-06..RG-08 | Sem registro de incidentes | ≥ 3 entradas com hash válido | Inexistente | Alto | NA | Incidentes |
| RG-09, RG-10 | — | Motivação + exemplo de violação das regras próprias | Regras não definidas | Alto | DD (DP-05) | Passo 10 |
| RE-01 | Remote `igorblopes/mba-ia-desafio-harness-legado` existe; visibilidade pública NÃO VERIFICADA | Fork público | Verificar visibilidade e vínculo de fork | Alto | PA | Entrega |
| RE-02 | Trabalho na `main` | Tudo na `main` | Nenhum hoje | Médio | AT | Entrega |
| RE-03..RE-07 | README sem gates, decisões, derrubada, incidentes | Seções exigidas | Reescrita | Alto | NA | README |
| RE-08 | 30 violações confirmadas | Corrigidas sem esconder | Passo 9 | Crítico | NA | Passo 9 |
| RE-09 | `api/test/integration/` existe | Continua existindo | Nenhum | Baixo | AT | — |

## 7. Não funcionais (RNF)

| Requisito | Estado atual | Estado esperado | Gap | Impacto | Status | Entrega futura |
|---|---|---|---|---|---|---|
| RNF-01 | Depende de arquivos ignorados e de `/tmp` | Reprodutível em clone novo | RO-07, RO-10 | Crítico | NA | Ambiente; Passo 19 |
| RNF-02 | Worker 2 s + polling do front 3 s (INFERIDO ≤ 15 s) | ≤ 15 s | Não medido | Médio | NV | Passo 4 |
| RNF-03 | Sem gates | Resultado determinístico | — | Alto | DD (aprovação) | Gates |

## 8. Totais por status

| Status | Quantidade | Requisitos |
|---|---|---|
| Atendido (AT) | 8 | RN-02, RN-03, RN-04, RA-07, RA-08, RT-09, RE-02, RE-09 |
| Parcialmente atendido (PA) | 3 | RT-05, RO-04, RE-01 |
| Não verificável nesta etapa (NV) | 8 | RN-01, RN-05, RN-06, RT-01, RT-03, RT-06, RT-10, RNF-02 |
| Dependente de decisão futura (DD) | 9 | RF-13, RO-08, RO-09, RO-10, RO-11, RO-12, RG-09, RG-10, RNF-03 |
| Não atendido (NA) | 48 | Os demais (as linhas RG-06..RG-08 e RE-03..RE-07 agrupam requisitos com o mesmo status) |
| **Total** | **76** | |

## 9. Gaps preliminares do harness

Comportamentos que um agente pode introduzir hoje **sem ser detectado**. Nenhum vira regra obrigatória aqui; regras próprias são decididas no Passo 10.

| ID | Descrição | Cenário de ocorrência | Impacto | Proteção existente | Limitação | Evidência | Requisitos | Automatização |
|---|---|---|---|---|---|---|---|---|
| GAP-H-01 | Rota nova importa repositório ou `@prisma/client` | Atalho para consultar o banco | Erosão da camada HTTP | Nenhuma | — | VIO-001..005 mostram o padrão | RA-01 | Alta (análise de imports) |
| GAP-H-02 | Nova leitura de `process.env`/`import.meta.env` (inclusive `process['env']`, desestruturação) | Configurar algo rapidamente | Configuração dispersa; quebra isolamento | Nenhuma | Busca textual não pega todas as formas | VIO-006..014 | RA-02 | Alta (AST/regra de lint) |
| GAP-H-03 | Serviço importa `express`/`multer`/`http/` (inclusive `import type`, `import()`) | Reaproveitar `HttpError`/`Request` | Acoplamento ao transporte | Nenhuma | Ferramentas podem ignorar tipo/dinâmico | VIO-015..018 | RA-03 | Alta, com atenção a tipo e dinâmico |
| GAP-H-04 | `openai` fora de `integrations/` (inclusive subcaminhos e tipos) | Nova feature de IA | Duplicação e acoplamento | Nenhuma | — | VIO-019 | RA-04 | Alta |
| GAP-H-05 | Front importa de `api/` (relativo, absoluto ou por alias futuro) | Reaproveitar tipos | Fronteira rompida | Nenhuma | tsconfig aceita | VIO-020..021 | RA-05 | Alta |
| GAP-H-06 | Novo ciclo de import, inclusive entre arquivos órfãos | Funções utilitárias mal posicionadas | Ordem de carga frágil | Nenhuma | Ferramentas que partem só das entradas não veem órfãos (R-07) | VIO-022 | RA-06 | Alta |
| GAP-H-07 | Arquivo/export/dependência sem uso (inclusive dependência sem `npm install`) | Código abandonado; `npm pkg set` | Código morto ensina errado | Nenhuma | Falsos positivos de uso implícito | VIO-023..030 | RT-04 | Alta (com entradas bem declaradas) |
| GAP-H-08 | Erro de tipo que não impede a execução | `tsx`/`vite` transpilam sem checar | Bugs latentes | `strict` sem execução | — | `api/package.json:9-12` | RT-01 | Alta |
| GAP-H-09 | `any`, variáveis/imports sem uso | Seguir o `CLAUDE.md:45` | Perda de tipagem | Nenhuma | — | VIO-031..034 | RT-02 | Alta |
| GAP-H-10 | Teste falhando, `.skip`/`.only`, teste removido | Contornar falha | Regressão silenciosa | `npm test` manual | `.skip` passa como sucesso | — | RT-03, RT-05 ([Q-31](../requirements/06-open-questions.md#q-31)) | Média |
| GAP-H-11 | Comentários de supressão ou exclusões em configs | Silenciar gates | Gates verdes falsos | Nenhuma | — | `§FLX-8` | RT-05, RT-06 | Alta (busca + revisão de configs) |
| GAP-H-12 | Novo endereço fixo (porta, URL `localhost`, caminho `/tmp`, nome de banco) | Correções rápidas | Quebra do isolamento | Nenhuma | Difícil distinguir padrões legítimos | I-01..I-05, I-16 | RO-01..RO-05 | Média (candidato a regra própria) |
| GAP-H-13 | Acesso ao Prisma fora de `repositories/` (jobs, services, scripts) | Reproduzir o padrão do worker | Duas configurações de conexão | Nenhuma | G4 cobre só `http/` | VIO-041 | (candidato a regra própria) | Alta |
| GAP-H-14 | Lockfile reescrito ou dependência incompatível com Node/npm | `npm install` (instruído pelo `CLAUDE.md:37`) | Não reprodutível; kit recusa rodar | Nenhuma | — | [07 §5](07-operational-assessment.md#5-dependências-e-lockfiles) | RO-08, RO-11 | Média |
| GAP-H-15 | Arquivos fora do escopo das verificações (configs `.mts`, `vite.config.ts`, novas pastas fora de `include`) | Criar código fora de `src` | Erros não detectados | `include` dos tsconfig | Cobertura parcial | `api/tsconfig.json:12`, `web/tsconfig.json:14` | RT-06, Q-03 | Média |
| GAP-H-16 | Mudança de contrato HTTP (status, corpo, código de erro) | Refatoração de G4/G6 | Reprovação (RN-01) | Caixa-preta manual | Exige API + worker no ar | `blackbox/` | RN-01 | Média (fora do hook; no fluxo de validação) |
| GAP-H-17 | Commit sem nenhuma verificação | Qualquer commit | Violações entram no histórico | Nenhuma | — | `.git/hooks/*.sample` | RF-14 | Alta |
| GAP-H-18 | Instruções para agentes desatualizadas (comandos/caminhos inexistentes) | Mudar scripts sem atualizar docs | "A documentação mente" | Nenhuma | — | VIO-040 | RG-04 | Média (verificação de comandos/caminhos citados) |
| GAP-H-19 | Seed volta a ser não idempotente | Nova conta/dado de exemplo com `create` | Re-subida quebra | Nenhuma | — | VIO-035 | RO-06 | Média (teste de subida dupla) |
| GAP-H-20 | Scripts com CRLF | Edição no Windows | Bash quebra no avaliador | Nenhuma | — | VIO-045 | RT-08 | Alta (atributos de fim de linha + verificação) |
| GAP-H-21 | Regras de negócio duplicadas no front divergem da API | Mudança só de um lado | Inconsistência de UI | Nenhuma | Semântica, difícil automatizar | VIO-047 | RN-04 | Baixa |
| GAP-H-22 | Logs com `console.log` esquecidos | Depuração | Ruído | Nenhuma (`CLAUDE.md:46` só pede) | Logs legítimos existem | 8 `console.*` em `api/src` | — | Média |

Total: **22 gaps preliminares do harness**.

## 10. Integridade do repositório

Verificação feita depois de gravar os documentos (comandos não destrutivos):

| Verificação | Resultado |
|---|---|
| `git rev-parse HEAD` | `349a85987be792b88009ad3af3a9965b8a7a11b2` (igual ao inicial) |
| `git status --porcelain --untracked-files=all` | Apenas 15 arquivos `??` em `docs/discovery/` |
| `git diff --stat` / `git diff --cached --stat` / `git diff --name-only HEAD` | Vazios / 0 arquivos |
| Conteúdo dos 131 arquivos rastreados × blobs do `HEAD` (normalizando CRLF) | 0 divergências (inclui os 3 `package-lock.json`, configs, `kit-gates/` e instruções de agentes) |
| `git ls-files --eol` | Igual ao inicial: 124 `i/lf w/crlf`, 7 `i/lf w/lf` |
| Arquivos ignorados criados | Nenhum (`git status --ignored` sem `!!`) |
| Branches, stash, worktrees, hooks | Inalterados |

Os documentos de `docs/discovery/` foram gravados em UTF-8 com LF, como os de `docs/requirements/`. Nenhum commit foi feito.
