# 06 — Indicadores, comparação antes/depois e baseline de robustez do isolamento

> Passo 16 · 2026-12-03. Só números observados nas rodadas registradas em `passo-16/evidencias/` (`antes`, `antes-r2`, `depois`, `reg`). Unidade de avaliação definida antes de cada taxa. Uma taxa de 100% vale **só para os cenários avaliados**. Índice: [README](README.md).

## 1. Contagens (rodada "depois")

| Indicador | Valor | Origem |
|---|---|---|
| Cenários planejados | 37 | `catalogo.json` |
| Executados | 35 | ENV-001/002 NOT RUN (plataforma) |
| Aprovados / reprovados / bloqueados / inconclusivos | 35 / 0 / 0 / 0 | `resultados.json` |
| Cópias usadas | 4 instâncias (A clone, B worktree, C caminho prefixo, D nunca subida) + 1 link simbólico | IDN-001 |
| Subidas sobrepostas (assíncronas) | 15, incluindo 3 cópias ao mesmo tempo (CON-001) e 2 na mesma cópia (CON-003) | logs `*-up-async.log` |
| Subidas e descidas no total | 39 subidas (24 + 15 sobrepostas), 23 descidas | logs numerados `*-up*.log`, `*-down*.log` |
| Colisões provocadas | 9: PRT-001, PRT-002, PRT-003, CON-004 ×3, IDN-002 (`BALCAO_INSTANCE`), IDN-003 (projeto impostor), PRC-002 (trava) | cenários |
| Falhas localizadas injetadas | 12 (seção 2.2) | cenários |
| Interferências confirmadas | 0 | — |
| Operações da cópia preservada durante a derrubada/falha da outra | 220 (73 em LFC-001, 69 em LFC-004, 78 em FLT-002), 0 falhas | `resultados.json` |
| Verificações de persistência cruzada | DAT-001: 2 sentidos × (criar, atribuir, resolver, ler pelo id na outra cópia, conferir no banco das duas) = 10 verificações; LFC-005: seed recriada só em C | DAT-001, LFC-005 |
| Jobs avaliados | 9 chamados (3 por cópia) em JOB-001, 9/9 triados pelo worker da origem, 0 cruzados; JOB-002: worker de A parado, B triado, A pendente até voltar | `JOB-001-tabela.json` |
| Execuções concorrentes dos gates | 12 (GAT-001: 3; GAT-004: 3 rodadas × 3 cópias) + GAT-002: 50 execuções (25 violações × A e B) + GAT-003: 8 + GAT-005/006 | logs `*-gates-*.log` (83 arquivos) |
| Encerramentos independentes | LFC-001 (A desce, B opera), LFC-004 (B desce, A opera), LFC-002 (`down` repetido e de cópia nunca subida), LFC-005 (`--purge` de C) | — |
| Recuperações | 10 (seção 2.3) | — |
| Deficiências corrigidas | 2 (DEF-ISO-01, DEF-ISO-02) | [05](05-deficiencias-e-correcoes.md) |
| Testes de regressão adicionados | Suíte `test:isolation:adversarial` (37 cenários); 3 cenários ligados às deficiências | — |
| Recursos abandonados pelo harness | 0 containers, 0 processos, 0 volumes das cópias; recursos de controle 5/5 intactos | `leftovers`, `control.intactAtEnd`, `cleanup` |
| Recursos abandonados pela suíte | Volumes anônimos dos containers criados pela própria suíte (controle e impostor), não conferidos na rodada; corrigido (TDD-ISO-06) e verificado na rodada de verificação | [05 §3](05-deficiencias-e-correcoes.md#3-falhas-do-próprio-teste-não-são-deficiências-do-produto) |
| Incidentes reais registrados | 2 (INC-013, INC-014) | `docs/incidentes.md` |
| Retentativas de transporte | 1 (`UND_ERR_SOCKET` numa sondagem de saúde de B, refeita com sucesso) | `transportRetries` |

## 2. Taxas

Populações comparáveis: "antes" usa o código de `c9387aa`. Para os 9 cenários que falharam na primeira rodada, vale o resultado de "antes-r2" (mesmo código, suíte corrigida), porque as 6 falhas do teste não dizem nada sobre o produto. GAT-002 não foi reexecutado em antes-r2; o valor de "antes" vem dos **dados brutos** da matriz (`101-GAT-002-matriz.json`: A reprovou e B aprovou nas 25; só a conferência do arquivo citado de G9 falhou, TDD-ISO-02).

### 2.1. Não interferência

Unidade: cenário conclusivo cujo oráculo verifica se outra cópia ou um recurso externo ficou intacto (33 cenários: todos menos IDN-001, CFG-001, ENV-001/002). Interferência = um comando, falha ou recurso de uma cópia mudou o estado ou o comportamento de outra cópia ou de recurso externo.

| | Numerador | Denominador | Taxa |
|---|---|---|---|
| Antes | 32 | 33 | 97,0% |
| Depois | 33 | 33 | 100% |

A única interferência antes foi PRC-002: um processo de C bloqueou a operação de A (DEF-ISO-02). PRT-001/002 não entram aqui como interferência: o impostor e a outra cópia ficaram intactos; o defeito foi de readiness (seção 2.3 e linha "colisões tratadas sem segurança").

### 2.2. Contenção de falhas

Unidade: falha localizada injetada numa cópia. Falhas: PRC-001 (registros forjados), PRC-003 (SIGKILL da subida), CFG-003 (`.env` inválido), FLT-001 (banco parado por fora), FLT-002 (timeout de readiness), JOB-002 (worker parado), GAT-005 (ferramenta ausente e configuração quebrada), PRT-001, PRT-002, PRT-003 (porta tomada), IDN-002 (`BALCAO_INSTANCE` conflitante), IDN-003 (projeto Compose impostor). Contida = outras cópias e recursos externos sem mudança e funcionais.

| | Numerador | Denominador | Taxa |
|---|---|---|---|
| Antes | 12 | 12 | 100% |
| Depois | 12 | 12 | 100% |

Nenhuma falha ficou "não observável" nem fora do contrato.

### 2.3. Recuperação

Unidade: cenário com falha e procedimento documentado (`npm run up`, ou desfazer a causa e `npm run up`), avaliado pelo estado READY **e** por verificação funcional (login, dados preservados ou triagem). Cenários: IDN-002, PRT-001, PRT-002, PRC-001, PRC-003, CFG-003, FLT-001, FLT-002, JOB-002, LFC-003.

| | Numerador | Denominador | Taxa |
|---|---|---|---|
| Recuperação pelo procedimento — antes | 10 | 10 | 100% |
| Recuperação pelo procedimento — depois | 10 | 10 | 100% |
| Colisão de porta resolvida **na mesma subida**, sem READY falso (PRT-001/002/003) — antes | 1 | 3 | 33% |
| Idem — depois | 3 | 3 | 100% |

### 2.4. Isolamento dos gates

Unidade: violação ou situação em que se verifica se o efeito ficou só na cópia correspondente. Diferente do recall e do mutation score do Passo 15 (detecção); aqui se mede independência da execução.

| Grupo | Unidades | Antes | Depois |
|---|---|---|---|
| G1–G10 (GAT-002, violação em A, B de controle) | 19 | 19 | 19 |
| B1–B3 (GAT-002) | 6 | 6 | 6 |
| Inversão (GAT-003, violação em B, A de controle) | 4 | 4 | 4 |
| Concorrência (GAT-001: 1 rodada limpa; GAT-004: 3 rodadas com violação só em A) | 4 | 4 | 4 |
| Falhas operacionais localizadas (GAT-005: ferramenta ausente; configuração quebrada) | 2 | 2 | 2 |
| Executor chamado de outra pasta (GAT-006) | 1 | 1 | 1 |
| **Total** | **36** | **36 (100%)** | **36 (100%)** |

Independência de relatórios e temporários: cada execução usa `mkdtemp` próprio (`balcao-gates-<id>-`), todos removidos ao fim (GAT-001/004); nenhum arquivo foi alterado na cópia de controle (`git status` limpo).

## 3. Antes e depois (populações iguais, seção 2)

| Indicador | Antes | Depois | Variação |
|---|---|---|---|
| Cenários de produto reprovados (35 executáveis) | 3 (PRT-001, PRT-002, PRC-002) | 0 | −3 |
| Interferências confirmadas | 1 | 0 | −1 |
| Colisões tratadas sem segurança (READY falso / diagnóstico enganoso) | 2 | 0 | −2 |
| Falhas de contenção | 0 | 0 | 0 |
| Recuperações inadequadas (na mesma subida) | 2 | 0 | −2 |
| Recursos abandonados pelo harness | 0 | 0 | 0 |
| Interferências nos gates | 0 | 0 | 0 |

## 4. Regressões

| Verificação | Antes do Passo 16 (`c9387aa`) | Depois | Classificação | Evidência |
|---|---|---|---|---|
| `npm run gates` (G1–G10, B1–B3) | Código 0, 13/13 PASS | Código 0 | PRESERVADO | EVD-P16-001, `reg/EVD-P16-REG-gates.log` |
| `npm run test:gates` (executor) | 80/80 (P15) | 80/80 | PRESERVADO | `reg/EVD-P16-REG-test-gates.log` |
| `npm run test:adversarial` (P15) | 72/72 (P15) | 72/72 | PRESERVADO | `reg/EVD-P16-REG-test-adversarial.log` |
| `npm run test:env` | 29/29 (P14) | 29/29 | PRESERVADO | `reg/EVD-P16-REG-test-env.log` |
| `npm run test:isolation` (P6, inclui caixa-preta A/B) | 26/26 (25 OK + ISO-009 N/A) | 26/26 (25 OK + ISO-009 N/A), caixa-preta 51/51 em A e B | PRESERVADO | EVD-P16-002, `reg/EVD-P16-REG-test-isolation*` |
| Unitários da API | Aprovados (G3 na baseline, EVD-P16-001) | 52/52 | PRESERVADO | `reg/EVD-P16-REG-api-unit.log` |
| Kit oficial em candidato limpo | 19/19 (P15) | 19/19 barradas, código 0; exemplos B1–B3 6/6 | PRESERVADO | `reg/EVD-P16-REG-kit.log` |
| Lockfiles (4) | hashes da baseline | iguais | PRESERVADO | ART-002 + `sha256sum` |

Kit em clone descartável com as alterações do Passo 16 commitadas só no clone (`git status` limpo), porque a rodada GAT-005 mexe temporariamente em configuração de ferramenta. `npm run gates` foi repetido na cópia de trabalho final (código 0).

## 5. Baseline de robustez do isolamento

| Informação | Resultado |
|---|---|
| Revisão candidata | `c9387aa` + alterações do Passo 16 (sem commit; diff em `passo-16/passo-16.patch`) |
| Arquitetura | Um Postgres por cópia (Compose `balcao-<id>`), API, worker e front como grupos de processos registrados, portas por id na faixa 20000–32767, estado em `<raiz>/.balcao/` |
| Identidade | `slug-sha256(realpath)[0..8]`; mesmo nome, worktree, caminho prefixo e link simbólico corretos (IDN-001) |
| Propriedade | Rótulo `working_dir` (Docker), PID + líder de grupo + linha de comando + binário dentro de `<raiz>/` (processos e trava, com separador), **dono do socket em escuta** (portas, P16) |
| Compartilhados autorizados | Daemon Docker, imagem `postgres:16`, caches npm, objetos Git e `core.hooksPath` das worktrees, faixa de portas ([02](02-inventario-e-propriedade.md)) |
| Inicialização concorrente | 3 cópias ao mesmo tempo READY (CON-001), mesma cópia em paralelo coordenada pela trava (CON-003), porta explícita igual: uma sobe e a outra falha com erro claro, 3/3 (CON-004) |
| Persistência | Sem vazamento nos dois sentidos (DAT-001); seed por cópia (LFC-005) |
| Workers | 9/9 triados na origem, 0 cruzados; worker parado não é suprido pelo de outra cópia (JOB-001/002) |
| Gates | 36/36 unidades isoladas |
| Encerramento | A e B descem uma de cada vez com a outra atendendo 73 e 69 operações sem falha |
| Contenção | 12/12 |
| Recuperação | 10/10 pelo procedimento; 3/3 colisões resolvidas na própria subida |
| Deficiências obrigatórias pendentes | 0 |
| Limitações | Só Linux com dockerd; sem Windows/WSL nem macOS/Docker Desktop (ENV-001/002); `unknown` sem `/proc` e `lsof` (L-ISO-02); não é fronteira de segurança contra processo hostil do mesmo usuário ([07](07-limites-riscos-e-proxima-etapa.md)) |

Baselines anteriores preservadas: Passo 4 (original), Passo 6 (isolamento, 26 cenários), Passo 15 (robustez do enforcement).
