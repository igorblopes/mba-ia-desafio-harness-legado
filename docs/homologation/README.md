# Homologação em clone completamente novo (Passo 19)

> 2026-12-08. Revisão candidata: `dae63f3` (`main` = `origin/main` do fork, que é `11c9c48` + a documentação do Passo 18). Executada em clones reais do fork público, num ambiente Linux limpo, seguindo o [README](../../README.md). As evidências brutas (`HOM-*`) ficam fora do repositório; cada documento cita o identificador.

## Resultado em uma frase

O Balcão e o harness sobem, funcionam, isolam as cópias, barram as violações e passam no `kit-gates/` a partir de um clone novo de `dae63f3`, **exceto o hook de pre-commit (Fluxo 7), que o Git ignora porque o arquivo está versionado `100644`**. Com o bit de execução e as três correções deste passo aplicados numa **revisão simulada** (origem Git local descartável, `81aa9f8`), um clone novo passou em tudo o que foi reexecutado, inclusive o Fluxo 7 e uma sessão de agente independente sem nenhuma lacuna. **Depois da homologação**, o mantenedor commitou o bit de execução em `98bd64f`; num clone novo dessa revisão real o Fluxo 7 passou (HOM-HOOK-003, [07 §10](07-deficiencias-tentativas-e-baseline.md#10-depois-da-homologação-commit-98bd64f)).

## Documentos

| Documento | Conteúdo |
|---|---|
| [01 — protocolo, revisão e ambiente](01-protocolo-revisao-e-ambiente.md) | Requisitos oficiais × procedimento, revisão candidata, origem, ambiente, inventário externo, pré-requisitos |
| [02 — estado inicial, instalação e dependências ocultas](02-estado-inicial-instalacao-e-dependencias.md) | Estado dos clones antes de instalar, `npm ci`, lockfiles, cache vazio, catálogo de dependências ocultas |
| [03 — validação operacional e funcional](03-validacao-operacional-e-funcional.md) | Subida, saída, readiness, seed, telas, fluxos, worker, persistência, recuperação depois de reiniciar o host |
| [04 — enforcement, kit e regressão](04-enforcement-kit-e-regressao.md) | G1–G10, B1–B3, exemplos, generalização, kit oficial, hook, suítes de regressão |
| [05 — isolamento entre clones](05-isolamento-entre-clones.md) | A e B simultâneos, dados, triagem, gates cruzados e concorrentes, encerramento seletivo, reinicialização |
| [06 — documentação e descoberta de contexto](06-documentacao-e-contexto.md) | Sessões independentes de agente, links, registro de incidentes, lacunas do README |
| [07 — deficiências, tentativas e baseline](07-deficiencias-tentativas-e-baseline.md) | Deficiências e correções, histórico das tentativas, indicadores, baseline de reprodutibilidade, riscos, matriz para o Passo 20 |

## Status

| Dimensão | Status | Base |
|---|---|---|
| Etapa | **PARCIALMENTE CONCLUÍDA** | As correções estão validadas em revisão simulada, mas ainda não estão na fonte versionada (dependem de commit do mantenedor) |
| Homologação em clone limpo (`dae63f3`) | **PARCIALMENTE VALIDADA** | 26 de 30 cenários aprovados na primeira tentativa; Fluxo 7 reprovado |
| Reprodutibilidade | **DEPENDÊNCIAS OCULTAS IDENTIFICADAS** | Bit de execução do hook (impeditiva) e resolução do Playwright (camada opcional); ambas corrigidas na revisão simulada |
| Documentação | **PARCIALMENTE SUFICIENTE** em `dae63f3`; suficiente na revisão simulada | Sessão independente: 1 lacuna em `dae63f3`, nenhuma em `81aa9f8` |
| Funcional | **VALIDADO** | Telas, caixa-preta 51/51 nas duas cópias, regressão funcional, worker |
| Enforcement | **PARCIALMENTE VALIDADO** | 13/13 regras, exemplos, generalização, kit 19/19; hook não bloqueia em `dae63f3` |
| Isolamento | **VALIDADO EM CLONES INDEPENDENTES** (Linux) | Dois clones remotos simultâneos, dados, triagem, gates e encerramento independentes |
| Kit oficial | **APROVADO** | 19/19 em `dae63f3` e nas revisões simuladas, sem alteração do kit |
| Revisão `dae63f3` | **NÃO ELEGÍVEL** para a auditoria final | Fluxo 7 (eliminatório) reprova |
| Conteúdo da revisão simulada `81aa9f8` | Elegível com pendências não impeditivas, **quando commitado no fork** e reconferido num clone novo do SHA real | [07 §8](07-deficiencias-tentativas-e-baseline.md#8-elegibilidade-e-entrada-do-passo-20) |
