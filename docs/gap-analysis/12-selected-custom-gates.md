# 12 — Regras Próprias Selecionadas (6.34, 6.36–6.37, 6.42–6.46)

> **Selecionadas e especificadas; nenhuma implementada.** Conformidade "observada" abaixo vem de sondas descartáveis, não de um gate registrado (6.42).

## 1. Catálogo

| Regra | Nome | Gap | Ferramenta | Propriedade protegida | Prioridade | Spec |
|---|---|---|---|---|---|---|
| **B1** | Sem valor de instância fixo fora de `config/` | GAP-001 | ESLint + plugin local (`balcao/b1-valor-de-instancia-fixo`) | INV-005: endereços, portas, URL de banco e pastas de dados só da config da cópia | 1 | [B1.md](../specifications/gates/B1.md) |
| **B2** | Banco só pelos repositórios, ligados nas raízes de composição | GAP-002, GAP-003 | dependency-cruiser (`b2-*`, `tsPreCompilationDeps: 'specify'`) | INV-002, INV-003 | 2 | [B2.md](../specifications/gates/B2.md) |
| **B3** | Rede e sessão do front só em `web/src/api/` | GAP-004 | ESLint + plugin local (`balcao/b3-rede-fora-da-camada-api`) | INV-011 | 3 | [B3.md](../specifications/gates/B3.md) |

Identificadores `B<n>`: convenção do projeto desde o Passo 7 (`OWN_RULE_RE`, docs/gates/07 §5), mantida no lugar do `CG-xxx` sugerido pelo roteiro. G1–G10 não mudam.

## 2. Resumo por regra

| Campo | B1 | B2 | B3 |
|---|---|---|---|
| Justificativa | Trava central do brief; causa (código "cópia única") sem proteção para código novo | G4 só cobre `http/`; worker contorna a camada; composição do P9 só por convenção | Página contorna a camada de acesso do front |
| Evidência | VIO-036..038, I-01..I-05, `CLAUDE.md` legado | VIO-041, ADR-015, DEC-P9-01 | VIO-047, `TicketDetailPage.tsx:5,93-95` |
| Permitido | Valores de `config/`; URL relativa; porta interpolada | `import type`/interfaces; repositórios concretos em `composition.ts` e `jobs/` | Funções de `web/src/api/` |
| Proibido | host local + porta, URL com porta, URL de banco, `listen(n)`, `{port:n}`, `/tmp`/`/var` | Prisma em runtime fora de `repositories/`; repositório concreto fora das raízes; módulo de conexão fora de `repositories/` | `fetch`/XHR/WebSocket/EventSource/storage/`API_URL` fora de `web/src/api/` |
| Exceções | `config/` (define a regra) | Raízes de composição (definição); `http/` coberto pela G4 | `web/src/api/`, `web/src/config/` |
| Benefício | Feedback em segundos, sem subir 2 cópias | Unitários sem banco protegidos; uma conexão por processo | Sessão e URL base num lugar |
| Limitação | Valor montado em partes; `os.tmpdir()` | Especificador dinâmico; injeção sem import | Acesso computado |
| Dependências | Ajuste do adaptador ESLint; `config-eslint` | `'specify'` + `config-depcruise` + adaptador depcruise + **remediação do worker** | Ajuste do adaptador ESLint (com B1); **remediação da página** |
| Critério de aceite | [B1 §6](../specifications/gates/B1.md#6-critérios-de-aceite-112) | [B2 §6](../specifications/gates/B2.md#6-critérios-de-aceite-113) | [B3 §6](../specifications/gates/B3.md#6-critérios-de-aceite-114) |

## 3. Escopos de enforcement (6.37)

| Regra | Inclusões | Exclusões | Justificativa | Generalização |
|---|---|---|---|---|
| B1 | `api/src/**`, `web/src/**`: `.ts/.tsx/.mts/.cts`, produção e testes, arquivos não rastreados (o ESLint lê o disco) | `api/src/config/**`, `web/src/config/**` (opção `allow` da regra, como a G5 — **não** `ignores`) | `config/` é onde o valor da cópia é lido e o padrão histórico vive | Qualquer pasta nova é incluída por padrão de diretório |
| B2 | Origem `api/src/**` | Origem `repositories/` (camada permitida) e `http/` (G4); destinos permitidos às raízes | Propriedade é sobre quem fala com o banco | Pastas novas incluídas; `jobs/*.ts` novos são raízes |
| B3 | `web/src/**` | `web/src/api/**`, `web/src/config/**` | Camada de acesso e config | Pastas novas incluídas |

Nenhuma exclusão foi feita para esconder violação existente: as duas violações atuais (worker, página) estão **no escopo** e serão corrigidas (6.37).

## 4. Integração com o executor e obrigatoriedade (6.43, 6.44)

| Item | B1 | B2 | B3 |
|---|---|---|---|
| Categoria | própria, arquitetura/isolamento | própria, arquitetura/persistência | própria, arquitetura do front |
| Obrigatoriedade | Obrigatória no veredito integral | idem | idem |
| Entrada em `rules` | `{ id: 'B1', title: 'Sem valor de instância fixo fora de config/', spec: spec('B1'), status: 'implemented' }` (só no Passo 11) | `B2` idem | `B3` idem |
| Unidade | `eslint` existente: `rules: ['G2','G5','B1','B3']` | `depcruise` existente: `rules: ['G4','G6','G7','G8','G9','B2']` | `eslint` (com B1) |
| Executável / argumentos / cwd | inalterados (`eslint --config eslint.config.mjs ... api web`, cwd `.`) | inalterados (`checks/depcruise.mjs ... api web`) | inalterados |
| Configuração proposta | bloco `balcao/b1` em `eslint.config.mjs` com `files: ['api/src/**','web/src/**']` e a regra em `error` | 3 regras `b2-*` + `tsPreCompilationDeps: 'specify'` em `.dependency-cruiser.cjs` | bloco `balcao/b3` com `files: ['web/src/**']` |
| Adaptador | `adapters/eslint.mjs`: `balcao/b<n>-*` → `B<n>` | `adapters/depcruise.mjs`: `b<n>-*` → `B<n>` (manter fail-closed para nome sem prefixo) | idem B1 |
| Integridade | `config-eslint`: args `G2,G5,B1,B3`; conferir severidade, `allow` e canário com 1 violação B1 | `config-depcruise`: aceitar `'specify'`, conferir `b2-*`, canário | `config-eslint` com canário B3 |
| Diagnóstico | lista final `B1 <arquivo>`; detalhe com o valor e a pasta `config/` certa | `B2 <arquivo>` + destino e caminho correto | `B3 <arquivo>` + função da camada |
| Referência | `docs/specifications/gates/B1.md` | `B2.md` | `B3.md` |

Política: toda regra registrada entra no veredito; regra própria com violação → código 1; desligada/enfraquecida → ERROR (código 2) pela integridade; ausência no catálogo depois de registrada é detectada pelos testes do Passo 11 (cenário de catálogo) — o `OFFICIAL_RULES` continua só com G1–G10 porque o brief não fixa os IDs próprios. **Selecionada ≠ registrada**: até o Passo 11, o resumo continua "próprias: 0".

Observação (OC-P9-03): B1/B3 compartilham a unidade `eslint` com G2/G5 e B2 a `depcruise` com G4/G6–G9; o resumo por regra pode mostrar `FAIL — 0 violação(ões)` quando outra regra da unidade reprova. A lista final continua correta; melhoria do relatório fica no Passo 15 (GAP-018).

## 5. Impacto nos agentes (6.45)

| Regra | Erro que ajuda a prevenir | Feedback esperado | Benefício para o agente | Risco de solução artificial |
|---|---|---|---|---|
| B1 | Endereço/porta/pasta fixos em código novo (AS-07..AS-11) | `B1 arquivo` + "leia de `api/src/config` / `web/src/config`" | Aprende a fronteira de configuração sem subir 2 cópias; desmente o `CLAUDE.md` legado | Mover o literal para `config/` sem ler do ambiente — mitigado pela G5/ISO e pela instrução do P12 |
| B2 | `new PrismaClient()` em job; repositório concreto em serviço (AS-03, AS-04, AS-10) | `B2 arquivo` + "use um repositório e ligue na raiz" | Caminho de composição explícito | Criar repositório "genérico" que expõe o `prisma` — mitigado pela regra do módulo de conexão |
| B3 | Tela nova com `fetch`/token manual (AS-06) | `B3 arquivo` + "use/crie função em `web/src/api/`" | Reaproveita `apiFetch` | Função em `api/` que só repassa `fetch` arbitrário — aceitável (fica na camada) |

## 6. Conformidade atual (6.42)

| Regra | Estado observado | Ocorrências | Componentes | Impacto da correção | Risco de regressão | Estratégia |
|---|---|---|---|---|---|---|
| B1 | CONFORMIDADE OBSERVADA (sonda) | 0 | — | — | — | — |
| B2 | VIOLAÇÕES CONFIRMADAS (sonda) | 1 | `api/src/jobs/triage-worker.ts` | Pequeno (1 arquivo + 1 repositório novo) | Médio-baixo (triagem) | Remediação 11.3 antes de registrar a regra; caixa-preta + Fluxo 3 + ISO |
| B3 | VIOLAÇÕES CONFIRMADAS (sonda) | 2 achados, 1 arquivo | `web/src/pages/TicketDetailPage.tsx` | Pequeno (mover 1 função) | Baixo (download) | Remediação 11.4; navegador nas 2 cópias |

## 7. Documentação futura (6.46)

Cada regra terá, no README (Passo 18) e na spec: nome, ID, propriedade, justificativa, ferramenta, escopo, permitidos, proibidos, exceções, exemplo válido, exemplo de violação **versionado** com o comando de aplicação (`cp harness/violacoes/B<n>-.../arquivos/<caminho>.modelo <caminho>`), comando de verificação (`npm run gates`), diagnóstico esperado, restauração (`rm <caminho>`) e limitações. As specs B1–B3 já têm todos os campos; o Passo 11 troca "planejado" por resultado medido.
