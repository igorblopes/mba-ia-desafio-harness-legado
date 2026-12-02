# Exemplos de violação das regras próprias (B1–B3)

Um exemplo por pasta, no mesmo formato do `kit-gates/`: `manifesto` (`regra=` e `cita=`) e `arquivos/<caminho>.modelo`. A extensão `.modelo` mantém os exemplos fora da análise normal (nenhuma ferramenta os lê) e fora do código de produção.

- Todos de uma vez, julgados pelo próprio `kit-gates/verificar.sh` (copiado sem alteração): `npm run gates:exemplos` (ou `npm run gates:exemplos -- B2`).
- Um a um, à mão: `cp harness/violacoes/<exemplo>/arquivos/<arquivo>.modelo <arquivo>`, `npm run gates` (código 1, linha `B<n> <arquivo>`), `rm <arquivo>`.

Passo a passo e saídas esperadas: [docs/gates/custom/06](../../docs/gates/custom/06-violation-demonstrations.md).
