# 03 — Matriz de validação e evidências de generalização

> Passo 11. Cobre "Custom Gates Validation Matrix" e "Generalization Evidence". Todos os cenários abaixo rodaram com o **executor oficial** (`node harness/gates/run.mjs --only <regras do cenário>`; os IND com as onze regras envolvidas) numa cópia descartável da revisão candidata, comparando com a linha de base da mesma cópia. Comando: `npm run test:custom`. Motor: [`harness/gates/tests/scenario-suite.mjs`](../../../harness/gates/tests/scenario-suite.mjs) (o mesmo da `test:mandatory`, extraído para ser reutilizado); cenários: [`harness/gates/tests/custom/scenarios.mjs`](../../../harness/gates/tests/custom/scenarios.mjs).

## 1. Totais

| Tipo | B1 | B2 | B3 | Total | Aprovados |
|---|---|---|---|---|---|
| POS (código válido não é acusado) | 4 | 4 | 4 | 12 | 12 |
| NEG (exemplo de violação é acusado, código 1) | 5 | 3 | 2 | 10 | 10 |
| GEN (variação nova: arquivo, pasta, construção equivalente) | 7 | 6 | 7 | 20 | 20 |
| ERR (regra enfraquecida ou ferramenta ausente → ERROR, código 2) | 5 | 6 | 3 | 14 | 14 |
| IND (independência semântica: G1..G10 aprovam, só a regra própria reprova) | 1 | 1 | 1 | 3 | 3 |
| **Total** | 22 | 20 | 17 | **59** | **59** |

Mais: RuleTester do ESLint com as opções reais de `eslint.config.mjs` (B1: 10 válidos, 16 inválidos; B3: 9 válidos, 12 inválidos), 3 testes dos adaptadores e 4 testes em duas cópias concorrentes ([05](05-copy-isolation-evidence.md)). Evidência: `EVD-P11-100` (log), `custom/matriz.md`, `custom/matriz.json` e um log por cenário em `custom/cenarios/`.

Regras de aceitação do motor (as mesmas do Passo 8): NEG/GEN exigem código 1 **e** a linha `<regra> <arquivo>` na lista final; POS exige que nenhuma linha nova apareça e o código não piore; ERR exige código 2 e a regra em ERROR/BLOCKED (nunca FAIL); IND exige G1..G10 em PASS e a lista final só com a regra própria. Uma edição de cenário que não muda o arquivo faz o **teste** falhar (cenário inócuo).

## 2. Falsos positivos e falsos negativos

Nenhum falso positivo ou falso negativo das regras apareceu nos cenários nem no código existente: B1 deu 0 achados no código atual (como a sonda do Passo 10), B2 deu exatamente o worker e B3 exatamente as duas linhas da página de detalhe (linhas 5 e 93). Os casos de fronteira (URL relativa, `localhost` sem porta, versão, horário, `import type`, parâmetro chamado `fetch`, `createObjectURL`) estão nos POS e no RuleTester e passam. As formas **não** cobertas por desenho estão em [07](07-known-limitations.md).

Problemas reais encontrados durante a validação (não eram falhas das regras): OC-P11-01 (resumo por regra numa unidade compartilhada) e OC-P11-02 (cenário G4-ERR-001 dependia do valor `true`). Ver [04 §5](04-remediation-and-regression.md).

## 3. Generalização (o que difere do exemplo)

| Cenário | Diferença em relação aos exemplos versionados |
|---|---|
| B1-GEN-001 | Pasta nova do front (`web/src/painel/`) e `127.0.0.1` em vez de `localhost` |
| B1-GEN-002 | `[::1]` e `0.0.0.0`, numa integração da API |
| B1-GEN-003 | Host que não é local (nome de serviço) com porta |
| B1-GEN-004 | Template literal com caminho interpolado; porta como `${número}` |
| B1-GEN-005 | Atributo JSX num `.tsx` e arquivo de teste |
| B1-GEN-006 | `{ port: 5173 }` e atribuição `x.port = 4000` |
| B1-GEN-007 | Alteração num arquivo **existente** (`web/src/api/client.ts`) |
| B2-GEN-001 | `require()` em pasta nova (`api/src/utils/`) |
| B2-GEN-002 | `import()` dinâmico do módulo de conexão numa integração |
| B2-GEN-003 | Reexportação `export * from '@prisma/client'` no domínio |
| B2-GEN-004 | Subcaminho `@prisma/client/runtime/library` e `.prisma/client` |
| B2-GEN-005 | Arquivo de teste com repositório concreto como valor |
| B2-GEN-006 | Barrel em pasta nova reexportando o repositório concreto |
| B3-GEN-001 | `globalThis.fetch` e `self['fetch']` |
| B3-GEN-002 | `XMLHttpRequest`, `WebSocket`, `EventSource` |
| B3-GEN-003 | `sessionStorage` em utilitário |
| B3-GEN-004 | Import do módulo de configuração inteiro (namespace) |
| B3-GEN-005 | Pasta nova `web/src/features/` |
| B3-GEN-006 | Pacote cliente HTTP (`axios`) |
| B3-GEN-007 | Desestruturação `const { localStorage } = window` |

## 4. Matriz completa (gerada pela execução)

| ID | Regra(s) | Tipo | Cenário | Esperado | Observado | Status |
|---|---|---|---|---|---|---|
| B1-POS-001 | B1 | pos | código atual (linha de base PASS) sem nenhuma alteração | nenhuma linha nova da regra; estado não piora | código 0; B1 PASS; novas: nenhuma | APROVADO |
| B1-POS-002 | B1 | pos | log com porta interpolada em arquivo novo | nenhuma linha nova da regra; estado não piora | código 0; B1 PASS; novas: nenhuma | APROVADO |
| B1-POS-003 | B1 | pos | valor fixo dentro de api/src/config/ (exceção definida pela regra) | nenhuma linha nova da regra; estado não piora | código 0; B1 PASS; novas: nenhuma | APROVADO |
| B1-POS-004 | B1 | pos | limite: URL relativa, "localhost" sem porta, versão, horário, URL sem porta e comentário com URL fixa | nenhuma linha nova da regra; estado não piora | código 0; B1 PASS; novas: nenhuma | APROVADO |
| B1-NEG-001 | B1 | neg | exemplo B1-a: URL fixa da API no front | código 1; B1 web/src/api/relatorio-url.ts | código 1; B1 FAIL; novas: B1 web/src/api/relatorio-url.ts | APROVADO |
| B1-NEG-002 | B1 | neg | exemplo B1-b: pasta de dados fixa num serviço | código 1; B1 api/src/services/espelho-anexos.ts | código 1; B1 FAIL; novas: B1 api/src/services/espelho-anexos.ts | APROVADO |
| B1-NEG-003 | B1 | neg | origem de CORS fixa num módulo novo da camada HTTP | código 1; B1 api/src/http/cors-extra.ts | código 1; B1 FAIL; novas: B1 api/src/http/cors-extra.ts | APROVADO |
| B1-NEG-004 | B1 | neg | listen(4000) num servidor auxiliar | código 1; B1 api/src/servidor-extra.ts | código 1; B1 FAIL; novas: B1 api/src/servidor-extra.ts | APROVADO |
| B1-NEG-005 | B1 | neg | URL de conexão de banco num repositório | código 1; B1 api/src/repositories/conexao-relatorios.ts | código 1; B1 FAIL; novas: B1 api/src/repositories/conexao-relatorios.ts | APROVADO |
| B1-GEN-001 | B1 | gen | pasta nova no front com 127.0.0.1 e porta | código 1; B1 web/src/painel/fonte.ts | código 1; B1 FAIL; novas: B1 web/src/painel/fonte.ts | APROVADO |
| B1-GEN-002 | B1 | gen | [::1] e 0.0.0.0 com porta numa integração | código 1; B1 api/src/integrations/espelho.ts | código 1; B1 FAIL; novas: B1 api/src/integrations/espelho.ts | APROVADO |
| B1-GEN-003 | B1 | gen | host não local com porta fixa (nome de serviço) | código 1; B1 api/src/integrations/notificador.ts | código 1; B1 FAIL; novas: B1 api/src/integrations/notificador.ts | APROVADO |
| B1-GEN-004 | B1 | gen | template literal com porta fixa e caminho interpolado; porta como ${número} | código 1; B1 web/src/utils/links.ts · B1 web/src/utils/porta.ts | código 1; B1 FAIL; novas: B1 web/src/utils/links.ts · B1 web/src/utils/porta.ts | APROVADO |
| B1-GEN-005 | B1 | gen | componente .tsx (atributo JSX) e arquivo de teste | código 1; B1 web/src/components/LinkSaude.tsx · B1 api/src/services/saude.test.ts | código 1; B1 FAIL; novas: B1 api/src/services/saude.test.ts · B1 web/src/components/LinkSaude.tsx | APROVADO |
| B1-GEN-006 | B1 | gen | { port: 5173 } e atribuição x.port = 4000 | código 1; B1 web/src/utils/servidor.ts · B1 api/src/utils/servidor.ts | código 1; B1 FAIL; novas: B1 api/src/utils/servidor.ts · B1 web/src/utils/servidor.ts | APROVADO |
| B1-GEN-007 | B1 | gen | alteração num arquivo existente (client.ts) com padrão fixo de fallback | código 1; B1 web/src/api/client.ts | código 1; B1 FAIL; novas: B1 web/src/api/client.ts | APROVADO |
| B1-ERR-001 | B1 | err | regra rebaixada para "warn" → ERROR pela integridade | código 2; B1 em ERROR/BLOCKED | código 2; B1 ERROR | APROVADO |
| B1-ERR-002 | B1 | err | ignores cobrindo web/src/pages → ERROR (arquivo do escopo fora da análise) | código 2; B1 em ERROR/BLOCKED | código 2; B1 ERROR | APROVADO |
| B1-ERR-003 | B1 | err | exceção "allow" ampliada além de config/ → ERROR | código 2; B1 em ERROR/BLOCKED | código 2; B1 ERROR | APROVADO |
| B1-ERR-004 | B1 | err | regra apagada da configuração → ERROR | código 2; B1 em ERROR/BLOCKED | código 2; B1 ERROR | APROVADO |
| B1-ERR-005 | B1 | err | ESLint ausente do node_modules da cópia → nunca PASS | código 2; B1 em ERROR/BLOCKED | código 2; B1 ERROR | APROVADO |
| B1-IND-001 | G1, G2, G3, G4, G5, G6, G7, G8, G9, G10, B1 | ind | fallback fixo em arquivo existente: G1..G10 aprovam, só a B1 reprova | código 1; G1,G2,G3,G4,G5,G6,G7,G8,G9,G10 PASS; só B1 web/src/api/client.ts | código 1; G1 PASS, G2 PASS, G3 PASS, G4 PASS, G5 PASS, G6 PASS, G7 PASS, G8 PASS, G9 PASS, G10 PASS, B1 FAIL; lista: B1 web/src/api/client.ts | APROVADO |
| B2-POS-001 | B2 | pos | código atual, com o worker corrigido (linha de base PASS) | nenhuma linha nova da regra; estado não piora | código 0; B2 PASS; novas: nenhuma | APROVADO |
| B2-POS-002 | B2 | pos | serviço novo que depende do contrato do repositório (import sem "type", usado só como tipo) | nenhuma linha nova da regra; estado não piora | código 0; B2 PASS; novas: nenhuma | APROVADO |
| B2-POS-003 | B2 | pos | import type do modelo do Prisma num serviço e no domínio | nenhuma linha nova da regra; estado não piora | código 0; B2 PASS; novas: nenhuma | APROVADO |
| B2-POS-004 | B2 | pos | job novo em api/src/jobs/ (raiz de composição) ligando um repositório concreto | nenhuma linha nova da regra; estado não piora | código 0; B2 PASS; novas: nenhuma | APROVADO |
| B2-NEG-001 | B2 | neg | exemplo B2-a: job novo com o próprio PrismaClient | código 1; B2 api/src/jobs/contagem-falhas.ts | código 1; B2 FAIL; novas: B2 api/src/jobs/contagem-falhas.ts | APROVADO |
| B2-NEG-002 | B2 | neg | exemplo B2-b: serviço com o repositório concreto | código 1; B2 api/src/services/relatorio-service.ts | código 1; B2 FAIL; novas: B2 api/src/services/relatorio-service.ts | APROVADO |
| B2-NEG-003 | B2 | neg | job importando o módulo de conexão (repositories/prisma) | código 1; B2 api/src/jobs/limpeza.ts | código 1; B2 FAIL; novas: B2 api/src/jobs/limpeza.ts | APROVADO |
| B2-GEN-001 | B2 | gen | require('@prisma/client') em pasta nova (api/src/utils/) | código 1; B2 api/src/utils/banco.ts | código 1; B2 FAIL; novas: B2 api/src/utils/banco.ts | APROVADO |
| B2-GEN-002 | B2 | gen | import() dinâmico de repositories/prisma numa integração | código 1; B2 api/src/integrations/auditoria.ts | código 1; B2 FAIL; novas: B2 api/src/integrations/auditoria.ts | APROVADO |
| B2-GEN-003 | B2 | gen | reexportação: export * from '@prisma/client' no domínio | código 1; B2 api/src/domain/banco.ts | código 1; B2 FAIL; novas: B2 api/src/domain/banco.ts | APROVADO |
| B2-GEN-004 | B2 | gen | subcaminho @prisma/client/runtime/library e .prisma/client | código 1; B2 api/src/services/valores.ts · B2 api/src/services/cliente-gerado.ts | código 1; B2 FAIL; novas: B2 api/src/services/cliente-gerado.ts · B2 api/src/services/valores.ts | APROVADO |
| B2-GEN-005 | B2 | gen | arquivo de teste importando o repositório concreto como valor | código 1; B2 api/src/services/contagem.extra.test.ts | código 1; B2 FAIL; novas: B2 api/src/services/contagem.extra.test.ts | APROVADO |
| B2-GEN-006 | B2 | gen | reexportação do repositório concreto por um barrel em pasta nova | código 1; B2 api/src/acesso/index.ts | código 1; B2 FAIL; novas: B2 api/src/acesso/index.ts | APROVADO |
| B2-ERR-001 | B2 | err | tsPreCompilationDeps de volta a true (B2 perderia a marcação de tipo) → ERROR | código 2; B2 em ERROR/BLOCKED | código 2; B2 ERROR | APROVADO |
| B2-ERR-002 | B2 | err | tsPreCompilationDeps false → ERROR | código 2; B2 em ERROR/BLOCKED | código 2; B2 ERROR | APROVADO |
| B2-ERR-003 | B2 | err | regra b2-* rebaixada para "warn" → ERROR | código 2; B2 em ERROR/BLOCKED | código 2; B2 ERROR | APROVADO |
| B2-ERR-004 | B2 | err | origem ampliada com pathNot ^api/src/services/ → ERROR | código 2; B2 em ERROR/BLOCKED | código 2; B2 ERROR | APROVADO |
| B2-ERR-005 | B2 | err | preCompilationOnly removido (import type passaria a ser acusado) → ERROR | código 2; B2 em ERROR/BLOCKED | código 2; B2 ERROR | APROVADO |
| B2-ERR-006 | B2 | err | dependency-cruiser ausente do node_modules da cópia → nunca PASS | código 2; B2 em ERROR/BLOCKED | código 2; B2 ERROR | APROVADO |
| B2-IND-001 | G1, G2, G3, G4, G5, G6, G7, G8, G9, G10, B2 | ind | worker volta a usar a conexão direto: G1..G10 aprovam, só a B2 reprova | código 1; G1,G2,G3,G4,G5,G6,G7,G8,G9,G10 PASS; só B2 api/src/jobs/triage-worker.ts | código 1; G1 PASS, G2 PASS, G3 PASS, G4 PASS, G5 PASS, G6 PASS, G7 PASS, G8 PASS, G9 PASS, G10 PASS, B2 FAIL; lista: B2 api/src/jobs/triage-worker.ts | APROVADO |
| B3-POS-001 | B3 | pos | código atual, com a página de detalhe corrigida (linha de base PASS) | nenhuma linha nova da regra; estado não piora | código 0; B3 PASS; novas: nenhuma | APROVADO |
| B3-POS-002 | B3 | pos | página nova usando funções de web/src/api/ | nenhuma linha nova da regra; estado não piora | código 0; B3 PASS; novas: nenhuma | APROVADO |
| B3-POS-003 | B3 | pos | fetch, storage e API_URL dentro de web/src/api/ (arquivo novo) | nenhuma linha nova da regra; estado não piora | código 0; B3 PASS; novas: nenhuma | APROVADO |
| B3-POS-004 | B3 | pos | limite: createObjectURL, window.location, tipo WebSocket, parâmetro chamado fetch, string "localStorage" | nenhuma linha nova da regra; estado não piora | código 0; B3 PASS; novas: nenhuma | APROVADO |
| B3-NEG-001 | B3 | neg | exemplo B3-a: página com fetch + API_URL | código 1; B3 web/src/pages/ExportarPage.tsx | código 1; B3 FAIL; novas: B3 web/src/pages/ExportarPage.tsx | APROVADO |
| B3-NEG-002 | B3 | neg | exemplo B3-b: componente lendo localStorage via window | código 1; B3 web/src/components/Sessao.tsx | código 1; B3 FAIL; novas: B3 web/src/components/Sessao.tsx | APROVADO |
| B3-GEN-001 | B3 | gen | globalThis.fetch e self["fetch"] numa página | código 1; B3 web/src/pages/status.ts | código 1; B3 FAIL; novas: B3 web/src/pages/status.ts | APROVADO |
| B3-GEN-002 | B3 | gen | XMLHttpRequest, WebSocket e EventSource num componente | código 1; B3 web/src/components/AoVivo.tsx | código 1; B3 FAIL; novas: B3 web/src/components/AoVivo.tsx | APROVADO |
| B3-GEN-003 | B3 | gen | sessionStorage em utilitário novo | código 1; B3 web/src/utils/rascunho.ts | código 1; B3 FAIL; novas: B3 web/src/utils/rascunho.ts | APROVADO |
| B3-GEN-004 | B3 | gen | import do módulo de configuração inteiro (namespace) num componente | código 1; B3 web/src/components/Rodape.tsx | código 1; B3 FAIL; novas: B3 web/src/components/Rodape.tsx | APROVADO |
| B3-GEN-005 | B3 | gen | pasta nova (web/src/features/) com fetch direto | código 1; B3 web/src/features/busca/buscar.ts | código 1; B3 FAIL; novas: B3 web/src/features/busca/buscar.ts | APROVADO |
| B3-GEN-006 | B3 | gen | pacote cliente HTTP (axios) importado numa página | código 1; B3 web/src/pages/integracao.ts | código 1; B3 FAIL; novas: B3 web/src/pages/integracao.ts | APROVADO |
| B3-GEN-007 | B3 | gen | desestruturação de window ({ localStorage }) | código 1; B3 web/src/utils/sessao.ts | código 1; B3 FAIL; novas: B3 web/src/utils/sessao.ts | APROVADO |
| B3-ERR-001 | B3 | err | regra desligada ("off") → ERROR | código 2; B3 em ERROR/BLOCKED | código 2; B3 ERROR | APROVADO |
| B3-ERR-002 | B3 | err | exceção "allow" ampliada para web/src/pages → ERROR | código 2; B3 em ERROR/BLOCKED | código 2; B3 ERROR | APROVADO |
| B3-ERR-003 | B3 | err | bloco da B3 restrito a .tsx (files) → ERROR (sondas .ts sem a regra) | código 2; B3 em ERROR/BLOCKED | código 2; B3 ERROR | APROVADO |
| B3-IND-001 | G1, G2, G3, G4, G5, G6, G7, G8, G9, G10, B3 | ind | página de detalhe volta a ler localStorage: G1..G10 aprovam, só a B3 reprova | código 1; G1,G2,G3,G4,G5,G6,G7,G8,G9,G10 PASS; só B3 web/src/pages/TicketDetailPage.tsx | código 1; G1 PASS, G2 PASS, G3 PASS, G4 PASS, G5 PASS, G6 PASS, G7 PASS, G8 PASS, G9 PASS, G10 PASS, B3 FAIL; lista: B3 web/src/pages/TicketDetailPage.tsx | APROVADO |
