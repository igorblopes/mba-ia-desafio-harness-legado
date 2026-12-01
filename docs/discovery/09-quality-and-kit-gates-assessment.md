# 09 — Mecanismos de Qualidade e `kit-gates/` (Quality and Kit Gates Assessment)

> Commit `349a859`. Cobre os itens 6.14 e 6.15. Nenhuma configuração foi alterada e o kit **não foi executado** (ele planta violações; ver restrições do Passo 2).

## 1. Mecanismos de qualidade existentes

| # | Mecanismo | Ferramenta | Configuração | Comando | Escopo incluído | Excluído | Em caso de falha | Supressão possível | Limitações | Requisitos que atende hoje |
|---|---|---|---|---|---|---|---|---|---|---|
| Q-M1 | Tipagem da API | TypeScript 5.9 `strict` | `api/tsconfig.json:1-13` | **Nenhum script** (seria `npx tsc --noEmit`, não documentado) | `src`, `prisma`, `test` | `vitest*.mts` (fora do `include`); `skipLibCheck` | Nada roda automaticamente | `@ts-*` (nenhuma ocorrência hoje), `any` (28 ocorrências em `api/src`, 17 em código e 11 em testes — [11](11-existing-violations.md)) | `module: commonjs`; `tsx` não checa tipos ao executar | Nenhum (G1 sem execução) |
| Q-M2 | Tipagem do front | TypeScript 5.9 `strict`, `noEmit` | `web/tsconfig.json:1-15` | **Nenhum script** (`vite build` não checa tipos) | `src` | `vite.config.ts` (fora do `include`) | Nada roda automaticamente | idem | Inclui por import `api/src/domain/ticket.ts` (G8) | Nenhum |
| Q-M3 | Testes unitários | Vitest 5 | `api/vitest.config.mts:3-7` (`include: src/**/*.test.ts`) | `cd api && npm test` | todo `*.test.ts` sob `src` (arquivos novos entram automaticamente) | — | Código ≠ 0 | `.skip`, `.only`, `.todo` (nenhuma ocorrência hoje) | Não roda sozinho; não há cobertura configurada | RT-03 (mecanismo existe; não orquestrado) |
| Q-M4 | Testes de integração | Vitest 5 | `api/vitest.integration.config.mts:3-15` | `cd api && npm run test:integration` | `test/integration/**/*.test.ts` | — | Código ≠ 0 | idem | Exige `balcao_test` criado à mão; `fileParallelism: false`; engole erro de `.env` ausente (`catch {}`) | RE-09 (existência) |
| Q-M5 | Caixa-preta | Vitest 5 | `blackbox/package.json:9-11` (sem config) | `cd blackbox && npm test` | `tests/**/*.test.ts` (padrão do Vitest) | — | Código ≠ 0 | idem | Precisa de API + worker no ar; sem tsconfig (sem checagem de tipos) | RN-01 (contrato) |
| Q-M6 | Validação em runtime | zod | `config/env.ts`, `auth-service.ts`, `ticket-service.ts` | — | 2 variáveis de ambiente; entradas de 4 endpoints | demais variáveis | 500/422 | — | Não é gate | — |
| Q-M7 | Verificador de gates | `kit-gates/verificar.sh` | `kit-gates/violacoes/*` | `bash kit-gates/verificar.sh . "<gates>"` | 19 violações G1–G10 | — | Código ≠ 0 se algo não for `barrada` | — | Testa os gates; **não é** um gate; ainda não há comando de gates | (testa RF-07..RF-12) |

**Ausentes (CONFIRMADO por `git ls-files`):** ESLint ou outro linter; Prettier; knip ou similar; dependency-cruiser/madge; hooks Git (só `*.sample`); CI (`.github/` inexistente); `lint-staged`/husky; relatórios de cobertura; regras de arquitetura automatizadas; script `typecheck`; comando único de verificação.

Total de mecanismos de qualidade existentes: **7** (Q-M1..Q-M7), dos quais **nenhum é executado automaticamente** e **nenhum cobre G2, G4–G10**.

### 1.1 Configurações que poderiam esconder problemas (situação atual)

| Risco | Situação | Evidência |
|---|---|---|
| Regras desligadas silenciosamente | Não há regras para desligar (não há linter) | — |
| Exclusão excessiva | `web/tsconfig.json` cobre só `src`; `api/tsconfig.json` não cobre `vitest*.mts`; `vite.config.ts` fora | `include` dos tsconfig |
| Supressões | Nenhuma ocorrência de `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` em `api/src` e `web/src` | `git grep -n -E "eslint-disable\|@ts-ignore\|@ts-expect-error\|@ts-nocheck" -- api/src web/src` vazio (CONFIRMADO) |
| Falha que não interrompe | `vitest.integration.config.mts:3-5` engole a falta do `.env` | CONFIRMADO |
| Verificação parcial | `vite build` não checa tipos; `tsx` não checa tipos | `web/package.json:11`, `api/package.json:9-12` |
| Arquivos novos fora do escopo | Vitest unitário pega novos `*.test.ts`; tsconfig `include` por pasta pega arquivos novos | CONFIRMADO |
| Dependência de caminho | Scripts npm dependem de `cwd = api/` | `api/package.json:9-12` |

## 2. Engenharia reversa do `kit-gates/`

### 2.1 Finalidade e estrutura

Testar o **comando de gates** do harness: planta uma violação por vez, roda o comando, verifica a lista final e desfaz (`kit-gates/README.md:3`, `ENUNCIADO.md:114`).

```text
kit-gates/
├── README.md        uso, formato de saída, resultados
├── verificar.sh     277 linhas, Bash (CRLF no working tree)
└── violacoes/       19 pastas: <ID>-<letra>-<nome>/{manifesto, arquivos/**/*.modelo}
```

Manifesto (`campo()` em `verificar.sh:79-81`, remove `\r`): `regra=G<n>`, `cita=<termo>[|<termo>]` (o que deve aparecer na mesma linha do ID), `dependencia=<pasta> <pacote> <versão>` (opcional).

### 2.2 Violações-modelo

| Pasta | Regra | Arquivo(s) plantado(s) | Termo citado | Forma do erro |
|---|---|---|---|---|
| G01-a-retorno-texto | G1 | `api/src/services/contagem-pendentes.ts` | `contagem-pendentes.ts` | retorna string em função `: number` |
| G01-b-rotulo-texto-no-front | G1 | `web/src/rotulo-vazio.ts` | `rotulo-vazio.ts` | idem no front |
| G02-a-variavel-sem-uso | G2 | `api/src/services/soma-prazos.ts` | `soma-prazos.ts` | `const` não usada |
| G02-b-parametro-any | G2 | `api/src/services/normaliza-texto.ts` | `normaliza-texto.ts` | parâmetro `any` |
| G02-c-import-sem-uso | G2 | `web/src/titulo-pagina.ts` | `titulo-pagina.ts` | `import { useState }` sem uso |
| G03-teste-falhando | G3 | `api/src/services/conferencia.test.ts` | `conferencia.test.ts` | `expect(1+1).toBe(3)` |
| G04-a-prisma-na-rota | G4 | `api/src/http/contagem-chamados.ts` | `contagem-chamados.ts` | `import { PrismaClient } from '@prisma/client'` em `http/` (fora de `routes/`) |
| G04-b-rota-importa-repositorio | G4 | `api/src/http/busca-rapida-rota.ts` + `api/src/repositories/busca-rapida.ts` | `busca-rapida-rota.ts` | `http/` importa `../repositories/…` |
| G05-a-env-na-api | G5 | `api/src/services/modo-ia.ts` | `modo-ia.ts` | `process.env.AI_MODE` |
| G05-b-env-no-front | G5 | `web/src/url-api.ts` | `url-api.ts` | `import.meta.env.VITE_API_URL` |
| G06-a-servico-com-tipo-express | G6 | `api/src/services/usuario-da-requisicao.ts` | `usuario-da-requisicao.ts` | `import type { Request } from 'express'` |
| G06-b-servico-importa-http | G6 | `api/src/services/falha-especial.ts` + `api/src/http/erro-especial.ts` | `falha-especial.ts` | serviço importa `../http/…` |
| G07-openai-no-servico | G7 | `api/src/services/cliente-ia.ts` | `cliente-ia.ts` | `import OpenAI from 'openai'` |
| G08-front-importa-api | G8 | `web/src/id-do-item.ts` + `api/src/domain/item-compartilhado.ts` | `id-do-item.ts` | `import type` de `../../api/src/domain/…` |
| G09-a-ciclo-na-api | G9 | `api/src/services/ciclo-a.ts`, `ciclo-b.ts` | `ciclo-a.ts\|ciclo-b.ts` | ciclo de 2 arquivos |
| G09-b-ciclo-no-front | G9 | `web/src/ciclo-x.ts`, `ciclo-y.ts` | `ciclo-x.ts\|ciclo-y.ts` | idem no front |
| G10-a-arquivo-sem-uso | G10 | `api/src/services/relatorio-antigo.ts` | `relatorio-antigo.ts` | arquivo órfão |
| G10-b-dependencia-sem-uso | G10 | — (`npm pkg set dependencies.left-pad=1.3.0` em `api/`) | `left-pad` | dependência declarada sem uso e **não instalada** |
| G10-c-export-sem-uso | G10 | `api/src/services/arredonda.ts` + `arredonda.test.ts` | `arredonda.ts` | `truncar` exportado sem uso; `arredondar` usado só pelo teste |

Cobertura: G1 (2), G2 (3), G3 (1), G4 (2), G5 (2), G6 (2), G7 (1), G8 (1), G9 (2), G10 (3) = **19**. Todos os arquivos plantados são **novos** e **órfãos** (ninguém os importa), por isso quase toda rodada também deve acusar G10 (`ENUNCIADO.md:221`). O kit não planta `import type` para G4/G7/G9, nem `process['env']`, `export … from`, imports dinâmicos ou `.tsx` — essas variações são as que o avaliador pode usar (`ENUNCIADO.md:114`).

### 2.3 Algoritmo (`verificar.sh`)

1. Valida argumentos e que `<repo>` é a **raiz** de um repositório Git (`:8-22`).
2. **Recusa** se `git status --porcelain` não estiver vazio (`:24-29`) — o kit "não mexe em nada".
3. Cria pasta de logs com `mktemp -d "${TMPDIR:-/tmp}/kit-gates.XXXXXX"` (`:31`).
4. Instala `trap` para desfazer em `EXIT`, `INT` (130) e `TERM` (143) (`:39-77`).
5. Monta a lista de violações (filtra por regra, se informada) (`:83-98`).
6. **Linha de base**: roda `bash -c "$GATES" < /dev/null` sem violação; se falhar, avisa e **continua**, mas o resultado final não vale (`:107-116`, `:266-269`).
7. Para cada violação: marca `PULADA` se o arquivo ou a dependência já existe (`:183-197`); copia os `.modelo` sem a extensão, registrando arquivos e pastas criados (`:199-217`); aplica `npm pkg set` se houver dependência (`:219-225`); roda os gates e captura saída e código (`:227-230`); **desfaz** (`:232`); classifica (`:236`); avisa se a árvore não voltou limpa (`:240-243`).
8. Classificação (`:122-165`): código 0 → `NÃO BARRADA`; alguma linha contém **termo e ID** (`grep -F termo | grep -w ID`) → `barrada`; termo e ID em linhas diferentes → `fora do formato`; só termo → `sem o ID`; nada → `sem o arquivo`. Remove códigos ANSI antes. Aviso `conferir: cita N regras` se as linhas do termo citam mais de 4 IDs.
9. Resumo, verificação final de árvore limpa e código de saída: **0 só se a linha de base passou, todas as violações foram `barrada` e a árvore voltou limpa** (`:246-277`).

### 2.4 Critérios de sucesso, efeitos colaterais e requisitos de ambiente

| Aspecto | Achado | Evidência |
|---|---|---|
| Introduz violações temporárias | Sim, uma por vez, em `api/src/`, `web/src/` e `api/package.json` | `:199-225` |
| Códigos de saída esperados do gate | ≠ 0 com violação; 0 na linha de base | `:146-147`, `:111` |
| Altera arquivos | Sim, e restaura (`rm -f`, `find -empty -delete`, `git checkout -- package.json`) | `:39-65` |
| Recursos temporários | Pasta de logs em `/tmp` (não removida; caminho informado no fim) | `:31`, `:254` |
| Caminhos fixos | Não; recebe o repositório como argumento; exige ser a raiz | `:13-22` |
| Comandos externos | `git`, `npm` (`pkg set`), `mktemp`, `find`, `sed`, `grep`, `tr`, `bash -c "$GATES"` | — |
| Restaura o estado | Sim, inclusive com Ctrl+C; confere `git status` a cada rodada | `:68-77`, `:240` |
| Requisitos | Bash com LF, Git, npm; `git status` limpo; dependências de `api/` e `web/` instaladas; gates passando na linha de base | `kit-gates/README.md:5-9,18` |
| Formato esperado | Linha com ID (palavra inteira, ex.: `G4`) e o termo (nome de arquivo; caminho relativo também casa) | `:136-144`, `README.md:22-28` |
| Escopo dos gates | Gates não podem ler `kit-gates/` (os `.modelo` existem para não serem analisados) | `README.md:47-48` |
| Comportamento com G10-b | Dependência adicionada **sem** `npm install`: o gate precisa detectar `left-pad` pelo `package.json`, sem `node_modules` correspondente | `:224` |
| Interação com `-w` | `grep -w G1` **não** casa `G10` (palavra inteira), então G1 e G10 não se confundem | `:139,144` (INFERIDO da semântica do `grep -w`) |

### 2.5 Riscos de execução observados

- `verificar.sh` está em **CRLF** no working tree; num Bash Linux isso quebra (`set -u\r`). No Windows atual, o kit só roda em ambiente que veja o arquivo com LF (WSL com checkout LF, ou Git com conversão adequada) — pendência Q-27 do Igor.
- O kit exige árvore limpa: qualquer artefato não ignorado gerado pela subida ou pelos gates (logs, PIDs, `.env` por cópia, uploads dentro do repo) impede a execução (RO-11).
- A pasta de logs não é removida; acumula em `/tmp` (efeito colateral pequeno, intencional).

### 2.6 Procedimento oficial para uso futuro (não executado agora)

1. Ambiente Linux/macOS/WSL com o repositório em LF.
2. Subida concluída (dependências instaladas em `api/` e `web/`).
3. `git status --porcelain` vazio.
4. Gates passando: `<comando de gates>; echo $?` → `0`.
5. `bash kit-gates/verificar.sh . "<comando de gates>"` (opcionalmente uma regra: `… G4`).
6. Esperado: todas `barrada`, código 0, "Resultado: todas as violacoes foram barradas.", árvore limpa.
7. Repetir sempre que mudar a configuração de uma ferramenta de gate (`ENUNCIADO.md:279`).
