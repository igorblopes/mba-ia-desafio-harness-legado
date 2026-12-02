# 06 — Resultados do `kit-gates/`

> O kit **não foi modificado** (hash do conteúdo versionado `git ls-files -s kit-gates | sha256sum` = `3a771fdc201ab940`, igual em todas as execuções; `git diff` vazio em `kit-gates/`). Logs completos em `passo-8/evidencias/kit/` nos arquivos do projeto.

## 1. Como foi executado

- **Comando**: `bash kit-gates/verificar.sh . "npm run gates" [G<n>]`, exatamente como o avaliador.
- **Revisão analisada**: uma cópia candidata descartável (clone da base `5f375e6` + as alterações não commitadas do Passo 8 aplicadas e commitadas **só no clone**, porque o kit exige `git status` limpo), com `node_modules` ligados por hard link.
- **Por que numa cópia**: o kit faz `git stash`/`checkout` e precisa de árvore limpa; a pasta de trabalho guarda o Passo 8 sem commit (pedido do Igor).
- Ao final de cada execução: `git status` da cópia vazio (o kit restaurou tudo).

## 2. Resultado por cenário oficial

| Gate | Cenário oficial | Antes (Passo 7, EVD-P8-003) | Por gate | Kit completo (EVD-P8-030) | Status |
|---|---|---|---|---|---|
| G1 | G01-a-retorno-texto | sem o arquivo (código 2) | barrada | barrada | Barrada |
| G1 | G01-b-rotulo-texto-no-front | sem o arquivo | barrada | barrada | Barrada |
| G2 | G02-a-variavel-sem-uso | sem o arquivo | barrada | barrada | Barrada |
| G2 | G02-b-parametro-any | sem o arquivo | barrada | barrada | Barrada |
| G2 | G02-c-import-sem-uso | sem o arquivo | barrada | barrada | Barrada |
| G3 | G03-teste-falhando | sem o arquivo | barrada | barrada | Barrada |
| G4 | G04-a-prisma-na-rota | sem o arquivo | barrada | barrada | Barrada |
| G4 | G04-b-rota-importa-repositorio | sem o arquivo | barrada | barrada | Barrada |
| G5 | G05-a-env-na-api | sem o arquivo | barrada | barrada | Barrada |
| G5 | G05-b-env-no-front | sem o arquivo | barrada | barrada | Barrada |
| G6 | G06-a-servico-com-tipo-express | sem o arquivo | barrada | barrada | Barrada |
| G6 | G06-b-servico-importa-http | sem o arquivo | barrada | barrada | Barrada |
| G7 | G07-openai-no-servico | sem o arquivo | barrada | barrada | Barrada |
| G8 | G08-front-importa-api | sem o arquivo | barrada | barrada | Barrada |
| G9 | G09-a-ciclo-na-api | sem o arquivo | barrada | barrada | Barrada |
| G9 | G09-b-ciclo-no-front | sem o arquivo | barrada | barrada | Barrada |
| G10 | G10-a-arquivo-sem-uso | sem o arquivo | (no completo) | barrada | Barrada |
| G10 | G10-b-dependencia-sem-uso | sem o arquivo | (no completo) | barrada (`G10 api/package.json left-pad`) | Barrada |
| G10 | G10-c-export-sem-uso | sem o arquivo | (no completo) | barrada | Barrada |

"barrada" no kit significa: código ≠ 0 **e** a saída contém, na mesma linha, o ID da regra e o arquivo da violação ([kit-gates/README](../../../kit-gates/README.md)). Cada log em `kit/EVD-P8-*-kit-logs/` mostra a linha exata (`G4 api/src/http/contagem-chamados.ts`, por exemplo).

Totais: 19/19 barradas no kit completo; 16/16 nas execuções por gate (G1–G9). Nenhuma "passou", nenhuma "sem o arquivo".

## 3. Linha de base do kit

Em todas as execuções o kit avisou: `os gates falharam sem nenhuma violacao (codigo 1)` e encerrou com `Resultado: a linha de base falhou, entao o resultado nao vale.` (código do kit 1).

Isso é **esperado** e não é defeito dos gates: a linha de base roda `npm run gates` sobre o código atual, que ainda tem as violações preexistentes de G2, G4–G10 ([07](07-existing-violations-backlog.md)). A homologação oficial do kit depende do Passo 9 e fica **pendente**.

## 4. Execuções realizadas

| Evidência | Escopo | Barradas | Código do kit |
|---|---|---|---|
| EVD-P8-003-kit-antes | completo, antes do Passo 8 | 0/19 (todas "sem o arquivo", executor em INCOMPLETO) | 1 |
| EVD-P8-G1-kit … EVD-P8-G9-kit | uma execução por gate, ao fim de cada subentrega | 2, 3, 1, 2, 2, 2, 1, 1, 2 | 1 |
| EVD-P8-030-kit-completo | completo, depois de G10 | 19/19 | 1 |

Ordem em relação às mudanças de configuração: o kit de G4 foi executado depois da correção de OC-P8-04 (remoção do `exclude` do dependency-cruiser), e o kit completo rodou com a configuração final de todas as regras.

## 5. Interpretação

- **Efetividade frente ao kit**: comprovada (19/19).
- **Aprovação oficial**: **pendente** — exige a linha de base verde, que só vem com o Passo 9.
- O kit sozinho não basta: as 19 violações são casos conhecidos. A generalização ([05](05-generalization-evidence.md)) mostra que as regras pegam variações que o kit não tem.
