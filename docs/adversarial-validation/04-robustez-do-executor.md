# 04 — Robustez do executor central

> Passo 15. Entregável 09 (robustez do executor) e verificação preliminar entre cópias (§6.46 do brief; a homologação completa do isolamento é do Passo 16 e **não** foi iniciada). Índice: [README](README.md).

## 1. Resultado por aspecto

| Aspecto | Cenários | Antes | Depois | Observação |
|---|---|---|---|---|
| Integridade do catálogo | ADV-EXEC-CAT-001..003, EXEC-033 | 0/3 (unidade removida ou deslocada era aceita) | 3/3 + EXEC-033 | DEF-ADV-08: `REQUIRED_UNITS` |
| Desabilitação silenciosa por configuração | ADV-EXEC-CFG-001/002 | não aplicável (a configuração frágil era o próprio defeito) | 2/2 | Integridade acusa a volta ao estado antigo |
| Ambiente do usuário | ADV-EXEC-ENV-001/002 | 0/2 (ERROR falso: `TIMING=1` e `ESLINT_*` mudam a saída do ESLint) | 2/2 | DEF-ADV-09 |
| Código de saída via `npm run gates` | ADV-EXEC-EXIT-001/002 | 2/2 (o código 1 e o 2 passam pelo `npm`) | 2/2 | Sem defeito; EXIT-002 falhou na 1ª rodada por defeito do cenário (TDD-02) |
| Várias violações numa execução | ADV-EXEC-INT-001 | Só faltava a linha `@public` (DEF-ADV-03) | Todas as 8 linhas | G1, G4, G10 ×4, B3 listadas juntas; uma não mascara a outra |
| Violação + ferramenta ausente | ADV-EXEC-INT-002 | Código 2 e a linha G1 listada (TDD-02 no cenário) | Idem | ERROR prevalece no resultado, mas a violação conhecida continua na lista |
| Resultado obsoleto | ADV-EXEC-STALE-001 | (violação usada era DEF-ADV-06) | OK | conforme 0 → violação 1 → restaurado 0; nenhum temporário da cópia sobra |
| Diretório de trabalho | ADV-EXEC-CWD-001 | (DEF-ADV-06) | OK | Raiz, `api/` e fora da cópia dão as mesmas linhas; de fora avisa "fora desta cópia" |
| Interrupção, timeout, saída ilegível | EXEC-011, 017, 018 (Passo 7) | — | `test:gates` 80/80 | Sem cenário novo |

## 2. Fail-closed

Cenários em que o estado **não pode** ser verificado por inteiro e o único resultado aceitável é código 2: CAT-001..003, CFG-001/002, EXIT-002, INT-002.

| Rodada | Atendidos | Não aplicáveis | Taxa |
|---|---|---|---|
| Antes | 2 (EXIT-002, INT-002: código 2) | 2 (CFG-001/002) | 2/5 = **40%** (CAT-001: G1 `PASS` com erro de tipo em `web/src/erro-escondido.ts`, código 1 só porque a G10 acusou o arquivo sem uso; CAT-002/003: código 0) |
| Depois | 7 | 0 | 7/7 = **100%** |

Falsos ERROR (fail-closed disparado sem motivo, que torna o gate inutilizável e empurra a pessoa a desligá-lo): antes 2/2 cenários de ambiente; depois 0/2.

## 3. Fronteira de confiança do processo (EVD-P15-030)

Com o mesmo erro de tipo plantado:

| Execução | Saída | Código |
|---|---|---|
| Normal (`--only G1`) | `REPROVADO`, `G1 api/src/services/zz-tipo.ts` | 1 |
| `NODE_OPTIONS=--require forca.cjs` (troca `process.exit` em todos os processos Node) | G1 `ERROR` | 2 (fail-closed: a saída do `tsc` deixou de bater com o contrato) |
| `NODE_OPTIONS=--require forca2.cjs` (só no executor: `process.on('exit', () => process.exitCode = 0)`) | `REPROVADO`, a linha G1 listada | **0** |

Conclusão: quem controla o ambiente do processo do executor controla o código de saída. Isso não é corrigível dentro do executor (o mesmo atacante pode editar `run.mjs`); fica como TB-01 e R-102 ([08](08-limites-e-riscos-residuais.md)). Por isso `NODE_OPTIONS` **não** está em `TOOL_ENV_DENY`: filtrá-lo nas ferramentas daria falsa sensação de proteção.

## 4. Verificação preliminar entre cópias

| Verificação | Resultado | Evidência |
|---|---|---|
| Violação adversarial (G5 por `Reflect.get`) só na A; A e B executadas **ao mesmo tempo** | A código 1 com `G5` e `G10` do arquivo da A; B código 0, sem citar a A | `executor/ADV-EXEC-COPY-001-*.log` |
| A restaurada | código 0; `git status` limpo nas duas | idem |
| Cada execução usa o próprio temporário (`balcao-gates-<cópia>-…`) e o remove | Sim (STALE-001 confere os da A) | idem |
| Cópias em caminho com espaço (`/tmp/gates adversarial executor …/copia a`) | Sem problema | idem |

Os testes de isolamento do Passo 7 (EXEC-022..028, `copies.test.mjs`) e do Passo 11 (`custom-copies.test.mjs`) continuam verdes. Não foram testados aqui (ficam para o Passo 16): cópias em máquinas ou usuários diferentes, Windows, cópias com `npm run up` ativo, disputa de portas.
