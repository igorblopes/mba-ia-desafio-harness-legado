# 04 — Política de Resultados e Códigos de Saída

> Implementação: [`harness/gates/lib/results.mjs`](../../harness/gates/lib/results.mjs) e [`lib/report.mjs`](../../harness/gates/lib/report.mjs). Contrato de origem: [architecture/06 §1.4](../architecture/06-operational-contracts.md) (0/1/2, com 2 prevalecendo sobre 1).

## 1. Estados por regra

| Estado | Condição | Efeito no agregado | Evidência exigida | Recuperação |
|---|---|---|---|---|
| `PASS` | Todas as unidades da regra executaram, com código de aprovação e sem achados | Neutro | Unidade efetivamente executada | — |
| `FAIL` | Ao menos um achado atribuído à regra, unidades sem erro | Reprova (1) | Achado com arquivo dentro da cópia | Corrigir o código |
| `ERROR` | Alguma unidade da regra em `ERROR` (ver [02 §5](02-gate-execution-contract.md)) | Erro (2) | Causa + saída original | Corrigir configuração/ferramenta |
| `BLOCKED` | Ferramenta da unidade não instalada na cópia | Erro (2) | Pacote e local procurados | `npm run up` |
| `NOT IMPLEMENTED` | Regra sem unidade (`pending`) | Incompleto (2) | Entrada no catálogo | Passo 8 / 11 |
| `NOT RUN` | Unidade não iniciada porque a execução foi interrompida | Erro (2) / interrompido | — | Rodar de novo |
| `SKIPPED` | Execução parcial: regra implementada fora do `--only` | Não entra no veredito parcial | Escopo impresso | Rodar sem `--only` |

Precedência quando uma regra tem várias unidades: `ERROR` > `BLOCKED` > `NOT RUN` > `FAIL` > `PASS`.

## 2. Resultado agregado e código

| Situação | Veredito | Código |
|---|---|---|
| Todas as regras do escopo `PASS` | `APROVADO` | 0 |
| Só violações (todas as regras do escopo verificadas) | `REPROVADO` | 1 |
| Alguma regra do escopo `NOT IMPLEMENTED` | `INCOMPLETO` | 2 |
| Alguma `ERROR`, `BLOCKED` ou `NOT RUN` | `ERRO` | 2 |
| Catálogo vazio ou inválido | `ERRO [catálogo]` (nada executa) | 2 |
| Contexto inválido (fora de uma cópia, Git divergente) | `ERRO [contexto]` | 2 |
| Uso incorreto (opção ou ID desconhecido) | `ERRO [uso]` | 2 |
| `SIGINT` / `SIGTERM` | `INTERROMPIDO` | 130 / 143 |

Precedência: interrompido > erro > incompleto > reprovado > aprovado. Uma regra aprovada nunca compensa outra; o cálculo usa o **conjunto de regras do escopo** (todas do catálogo, que contém obrigatoriamente G1..G10), e não as unidades que rodaram. Escopo sem nenhuma regra nunca aprova.

**Por que incompleto usa 2, e não um código novo:** o contrato de `npm run gates` (architecture/06 §1.4) prevê só 0/1/2, e "regra obrigatória não verificada" é uma condição operacional (o harness não está completo), não uma violação do código. O texto do veredito (`INCOMPLETO` × `ERRO`) diferencia os casos. Decisão registrada como Q-46 para o Igor.

## 3. Execução parcial

`--only G1,G2` calcula o veredito **só sobre as regras selecionadas** e escreve, no cabeçalho e no resultado, `PARCIAL ... não é a validação integral`. É a forma prevista para o hook (perfil de pre-commit, Passo 8.11) e para depuração. Não há opção que omita regras e continue chamando o resultado de integral.

## 4. Formato da saída

```text
== Gates do Balcão ==
Cópia ....... <id da instância>  (<raiz>)
Escopo ...... integral (todas as regras do catálogo) | PARCIAL: ... (não é a validação integral)
[AVISO: ...]

-- Execução --
[<unidade>] executando: <pacote@versão (bin, origem)> (cwd <pasta>, regras <IDs>)
[<unidade>] <ESTADO> <duração>[ — causa]

-- Diagnósticos --            (só unidades que não aprovaram)
[<unidade>] <ESTADO>
  Ferramenta ... / Diretório ... / Argumentos ... / Código ... / Duração ... / Causa ...
  Como resolver  (BLOCKED)    Orientação ... <especificações das regras>
  Achados da regra <ID>: <n>
    <arquivo>:<linha>:<coluna>  <mensagem original da ferramenta>
  --- stdout original --- / --- stderr original ---   (ERROR: saída completa; FAIL: stderr)

-- Regras --
[G1]  <ESTADO>  <título> — <nota>

-- Resumo --
  contagens (oficiais, registradas, implementadas, no escopo, unidades executadas,
  PASS, FAIL, ERROR, BLOCKED, NOT IMPLEMENTED, NOT RUN, SKIPPED, violações, temporários)

Resultado integral|PARCIAL: <VEREDITO> — <motivo> (código N)

-- Violações (N) --
<ID> <arquivo relativo à raiz> [detalhe]
```

Regras do formato (vindas do kit e do enunciado):

1. A lista de violações é a **última** seção; uma linha por (regra, arquivo, detalhe), ID sem zero à esquerda, caminho relativo à raiz com `/`.
2. Fora da lista, nenhuma linha do executor junta um ID de regra e um caminho de arquivo analisado (o kit procura ID e arquivo na mesma linha e alerta se um arquivo citar mais de 4 regras). Os achados no diagnóstico ficam sob "Achados da regra Gx", em linhas sem o ID.
3. Localização (linha/coluna) e mensagem só aparecem quando a ferramenta as fornece; nada é inventado.
4. Sem cores. Mensagens das ferramentas preservadas sem normalização.
5. Lista vazia com veredito diferente de `APROVADO` traz a nota "isto NÃO é aprovação".

Restrição para o Passo 8: nomes de regra **dentro** das ferramentas devem usar minúsculas (`g4-http-sem-dados`, `balcao/g5-env-access`), para que mensagens originais não contem como ID (`grep -w G4` é sensível a maiúsculas).
