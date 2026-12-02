# 03 — Invariantes do Balcão e do Harness (6.6, 6.7)

> Invariante = condição que precisa continuar verdadeira qualquer que seja a alteração. Só entram propriedades com origem verificável (brief, ADR, código, ocorrência). Preferências de estilo ficaram de fora. Estados: **PROT** protegido · **PARC** parcialmente protegido · **DOC** só documentado · **NÃO** não protegido · **N/A-AUT** não automatizável · **IND** indeterminado.

## 1. Inventário

| ID | Invariante | Origem | Componente | Proteção existente | Evidência | Estado |
|---|---|---|---|---|---|---|
| INV-001 | `http/` não acessa Prisma nem repositórios | Brief G4 | API http | M-04 | kit G04 | PROT |
| INV-002 | O cliente do banco (`@prisma/client` em runtime) só é usado pela camada `repositories/` | ADR-015; VIO-041; BND da arquitetura TO-BE (repositórios = único acesso a dados) | API inteira + worker | G4 só em `http/` | `api/src/jobs/triage-worker.ts:1,5-7,12-29` usa `PrismaClient` próprio; sonda B2 (EVD-P10-010) | **PARC** |
| INV-003 | Repositórios concretos só são ligados nas raízes de composição (`composition.ts`, entradas de `jobs/`); serviços dependem de repositórios só por contrato (tipo) | ADR-015 (DEC-P9-02); G3 depende disso: serviço que importa repositório concreto carrega `config/env.ts` e exige `DATABASE_URL` nos unitários | `services/`, `integrations/`, `domain/` | Nenhuma (só convenção) | `composition.ts:4-27`; serviços importam só interfaces (sonda: nenhuma aresta de valor) | **DOC** |
| INV-004 | Leitura de ambiente só em `config/` | Brief G5 | API, front | M-05 | kit G05 | PROT |
| INV-005 | Endereços, portas, URLs de banco e pastas de dados vêm da configuração da cópia, nunca de literal no código fora de `config/` | Brief §R1 e pista "tudo que tem endereço fixo vira conflito... dos dois lados"; I-01..I-05, I-16; VIO-036..038; ADR-006 | API, front | M-23 só garante que `config/` lê o `.env`; `test:isolation` cobre os fluxos **existentes** | `web/src/config/env.ts:3`, `api/src/config/env.ts:8`, `runtime.ts:18` (padrões em `config/`, permitidos); sonda B1: 0 ocorrências fora de `config/` hoje (EVD-P10-011) | **PARC** |
| INV-006 | Serviços não conhecem HTTP | Brief G6 | `services/` | M-06 | kit G06 | PROT |
| INV-007 | SDK de IA isolado em `integrations/` | Brief G7 | API | M-07 | kit G07 | PROT |
| INV-008 | Front não importa a API | Brief G8 | `web/` | M-08 | kit G08 | PROT |
| INV-009 | Sem ciclos | Brief G9 | `api/src`, `web/src` | M-09 | kit G09 | PROT |
| INV-010 | Sem código/dependência morta | Brief G10 | `api/`, `web/` | M-10 | kit G10 | PROT |
| INV-011 | Toda comunicação do front com a API passa por `web/src/api/` (URL base, token, tratamento de 401) | VIO-047 (front duplica URL base, fetch e regra de permissão); BND do front (camada `api/`); ADR-006 | `web/src` | G5 tirou a leitura de ambiente das páginas, mas não a chamada direta | `web/src/pages/TicketDetailPage.tsx:5,93-95` (`fetch` + `API_URL` + `getToken` na página); sonda B3 (EVD-P10-011) | **NÃO** |
| INV-012 | Erros de negócio saem como `DomainError` e viram o mesmo status/código de sempre | ADR-015; contrato da API (§NM) | `services/`, `http/errors.ts` | Unitários (`http/errors.test.ts`) + caixa-preta | `ticket-service.ts:70` lança `Error` de propósito (inconsistência interna → 500) | PARC |
| INV-013 | Testes unitários não ficam desativados (`skip`/`todo`) | Brief G3 ("rodam"), Q-P8-01 | `api/src/**/*.test.ts` | `--allowOnly=false` só cobre `.only` | L-G3-01 | PARC |
| INV-014 | O worker continua um processo separado da API | Brief §NM | `jobs/` | Entradas separadas (knip), processos separados (harness) | `main.ts` não importa `jobs/`; `triage-worker.ts` não importa `http/` | PARC (nenhuma regra impede `jobs/` → `http/`) |
| INV-015 | `domain/` não depende de outras camadas nem de infraestrutura | ADR-015, arquitetura TO-BE | `domain/` | G9 impede parte (ciclos) | `domain/*.ts` sem imports | DOC |
| INV-016 | Contrato HTTP inalterado (rotas, corpos, status, códigos) | Brief §NM | API | M-17 (caixa-preta) | 51/51 | PROT (comportamental, fora do `gates`) |
| INV-017 | Contas da seed e seed idempotente | Brief §NM, §R1 | `prisma/seed.ts` | M-19 (OP-02/03) | 29/29 | PROT (operacional) |
| INV-018 | IA em modo fake por padrão, sem chave | Brief §NM | `config/runtime.ts:28-33` | Unitários de `ai-client`; caixa-preta sem chave | 52/52 | PROT |
| INV-019 | Modo `openai` continua compilando | Brief §Fora de escopo | `integrations/` | G1 | gates | PARC (sem teste de comportamento — R-70) |
| INV-020 | Pastas e entradas fixas existem | Brief §NM, Fluxo 11 | repo | G10 (entradas), kit (planta nelas) | — | PARC (remoção de `api/src/domain/` não é barrada por nenhum gate — ver GAP-017) |
| INV-021 | Lockfiles intocados, instalação reproduzível | Brief §Dicas, RO-08, ADR-007 | manifestos/locks | M-21 | OP, EVD-P9-030 | PROT (na subida) |
| INV-022 | Cada cópia com portas, banco, anexos, worker e JWT próprios | Brief §R1 | harness/env | M-19, M-20, M-22, M-23 | ISO 25+1 N/A | PROT para o código atual; ver INV-005 para código novo |
| INV-023 | Nenhuma supressão nem exclusão em `api/src` e `web/src` | Brief §R2, CA-GAT-04 | configs | M-11, M-12 | 30 cenários ERR | PROT |
| INV-024 | Configuração dos gates não desliga regras silenciosamente | Brief §Dicas ("uma opção errada pode desligar uma regra") | configs | M-11 + kit | canários | PROT (residual baixo) |
| INV-025 | Regras G1–G10 sempre presentes no catálogo | Brief §R2 | executor | `OFFICIAL_RULES` fixo (M-13) | `test:gates` | PROT |
| INV-026 | Autorização: rota de dado de outro usuário exige `requireAuth`/papel/posse | Brief (comportamento atual), RN-* | `http/`, `services/` | Caixa-preta, unitários | 51/51 | PARC (rota nova sem `requireAuth` só cai na revisão) — N/A-AUT estaticamente |
| INV-027 | Migrations já aplicadas não são editadas | `CLAUDE.md` legado (regra correta), prática do Prisma | `prisma/migrations/` | Prisma acusa checksum divergente no `migrate` em banco já migrado | — | IND (sem cenário reproduzido) |
| INV-028 | Documentação para agentes não mente (comandos e caminhos existem) | Brief §R3 | `AGENTS.md`, `CLAUDE.md` | Nenhuma | VIO-040 aberta | NÃO (Passo 12) |
| INV-029 | Hook bloqueia commit com erro de tipo e de lint | Brief §R2 | `.githooks` | Nenhuma (não implementado) | R-41 | NÃO (requisito obrigatório pendente — não é regra própria) |

## 2. Classificação (6.7)

| Estado | Qtde | Invariantes |
|---|---:|---|
| PROTEGIDO | 15 | INV-001, 004, 006–010, 016–018, 021–025 |
| PARCIALMENTE PROTEGIDO | 8 | INV-002, 005, 012, 013, 014, 019, 020, 026 |
| DOCUMENTADO | 2 | INV-003, 015 |
| NÃO PROTEGIDO | 3 | INV-011, 028, 029 |
| NÃO AUTOMATIZÁVEL (estaticamente) | 0 isolado (parte de INV-026) | — |
| INDETERMINADO | 1 | INV-027 |
| **Total** | **29** | |

## 3. Propriedades importantes que dependem só de conhecimento tácito ou do acaso do código atual

| Invariante | Depende de | Risco da ausência |
|---|---|---|
| INV-002/003 (persistência encapsulada, composição) | Ler ADR-015 e `composition.ts`; o worker é o contraexemplo visível que um agente copia ("cada agente que entra no código aprende com o que vê", brief) | Médio-alto: um job ou serviço novo com `new PrismaClient()` ou com o repositório concreto quebra o teste unitário sem banco e duplica conexões |
| INV-005 (sem endereço fixo) | Saber que o `.env` é gerado por cópia; o `CLAUDE.md` legado manda "nunca mude as portas 4000, 5173 e 5432" | **Alto**: uma tela ou rota nova com `http://localhost:4000` passa em G1–G10 e quebra a segunda cópia — exatamente a trava do brief |
| INV-011 (front pela camada `api/`) | Ver que existe `apiFetch`; a própria página de detalhe ensina o contrário | Médio: token/401 tratados de formas diferentes; URL base duplicada |
| INV-014/015 | Acaso do código atual | Baixo hoje |
