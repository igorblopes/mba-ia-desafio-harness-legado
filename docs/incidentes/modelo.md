# Modelo de registro de incidente

> Copie para `docs/incidentes/INC-NNN.md` (próximo número livre do [índice](../incidentes.md)) e acrescente a linha no índice. Preencha na proporção da severidade ([processo §4](processo.md#4-severidade)). Campo que não se aplica: "Não aplicável" com o motivo. Informação que não se sabe: "Desconhecido" — nunca um valor inventado. Sem segredos, tokens, `.env`, caminhos pessoais ou dados pessoais ([processo §8](processo.md#8-evidências)). Violação plantada, teste negativo e simulação **não** usam este modelo.

```markdown
# INC-NNN — <título objetivo: o que falhou, não quem>

## 1. Identificação

| Campo | Valor |
|---|---|
| ID | INC-NNN |
| Data da ocorrência | AAAA-MM-DD (ou janela entre dois commits; "desconhecida" se não houver como saber) |
| Data da identificação | AAAA-MM-DD |
| Data do registro | AAAA-MM-DD (marque "retrospectivo" se o registro veio depois do encerramento da tarefa) |
| Etapa ou tarefa | Passo N / descrição da tarefa |
| Revisão do repositório | hash em que ocorreu ou foi observado |
| Ocorrência de origem | OC-P<passo>-NN (se já registrada num relatório) |
| Agente / ferramenta | ex.: Claude Code na sessão do Passo N; "humano"; "ferramenta X" |
| Categoria | principal (+ secundárias) — [processo §3](processo.md#3-taxonomia) |
| Severidade | SEV-n — justificativa em uma ou duas frases |
| Tipo | incidente / near miss / falha de enforcement |
| Status | OPEN, TRIAGED, ... — [processo §6](processo.md#6-ciclo-de-vida) |
| Commit da prevenção | hash do commit que mexe no harness e impede a repetição, ou "pendente (ACT-NNN)" |

## 2. Resumo
O que aconteceu, em duas ou três frases verificáveis.

## 3. Contexto
O que estava sendo feito e em que condições (cópia, comando, ferramenta).

## 4. Comportamento esperado

## 5. Comportamento observado

## 6. Impacto
- Observado:
- Potencial (não ocorreu):

## 7. Evidências
- Comandos e saídas (trecho mínimo), arquivos, commits, testes, documentos da época, IDs `EVD-*`.

## 8. Linha do tempo
Só eventos confirmados, com data ou posição relativa a commits.

## 9. Forma de detecção
gate / hook / teste / revisão / kit / avaliador / humano — e se foi planejada ou fortuita.

## 10. Análise de causa
- Causa técnica imediata (confirmada):
- Fatores contribuintes (confirmados):
- Deficiência sistêmica:
- Hipóteses não confirmadas (e o que as confirmaria):

## 11. Barreiras

| Camada | Proteção esperada | Proteção existente | Resultado |
|---|---|---|---|
| Contexto | | | |
| Instruções | | | |
| Arquitetura | | | |
| Sistema de tipos | | | |
| Gates | | | |
| Testes | | | |
| Operação | | | |
| Revisão | | | |

Resultado: FUNCIONOU, FUNCIONOU PARCIALMENTE, NÃO FUNCIONOU, NÃO FOI EXECUTADA, INEXISTENTE, NÃO APLICÁVEL, INDETERMINADA.

## 12. Correção imediata (mitigação e correção)

## 13. Ações corretivas e preventivas

| ID | Ação | Tipo | Prioridade | Status |
|---|---|---|---|---|

(detalhe em [acoes.md](acoes.md))

## 14. Alterações nas instruções dos agentes
Instrução anterior → deficiência → instrução resultante → fonte canônica → comportamento esperado → validação. "Não aplicável" se não houve.

## 15. Alterações no harness
Gate, hook, script, teste ou configuração alterados (ou propostos), com o commit.

## 16. Validação
O que comprova a correção e o que comprova (ou ainda não comprova) a prevenção.

## 17. Risco residual

## 18. Referências relacionadas
Requisitos, regras, VIO, GAP, R, ADR, commits, incidentes relacionados.

## 19. Critérios de encerramento
O que falta para RESOLVED e para CLOSED.

## 20. Histórico

| Data | De → para | Motivo |
|---|---|---|
```
