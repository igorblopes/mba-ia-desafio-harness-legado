# 06 — Deficiências, causa raiz, correções e regressão

> Passo 15. Entregáveis 12 (backlog de deficiências) e 13 (remediação e regressão). Cada deficiência foi **confirmada** por um cenário que falhou na rodada "antes" (EVD-P15-010, sobre `086a3fe`) e passou na rodada "depois" (EVD-P15-020). Índice: [README](README.md).

## 1. Backlog

Severidade pela escala do Passo 15 (impacto no enforcement, não no processo de incidentes): **Crítica** = regra obrigatória aprovando violação comum ou sem rodar; **Alta** = falso negativo de forma plausível para um agente; **Média** = forma rebuscada ou falso ERROR; **Baixa** = cosmético.

| ID | Regras | Deficiência | Classe | Severidade | Cenários (antes → depois) | Status |
|---|---|---|---|---|---|---|
| DEF-ADV-01 | G2, G5, B1, B3 | ESLint sem regras para `.js`/`.jsx`/`.mjs`/`.cjs`; a conferência de cobertura só olhava TS | Escopo / configuração | **Crítica** | ADV-G2-SCP-001/002, ADV-G5-SCP-001..003, ADV-B1-SCP-001, ADV-B3-SCP-001 | CORRIGIDA E VALIDADA |
| DEF-ADV-02 | G10 | `project` do knip = `src`/`prisma`/`test`, só TS: arquivo sem uso em pasta nova ou JS órfão não era acusado | Escopo / configuração | Alta | ADV-G10-SCP-001..003 | CORRIGIDA E VALIDADA |
| DEF-ADV-03 | G10 | JSDoc `@public`/`@beta`/`@alias` faz o knip ignorar o export (supressão sem `eslint-disable`) | Supressão | Alta | ADV-G10-SUP-001/002 | CORRIGIDA E VALIDADA |
| DEF-ADV-04 | G1 | `skipLibCheck: true` esconde erro de tipo em `.d.ts` próprio | Escopo / ferramenta | Alta | ADV-G1-SCP-001/002 | CORRIGIDA E VALIDADA |
| DEF-ADV-05 | G5 | Sete formas equivalentes de ler o ambiente passavam (reflexão, chave constante, valor padrão, desestruturação aninhada, apelido por atribuição, descritor, `Reflect.get(import.meta)`) | Semântica | Alta | ADV-G5-SEM-001..007 | CORRIGIDA E VALIDADA |
| DEF-ADV-06 | B1 | Concatenação, constante intermediária, template com constante e `join` passavam (L-B1-01/02) | Semântica | Média | ADV-B1-SEM-001..005 | CORRIGIDA E VALIDADA |
| DEF-ADV-07 | B3 | Apelido do objeto global e `Reflect.get` passavam (L-B3-01) | Semântica | Média | ADV-B3-SEM-001..003 | CORRIGIDA E VALIDADA |
| DEF-ADV-08 | G1 (e todas) | Catálogo aceitava remover ou deslocar unidade obrigatória: sem `tsc-web`, G1 aprovava com erro de tipo no front; sem `config-eslint`, a integridade sumia em silêncio | Catálogo / fail-closed | **Crítica** | ADV-EXEC-CAT-001..003 | CORRIGIDA E VALIDADA |
| DEF-ADV-09 | todas do ESLint | `TIMING=1` ou `ESLINT_*` do ambiente do usuário mudam a saída da ferramenta → ERROR falso (fail-closed correto, mas o gate fica inutilizável) | Ambiente | Média | ADV-EXEC-ENV-001/002 | CORRIGIDA E VALIDADA |

Sem deficiência (robusto já em `086a3fe`): dependency-cruiser (G4, G6–G9, B2) com JS, consultas de tipo, `/// <reference>`, `export *`, JSON, ciclos por tipo e caminhos tortuosos; G3 com `process.exit(0)`; fail-closed com ferramenta ausente; propagação dos códigos 1 e 2 por `npm run gates`; resultado obsoleto, diretório de trabalho e cópias concorrentes.

## 2. Causa raiz

| ID | Causa imediata | Causa raiz | Por que as camadas anteriores não pegaram |
|---|---|---|---|
| DEF-ADV-01 | `files: ['**/*.{ts,tsx}']` em todos os blocos | O Passo 8 tratou "o código" como "o código TypeScript que existe hoje"; `assertCovered` comparava com a mesma lista | Kit e cenários do Passo 8 só plantam `.ts`/`.tsx`; não havia cenário de extensão |
| DEF-ADV-02 | `project` copiado do inventário do Passo 8 | Escopo definido pelas pastas existentes, não pela regra ("nenhum arquivo sem uso em `api/` e `web/`") | `config-knip` exigia exatamente o `project` antigo; canários só em `src` |
| DEF-ADV-03 | `isAlwaysIgnored` do knip 6.50 (`dist/util/tag.js`) | Comportamento padrão da ferramenta não inventariado (o Passo 8 tratou `ignore*` da configuração, não tags no código) | Nenhum cenário de supressão por anotação |
| DEF-ADV-04 | `skipLibCheck: true` | Opção pensada para `node_modules` também pula `.d.ts` do projeto | Nenhum `.d.ts` próprio existe hoje; nenhum cenário |
| DEF-ADV-05 | Regra AST reconhecia formas listadas, não a propriedade "ler o objeto de ambiente" | Enumeração de sintaxes em vez de avaliação do valor | Cenários GEN do Passo 8 cobriam as formas da lista |
| DEF-ADV-06/07 | Regras só olhavam literais e o identificador global | Mesma de DEF-ADV-05; registradas como limitação (L-B1-01/02, L-B3-01) e adiadas | Adiadas de propósito no Passo 11 |
| DEF-ADV-08 | `validateCatalog` validava regras, não unidades | O catálogo é extensível (ADR-009); "regra implementada" = "tem alguma unidade", não "tem as unidades que cobrem todo o escopo" | EXEC-029/031 só tiravam regras |
| DEF-ADV-09 | Ambiente do usuário repassado inteiro às ferramentas | Isolamento do ambiente da ferramenta não estava no contrato do executor | Testes rodam com ambiente limpo |

## 3. Correções (sem relaxar nenhuma regra)

| ID | Arquivos | O que mudou |
|---|---|---|
| DEF-ADV-01 | `eslint.config.mjs`; `harness/gates/adapters/scope.mjs`, `eslint.mjs`, `depcruise.mjs`; `harness/gates/checks/config-integrity.mjs` | Blocos G2/G5/B1/B3 com `ts,tsx,mts,cts,js,jsx,mjs,cjs`; `CODE_EXT` na conferência de cobertura; sondas `.js/.mjs/.cjs/.jsx` em pastas novas; canários G2 (`.js`), G5 (`.mjs`, `.jsx`), B1 e B3 em JS |
| DEF-ADV-02 | `api/knip.json`, `web/knip.json`; `config-integrity.mjs` | `project` = `**/*.{ts,tsx,mts,cts}` + `src/**/*.{js,jsx,mjs,cjs}`; `config-knip` exige esse `project` e tem canários de pasta nova e JS órfão |
| DEF-ADV-03 | `harness/gates/checks/knip-tags.mjs` (novo), `harness/gates/adapters/tags.mjs` (novo), `registry.mjs` | Unidade `knip-tags` (G10): acusa `@public`, `@beta`, `@alias` em blocos JSDoc de `api/` e `web/` |
| DEF-ADV-04 | `harness/gates/checks/tsc.mjs` (novo), `registry.mjs`, `lib/catalog.mjs`, `lib/tools.mjs` | `tsc-api`/`tsc-web` rodam o wrapper (segunda passada só para `.d.ts` próprios); ferramenta `script` com `package` para manter BLOCKED quando o TypeScript falta |
| DEF-ADV-05/06/07 | `harness/gates/eslint-plugin-balcao/index.mjs` (1.2.0) | Avaliação estática compartilhada (`staticValue`, `constInit`, `reflectiveRead`); G5 segue apelidos por atribuição, valor padrão, desestruturação aninhada, colchete; B1 avalia `+`, template, constante e `join`; B3 segue apelidos `const` e reflexão |
| DEF-ADV-08 | `lib/catalog.mjs` (`REQUIRED_UNITS`), `lib/engine.mjs`, `run.mjs` | 11 unidades obrigatórias com regras, cwd, ferramenta e argumentos congelados; ausência = `[omissão]`, diferença = `[configuração]` → código 2 |
| DEF-ADV-09 | `lib/engine.mjs` (`TOOL_ENV_DENY`, `toolEnv`) | `TIMING`, `DEBUG`, `ESLINT_*`, `DEPCRUISE_*`, `KNIP_*`, `VITEST_*`, `TSC_*` removidos do ambiente das ferramentas. `NODE_OPTIONS` mantido de propósito (TB-01) |

Nenhuma regra foi enfraquecida: nenhum `ignore`, nenhuma exclusão de pasta, nenhuma severidade rebaixada; todos os controles positivos do Passo 8, do Passo 11 e deste passo continuam aprovados.

## 4. Defeitos dos próprios cenários (TDD)

Erros na escrita do cenário, não no enforcement. Corrigidos no cenário, registrados aqui e **fora** das métricas.

| ID | Cenário | Defeito | Correção |
|---|---|---|---|
| TDD-01 | ADV-G8-SEM-001 | Apontava para `api/src/domain/types`, que não existe; o `depcruise` não resolve e não há aresta (a G8 não tinha o que acusar) | Alvo real `api/src/domain/ticket` |
| TDD-02 | ADV-EXEC-EXIT-002, ADV-EXEC-INT-002 | Exigiam G10 `BLOCKED`; sem o knip na raiz, `config-knip` também falha e ERROR prevalece (política de [gates/04](../gates/04-result-and-exit-code-policy.md)) | Aceitar ERROR ou BLOCKED (ambos código 2) |
| TDD-03 | ADV-EXEC-STALE-001 | Contava temporários de **qualquer** execução da máquina; uma execução manual paralela em outra cópia deixou o teste vermelho | Filtrar pelo prefixo da cópia A |
| TDD-04 | ADV-EXEC-CWD-001, ADV-EXEC-COPY-001 | Esperavam só B1/G5; a execução é integral e o arquivo novo também não é usado (G10 acusa, corretamente) | Esperar as duas linhas |
| TDD-05 | ADV-EXEC-CAT-003 | A edição casava o texto exato de `registry.mjs` antes da correção; depois dela, deixou de aplicar (a guarda do `apply()` acusou). Mesmo padrão de INC-006 | Edição por padrão do bloco da unidade |
| TDD-06 | ADV-G1-POS-001 | O controle declarava `'*.svg'`, que o `vite/client` já declara: com a correção, o compilador acusa TS2300 (erro real que o `skipLibCheck` escondia). Oráculo errado | Controle sem conflito com bibliotecas (`'*.balcao-modelo'` e `interface Window`) |
| TDD-07 | B3-ERR-003 (suíte do Passo 11) | Edição acoplada à lista de extensões do bloco da B3 | Edição por padrão |

Também mudou um caso **válido** do RuleTester da B1 (Passo 11) que era a forma L-B1-02 (`const port = 1`): virou caso inválido, e o válido passou a ler a porta da configuração ([07 §2](07-kit-e-baseline.md#2-regressões)).

Rodadas: a completa depois das correções (EVD-P15-020) deu 67/72; os 5 cenários afetados por TDD-03..06 foram corrigidos e reexecutados sozinhos (EVD-P15-021, 5/5), sem rodar a suíte inteira de novo.

## 5. Regressão

| Proteção | Onde |
|---|---|
| Cada DEF tem ao menos um cenário que falhava antes e passa depois | `harness/gates/tests/adversarial/scenarios.mjs` (`def: 'DEF-ADV-0N'`) |
| Voltar a configuração a como era é acusado pela integridade | ADV-EXEC-CFG-001 (G5 só TS), ADV-EXEC-CFG-002 (knip `project` antigo) |
| Catálogo sem unidade obrigatória ou com unidade alterada | EXEC-033 (`harness/gates/tests/unit.test.mjs`) e ADV-EXEC-CAT-001..003 |
| Canários novos rodam em toda execução | `config-eslint`, `config-knip` (integridade em todo `npm run gates`) |

Comando: `npm run test:adversarial` (parte do roteiro de regressão em [gates/05](../gates/05-executor-validation.md)).
