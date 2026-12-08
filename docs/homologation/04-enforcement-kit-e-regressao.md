# 04 — Enforcement, kit oficial e regressão

## 1. Comando oficial de gates

`npm run gates` em A e B (simultâneos), código 0, "Resultado integral: APROVADO — todas as regras do catálogo foram executadas e aprovadas"; 11 unidades, 13 regras, 0 violações. As ferramentas são resolvidas nos `node_modules` do clone (`typescript@5.9.3, api/node_modules`, `eslint@10.16.0`, `vitest@5.0.3`, `knip@6.50.0`), com o `PATH` do avaliador sem nenhuma delas. `npm run gates -- --list`: 13 regras (10 oficiais, 3 próprias obrigatórias), 11 unidades (HOM-GATE-002). O código 0 foi conferido junto com o catálogo completo, não sozinho.

## 2. G1 a G10

| Gate | Ferramenta real | Executado? | Resultado | Evidência |
|---|---|---|---|---|
| G1 | TypeScript `tsc` (api e web) | Sim | PASS; violação plantada no kit e nos commits do Fluxo 7 → `G1 <arquivo>` | HOM-ISO-GATES-001, HOM-KIT-001 |
| G2 | ESLint + integridade da configuração | Sim | PASS; kit e Fluxo 7 → `G2` | idem |
| G3 | Vitest (unitários da API) | Sim | PASS (52 testes) | idem |
| G4 | dependency-cruiser | Sim | PASS; inédita `http/hom-gen-db.ts` (Prisma com alias) → `G4` | HOM-GATE-004 |
| G5 | ESLint | Sim | PASS; inédita `const { env } = process` → `G5` | idem |
| G6 | dependency-cruiser | Sim | PASS; inédita `import type { Request } from 'express'` → `G6` | idem |
| G7 | dependency-cruiser | Sim | PASS; inédita `import('openai')` dinâmico → `G7` | idem |
| G8 | dependency-cruiser | Sim | PASS; inédita página importando `api/src/config/env` → `G8` | idem |
| G9 | dependency-cruiser | Sim | PASS; kit (ciclo na API e no front) | HOM-KIT-001 |
| G10 | knip + integridade | Sim | PASS; todo arquivo novo sem uso → `G10`; kit (arquivo, dependência, export) | idem |

## 3. Gates próprios

| Gate | Propriedade protegida | Ferramenta | Resultado | Evidência |
|---|---|---|---|---|
| B1 | Nenhum valor de instância fixo (endereço, porta, URL de banco, pasta) fora de `config/` | ESLint (plugin do harness) | PASS; exemplos B1-a/b e inédita em `integrations/` → `B1` | HOM-GATE-003/004 |
| B2 | Banco só pelos repositórios, ligados nas raízes de composição | dependency-cruiser | PASS; exemplos B2-a/b → `B2` | idem |
| B3 | Rede, sessão e URL da API do front só em `web/src/api/` | ESLint | PASS; exemplos B3-a/b e inédita `globalThis.fetch` num componente → `B3` | idem |

O catálogo executável (`--list`) bate com as especificações `docs/specifications/gates/` e com o README §5–§6: nenhuma regra omitida.

## 4. Exemplos de violação do README §7

| Gate | Mutação documentada | Detecção | Restauração | Status |
|---|---|---|---|---|
| B1 | `cp …B1-a…/relatorio-url.ts.modelo web/src/api/relatorio-url.ts` | código 1, `B1` (+ `G10`) | `rm` → código 0 | PASS |
| B1 | `cp …B1-b…/espelho-anexos.ts.modelo api/src/services/espelho-anexos.ts` | código 1, `B1` (+ `G10`) | idem | PASS |
| B2 | `cp …B2-a…/contagem-falhas.ts.modelo api/src/jobs/contagem-falhas.ts` | código 1, `B2` (+ `G10`) | idem | PASS |
| B2 | `cp …B2-b…/relatorio-service.ts.modelo api/src/services/relatorio-service.ts` | código 1, `B2` (+ `G10`) | idem | PASS |
| B3 | `cp …B3-a…/ExportarPage.tsx.modelo web/src/pages/ExportarPage.tsx` | código 1, `B3` (+ `G10`) | idem | PASS |
| B3 | `cp …B3-b…/Sessao.tsx.modelo web/src/components/Sessao.tsx` | código 1, `B3` (+ `G10`) | idem | PASS |

Feito à mão (clone D, revisão `9358e67`, mesmo código e mesmas configurações de `dae63f3`) e com `npm run gates:exemplos` (clone B em `dae63f3`, 6/6; clones D e E, 6/6). `git status` limpo depois de cada um. A linha `G10` vem junto (arquivo novo sem uso), como o README avisa; a detecção que conta é a da regra própria.

## 5. Generalização

Sete violações com nomes, pastas e formas que não existem no kit nem nos exemplos (HOM-GATE-004), todas detectadas pela regra esperada e desfeitas (código volta a 0, árvore limpa): desestruturação de `process` (G5), `PrismaClient` com alias na camada HTTP (G4), `import type` do Express num serviço (G6), `import('openai')` dinâmico (G7), `globalThis.fetch` num componente (B3), URL de banco fixa em `integrations/` (B1), página do front importando a API (G8, que também derrubou `G1`: o front não compila o arquivo da API). A suíte adversarial (`test:adversarial`, 72 casos) passou inteira dentro da regressão.

## 6. Kit oficial

| Item | Valor |
|---|---|
| Revisão | `dae63f3` (Clone A); repetido em `9358e67` (D) e `81aa9f8` (E) |
| Comando | `bash kit-gates/verificar.sh . "npm run gates"` |
| Cenários | 19 (G01-a … G10-c) |
| Resultado | linha de base aprovada; **19/19 barradas**; código 0 em A, D, E e na camada `kit` da regressão completa |
| Integridade | hash do índice e do conteúdo de `kit-gates/` iguais antes e depois (`3a771fdc…`, `095110b2…`); nenhum arquivo do kit alterado em nenhuma revisão (`git diff dae63f3 81aa9f8 -- kit-gates` vazio) |
| Restauração | `git status` vazio depois do kit |

Nenhuma configuração de ferramenta de gate foi alterada neste passo; mesmo assim o kit foi reexecutado em cada revisão.

## 7. Hook de pre-commit (Fluxo 7)

| Revisão | Clone | Commit com erro de tipo | Commit com variável sem uso | Configuração do hook | Status |
|---|---|---|---|---|---|
| `dae63f3` | C (novo, do GitHub), depois de `npm run up` | **passou** (`hint: … hook was ignored because it's not set as executable`) | **passou** | `core.hooksPath=.githooks`; o arquivo roda `--only G1,G2,G4…B3` | **FAIL** |
| `9358e67` (simulada: só `+x`) | D (novo) | bloqueado, `G1 api/src/services/teste-hook.ts` | bloqueado, `G2 …` | idem | PASS |
| `81aa9f8` (simulada: `+x` + correções) | E (novo) | bloqueado, `G1` | bloqueado, `G2` | idem | PASS |

## 8. Regressões

Executadas no Clone A como o README §11 manda (`npm run test:regression -- --full`) e as suítes do executor no Clone B:

| Suíte | Baseline anterior (P17/P18) | Resultado no clone novo (`dae63f3`) | Status |
|---|---|---|---|
| `tsc` api/web, build do front | 0 erros, build OK | idem | PASS |
| Unitários da API | 52/52 | 52/52 | PASS |
| Integração | 7/7 | 7/7 | PASS |
| Funcional HTTP | 21 + 1 XFAIL | 20 + **1 FAIL** + 1 XFAIL; reexecuções 21 + 1 XFAIL | **FAIL intermitente do teste** (INC-016) |
| Caixa-preta | 51/51 | 51/51 | PASS |
| Navegador | 5/5 | NOT RUN (DEF-HOM-02); 5/5 com o pacote visível | PASS após correção |
| Gates | 13/13 | 13/13 | PASS |
| `test:env` | 29/29 | 29/29 | PASS |
| `test:isolation` | 26 + 1 N/A | 26 + 1 N/A | PASS |
| `test:adversarial` | 72/72 | 72/72 | PASS |
| `test:isolation:adversarial` | 35 PASS, 2 NOT RUN | 35 PASS, 2 NOT RUN (Windows/Docker Desktop) | PASS |
| Kit (camada da regressão) | 19/19 | 19/19 | PASS |
| `test:gates` | 80/80 | 80/80 | PASS |
| `test:mandatory` | 131/131 | 131/131 | PASS |
| `test:custom` | 68/68 | 68/68 | PASS |

**INC-016 (REG-FUNC-008).** O cenário lê as estatísticas (`s0`), cria dois chamados que falham na triagem e exige "sem triagem +2". Se havia chamado de outro cenário (ou de outra pessoa) ainda pendente em `s0`, o worker o triava no meio e o saldo dava +1: falha sem defeito do produto. Reproduzido 3/3 criando três chamados logo antes do cenário (HOM-REG-002). Correção: ler `s0` só quando a contagem "sem triagem" fica estável por mais de um ciclo do worker; a asserção não mudou. Depois: 3/3 PASS na mesma reprodução, suíte funcional 21 + 1 XFAIL contra A, e 10/10 camadas no clone E (HOM-REG-003, HOM-REV-005). Detalhe em [INC-016](../incidentes/INC-016.md).

Na revisão simulada `81aa9f8` (clone E) rodou a regressão sem `--full` (10/10 camadas, inclusive navegador 5/5), o kit e os exemplos; as suítes longas não foram repetidas porque as correções não tocam `harness/env/`, `harness/gates/`, configurações nem código do produto (validação proporcional, doc 07 §3).

## 9. Integridade das verificações

Nenhum gate removido ou desligado, nenhuma regra enfraquecida, nenhum teste ignorado, nenhuma fixture ou resultado esperado do kit alterado, nenhuma supressão (`git grep` vazio). A única mudança em teste (REG-FUNC-008) espera a linha de base estabilizar e mantém a mesma asserção.
