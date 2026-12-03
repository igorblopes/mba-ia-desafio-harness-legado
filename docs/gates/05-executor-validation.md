# 05 — Validação do Executor

> 2026-12-02, container Linux (Ubuntu 24.04, Node 22.23.5, npm 10.9.9, Git, Docker 29.9). Comando: `npm run test:gates` (`node:test`, embutido no Node; nenhuma dependência nova). Evidências brutas: pasta `passo-7/evidencias/` dos arquivos do projeto (fora do repositório, como nos Passos 4–6).
> **O que estes testes provam:** a orquestração (contexto, catálogo, execução, classificação, consolidação, códigos). **O que não provam:** que alguma regra G1–G10 detecta violações reais — isso é o Passo 8 (kit) e o Passo 15 (adversarial).

## 1. Tipos de teste

| Tipo | Onde | Usa |
|---|---|---|
| Orquestração (unitário) | `harness/gates/tests/unit.test.mjs` | Funções dos módulos com entradas controladas |
| Orquestração (integração) | `harness/gates/tests/integration.test.mjs` | `runCli()` real em processo separado (`tests/fixtures/cli.mjs`), ferramenta fictícia `tests/fixtures/emit.mjs`, catálogos com regras `X1..X15`/`B99`, raiz temporária **com espaço no caminho** |
| Comando oficial | `integration.test.mjs` (descrição "comando oficial") | `harness/gates/run.mjs` + `registry.mjs` de verdade |
| Cópias | `harness/gates/tests/copies.test.mjs` | Clone + `git worktree` descartáveis, `run.mjs` e `tests/fixtures/copy-cli.mjs` (mesmo `resolveContext()`), ferramenta fictícia `marker-scan.mjs` |
| Ferramenta real (sem registrar) | EVD-P7-080 | `resolveTool()` + `runProcess()` com `tsc`/`vitest` de uma cópia instalada |
| Efetividade do harness | kit (`kit-gates/verificar.sh`) | Resultado esperado: 0/19 (nenhuma regra) |

As fixtures ficam só em `harness/gates/tests/`; o catálogo oficial não as referencia (teste `EXEC-029`), e `run.mjs` não aceita outro catálogo nem por opção nem por variável de ambiente.

## 2. Resultado dos testes (EVD-P7-010)

| Componente / grupo | Arquivo | Testes | Aprovados | Reprovados |
|---|---|---|---|---|
| Context Resolver | unit | 2 | 2 | 0 |
| Gate Registry + validação | unit | 11 | 11 | 0 |
| Execution Planner + argumentos | unit | 4 | 4 | 0 |
| Resolução de ferramentas | unit | 5 | 5 | 0 |
| Process Runner | unit | 5 | 5 | 0 |
| Classificação, consolidação, código | unit | 16 | 16 | 0 |
| (limpeza) | unit | 1 | 1 | 0 |
| Fluxo positivo | integração | 2 | 2 | 0 |
| Violações e falhas | integração | 7 | 7 | 0 |
| Integridade do catálogo / aprovação artificial | integração | 8 | 8 | 0 |
| Execução parcial e uso | integração | 3 | 3 | 0 |
| Caminhos | integração | 1 | 1 | 0 |
| Interrupção | integração | 1 | 1 | 0 |
| Extensibilidade | integração | 1 | 1 | 0 |
| Comando oficial | integração | 3 | 3 | 0 |
| Erro interno do executor | integração | 1 | 1 | 0 |
| Cópias A/B | cópias | 6 | 6 | 0 |
| **Total** | | **77** | **77** | **0** |

Rodado várias vezes durante o desenvolvimento (76/76 antes do teste de erro interno, 77/77 depois) e na rodada de evidência: 77/77 (≈ 4 s). Nenhum teste bloqueado ou pulado.

## 3. Matriz EXEC (cenários do pedido)

| ID | Cenário | Requisito | Procedimento (teste) | Esperado | Observado | Código | Status |
|---|---|---|---|---|---|---|---|
| EXEC-001 | Resolução da raiz | RF-07, isolation/10 §5 | unit "EXEC-001", chamado com `cwd` fora da cópia | Raiz da cópia do script, conferida pelo Git | Raiz correta, aviso de cwd externo, id `slug-hash8` | — | APROVADO |
| EXEC-002 | Catálogo válido | RF-07 | unit "EXEC-002" | Aceito, padrões aplicados | Sem erros; timeout 300000, exitCodes {0}/{1} | — | APROVADO |
| EXEC-003 | Catálogo vazio | RF-11, QA-08 | unit + integração "EXEC-003" | Falha explícita | `[omissão] catálogo vazio` + regras ausentes | 2 | APROVADO |
| EXEC-004 | ID duplicado | RF-07 | unit + integração "EXEC-004" | Erro de configuração | `id duplicado` (regra e unidade) | 2 | APROVADO |
| EXEC-005 | Regra obrigatória ausente | RF-12, T1 | unit + integração "EXEC-005" | Integral não aprovada | `[omissão] regra obrigatória X2 ausente`, nada executado | 2 | APROVADO |
| EXEC-006 | Regra pendente | RF-12 | unit + integração "EXEC-006" | Incompleto | `NOT IMPLEMENTED`, `INCOMPLETO`, "isto NÃO é aprovação" | 2 | APROVADO |
| EXEC-007 | Ferramenta disponível | RO-12, RT-08 | integração "EXEC-007" (`node_modules/fake-tool`) + EVD-P7-080 (`tsc`, `vitest` reais) | Execução efetiva | Executada via `bin` do pacote local | 0 | APROVADO |
| EXEC-008 | Ferramenta ausente | QA-08, Q-32 | unit + integração "EXEC-008" | Falha operacional | `BLOCKED — ferramenta eslint não instalada em node_modules` + "npm run up" | 2 | APROVADO |
| EXEC-009 | Verificação válida | RF-11 | unit "EXEC-009" | PASS | PASS | 0 | APROVADO |
| EXEC-010 | Violação simulada | RF-09, RF-11 | integração "EXEC-010/013" | FAIL | `X1 src/a.ts` como última linha; mensagem original no diagnóstico | 1 | APROVADO |
| EXEC-011 | Erro operacional | QA-08 | integração "EXEC-011" (código 2 fora do contrato) | ERROR | `ERROR — código 2 fora do contrato`; stderr preservado; ERROR prevalece sobre FAIL | 2 | APROVADO |
| EXEC-012 | Múltiplos gates aprovados | RF-07 | integração "EXEC-012" | Sucesso no escopo controlado | `APROVADO`, 2 de 2 unidades, 2 PASS | 0 | APROVADO |
| EXEC-013 | Um gate reprovado | RF-08, RF-11 | integração "EXEC-010/013" | Falha agregada | `REPROVADO`; a outra unidade rodou (PASS) | 1 | APROVADO |
| EXEC-014 | Gate obrigatório não executado | RF-08 | unit "EXEC-014" + interrupção (u2 `NOT RUN`) | Integral não aprovada | `NOT RUN` → `ERRO`/`INTERROMPIDO` | 2 / 130 | APROVADO |
| EXEC-015 | Saída padrão | QA-11 | integração "EXEC-015/016" | Preservada | Bloco `stdout original` | 2 | APROVADO |
| EXEC-016 | Saída de erro | QA-11 | integração "EXEC-015/016" | Preservada | Bloco `stderr original` | 2 | APROVADO |
| EXEC-017 | Timeout | QA-08 | unit + integração "EXEC-017" (800 ms, com neto) | Falha controlada | `ERROR — excedeu o tempo limite`; processo e neto encerrados; unidade seguinte rodou | 2 | APROVADO |
| EXEC-018 | Interrupção | RF-08 | integração "EXEC-018" (`SIGINT` real no processo) | Incompleta e falha | `INTERROMPIDO`; unidade em curso `ERROR`, seguinte `NOT RUN`; processo e neto encerrados; temporários removidos | 130 | APROVADO |
| EXEC-019 | Diretório inválido | QA-08 | integração "EXEC-019" | Falha acionável | `ERRO [catálogo] ... diretório de execução pasta-que-nao-existe não existe`; nada executado | 2 | APROVADO |
| EXEC-020 | Gate individual desconhecido | — | unit + integração "EXEC-020" | Falha de uso | `ERRO [uso]: regra desconhecida em --only: X7` | 2 | APROVADO |
| EXEC-021 | Execução parcial | RF-07 | integração "EXEC-021" | Identificada | `PARCIAL ... não é a validação integral`; X1 `SKIPPED` | 0 | APROVADO |
| EXEC-022 | Cópias A e B | RO-05, isolation/10 §5 | cópias "EXEC-022" | Contextos independentes | Raízes e ids distintos; chamada de B a partir de A usa B, com aviso | 2 / 2 | APROVADO |
| EXEC-023 | Falha só na A | RO-05 | cópias "EXEC-023" | B preservada | A: `X1 api/src/services/marcador-teste-gates.ts` (1); B: aprovado (0); A restaurada: 0; `git status` limpo | 1 / 0 | APROVADO |
| EXEC-024 | Concorrência | RO-05 | cópias "EXEC-024": 3 rodadas de A×A×B simultâneas | Sem interferência | Resultados corretos nas 9 execuções; 9 pastas temporárias distintas, todas removidas | 1 / 1 / 0 | APROVADO |
| EXEC-025 | Novo gate de teste | QA-17 | integração "EXEC-025" | Integração localizada | `B99` com outra ferramenta (pacote) só por entradas no catálogo; `FAIL`, contada como própria, linha `B99 src/sub dir/novo.ts detalhe da regra` | 1 | APROVADO |
| EXEC-026 | Ambiente parado | RF-07, architecture/06 §1.4 | cópias "EXEC-026" (sem `.env`, `node_modules`, `.balcao`, Docker) + EVD-P7-026 (outra cópia no ar) + regressão REG-13/14/16 | Verificações independentes rodam | Executadas nos três estados | 0 / 2 | APROVADO |
| EXEC-027 | Lockfiles | RO-08 | cópias "EXEC-027/028" + kit | Nenhuma alteração | Hashes iguais antes/depois nas duas cópias | — | APROVADO |
| EXEC-028 | Código-fonte | RO-11 | cópias "EXEC-027/028" (`git ls-files -s`, `git status`) | Nenhuma alteração | Índice e working tree idênticos | — | APROVADO |
| EXEC-029 | Catálogo oficial incompleto | RF-12 | unit "EXEC-029" + integração "EXEC-029/030" | Nenhuma aprovação artificial | G1..G10 `NOT IMPLEMENTED`, 0 unidades, `INCOMPLETO` | 2 | APROVADO |
| EXEC-030 | Resultado consolidado | RF-09 | integração "EXEC-012", "EXEC-029/030" | Contagens coerentes | Contagens = estados impressos e unidades executadas | — | APROVADO |

Limpeza de todos os cenários: raízes e cópias em `os.tmpdir()` removidas pelos próprios testes (`after`), marcador removido em `finally`.

## 4. Falhas silenciosas investigadas

| Situação que poderia virar sucesso | Proteção | Teste |
|---|---|---|
| Ferramenta inexistente | `BLOCKED` (preflight) | EXEC-008 |
| Comando inválido (args não textuais, marcador desconhecido, `tool` incompleta) | Catálogo inválido | unit "comandos inválidos" |
| Configuração exigida ausente | `requires` → catálogo inválido | unit "referências inválidas" |
| Catálogo vazio | `[omissão]` | EXEC-003 |
| Regra removida do catálogo | Completude contra `OFFICIAL_RULES` | EXEC-005 |
| Regra "desabilitada" | Não existe campo; campo desconhecido invalida | unit "não existe campo para desligar regra" |
| Regra declarada mas não implementada | `NOT IMPLEMENTED` → 2; incoerência de estado detectada | EXEC-006, unit "estado incoerente" |
| Processo que não iniciou | `spawnError` → `ERROR` | unit "falha de inicialização" |
| Processo interrompido / morto por sinal | `ERROR` + `INTERROMPIDO` | EXEC-018, "terminou pelo sinal" |
| Código mascarado (violação sem achado, aprovação com achado, código fora do contrato) | `ERROR` | unit "código mascarado", EXEC-011, "ausência de saída" |
| Achado de regra não mapeada | `ERROR` (nunca descartado) | unit "achado de regra não mapeada" |
| Execução parcial apresentada como integral | Rótulo `PARCIAL` no cabeçalho e no resultado | EXEC-021 |
| Resultado reutilizado / artefato desatualizado | `{tmp}` exclusivo por execução; relatório ausente = `ERROR` | "relatório esperado em {tmp} não gerado", "artefatos temporários" |
| Escopo de arquivos vazio | `scanned === 0` → `ERROR` (quando a ferramenta informa; senão, estratégia por gate no Passo 8) | "escopo de arquivos inesperadamente vazio" |
| Saída gigante truncada | `ERROR` | unit "saída acima do limite" |
| Exceção interna do executor (que, sem tratamento, faria o Node sair com 1 = "violações") | Unidade `ERROR`; fora de unidade, `ERRO [interno]` com código 2 | "erro interno" |
| Catálogo de teste no comando oficial | `run.mjs` rejeita `--catalog`; variável de ambiente ignorada | "o comando oficial não pode ser apontado..." |

São 17 situações de aprovação indevida, todas prevenidas e cobertas por teste.

## 5. Comando oficial contra o catálogo oficial

```text
$ npm run gates          (cópia de trabalho do container, d4a5205 + Passo 7)
[G1]..[G10]  NOT IMPLEMENTED
Regras implementadas 0 · Unidades executadas 0 de 0 · PASS 0 · FAIL 0 · ERROR 0 · BLOCKED 0 · NOT IMPLEMENTED 10
Resultado integral: INCOMPLETO — 10 regra(s) obrigatória(s) sem implementação ... (código 2)
-- Violações (0) --
(nenhuma violação listada pelas regras que rodaram; isto NÃO é aprovação, veja o resultado acima)
```

É o comportamento correto nesta etapa: sem nenhuma regra implementada, qualquer código 0 seria aprovação artificial. Saída completa: EVD-P7-020.

## 6. Kit (`kit-gates/`) — EVD-P7-070 e 071

Rodado numa cópia limpa da revisão candidata (clone + commit local descartável), sem alterar o kit:

| Rodada | Linha de base | Violações | Resultado por violação | Código do kit | `git status` depois |
|---|---|---|---|---|---|
| `bash kit-gates/verificar.sh . "npm run gates"` | falhou, código 2 (aviso do kit) | 19 | 19 × `sem o arquivo` (código 2 dos gates) | 1 | limpo |
| `... "npm run gates" G4` | idem | 2 | 2 × `sem o arquivo` | 1 | limpo |

Comparação com a baseline (Passos 4–6, kit com `true`): antes, 19 × `NÃO BARRADA` (código 0); agora, nenhuma violação passa como aprovada, mas nenhuma é barrada **pela regra**, porque não há regra. Compatibilidade **planejada** (formato, códigos, comando sem interação, working tree intacto) comprovada; compatibilidade **efetiva** (barrar com ID e arquivo) depende do Passo 8.

## 7. Limitações da validação

- Executado em Linux (container). Windows nativo não suportado pelo enunciado; WSL do Igor não validado (Q-27, Q-41). No Windows nativo o encerramento por timeout/interrupção atinge só o processo direto (sem grupo de processos POSIX).
- Nenhuma ferramenta real de gate registrada: os adaptadores reais (tsc, ESLint, Vitest, depcruise, knip) e seus códigos de saída são validados no Passo 8.
- Desempenho do comando integral (QA-15) só é mensurável com as regras do Passo 8.

## 8. Validação adversarial (Passo 15)

`npm run test:adversarial` (72 cenários) ataca catálogo, configuração, ambiente, código de saída, interação de violações, resultado obsoleto, diretório de trabalho e cópias concorrentes, além das regras. Deficiências do executor achadas e corrigidas: unidade obrigatória removível (DEF-ADV-08 → `REQUIRED_UNITS`, EXEC-033) e ambiente do usuário quebrando a saída das ferramentas (DEF-ADV-09 → `TOOL_ENV_DENY`). Fronteira aceita: `NODE_OPTIONS` no processo do executor (TB-01). Resultados: [adversarial-validation/04](../adversarial-validation/04-robustez-do-executor.md). Depois de mudar qualquer gate, rode também esta suíte.
