# 02 — Grafo de Dependências

> Entregas: [01](01-implementation-plan.md). Linha cheia = dependência **técnica** (não dá para fazer sem a anterior). Linha tracejada = dependência de **conveniência** (ordem recomendada para evitar retrabalho).

```mermaid
flowchart TD
    P3[P3 Arquitetura] --> P4[P4 Baseline]
    P4 --> P5[P5 Infraestrutura]
    P5 --> P6[P6 Isolamento]
    P4 --> P7[P7 Executor]
    P7 --> P81[8.1 G1] & P82[8.2 G2] & P83[8.3 G3] & P84[8.4 G4] & P810[8.10 G10]
    P82 --> P85[8.5 G5]
    P84 --> P86[8.6 G6] & P87[8.7 G7] & P88[8.8 G8] & P89[8.9 G9]
    P81 & P82 & P85 & P84 & P86 & P87 & P88 & P89 --> P811[8.11 Hook criado]
    P81 & P82 & P83 & P85 & P86 & P87 & P88 & P89 & P810 & P811 --> P9[P9 Correções + ativar hook]
    P6 --> P9
    P9 --> P10[P10 Gaps]
    P10 --> P11[P11 Gates próprios]
    P11 --> P12[P12 AGENTS.md e docs]
    P12 --> P13[P13 Incidentes]
    P13 --> P14[P14 Governança]
    P11 --> P15[P15 Adversarial gates]
    P6 --> P16[P16 Adversarial isolamento]
    P9 -.-> P16
    P15 --> P17[P17 Regressão]
    P16 --> P17
    P14 -.-> P17
    P17 --> P18[P18 README]
    P18 --> P19[P19 Clone novo]
    P19 --> P20[P20 Publicação]
    P5 -.->|registro contínuo de incidentes reais| P13
```

## Dependências

| De | Para | Tipo | Motivo |
|---|---|---|---|
| P4 | P5, P7 | Técnica | Dependências instaladas e baseline conhecida |
| P5 | P6 | Técnica | Isolamento parametriza a subida existente |
| P4 | P7 | Técnica | Executor precisa das ferramentas instaláveis; **não** depende de P5/P6 |
| P7 | 8.x | Técnica | Gates rodam dentro do executor |
| 8.2 | 8.5 | Conveniência | Mesma config ESLint |
| 8.4 | 8.6–8.9 | Conveniência | Mesma config depcruise |
| 8.x | 8.11 | Técnica | O hook chama as regras |
| P8 | P9 | Técnica | Sem gate não há como provar a correção |
| P6 | P9 | Técnica (parcial) | `config/` da API e do front nascem em P6; P9 completa |
| P9 | P10 | Técnica | Gaps se analisam sobre código conforme |
| P10 | P11 | Técnica | Decisão antes da implementação |
| P11 | P12 | Técnica | `AGENTS.md` cita as regras finais |
| P12 | P13 | Conveniência | `AGENTS.md` aponta para o registro; o registro em si é contínuo |
| P13 | P14 | Técnica | Governança inclui o fluxo de incidentes |
| P11 | P15 | Técnica | Bateria inclui B* |
| P6 | P16 | Técnica | — |
| P9 | P16 | Conveniência | Evita refazer após refatoração |
| P15, P16 | P17 | Técnica | Regressão sobre o estado final |
| P14 | P17 | Conveniência | Ajustes de doc podem mexer em scripts |
| P17 → P18 → P19 → P20 | — | Técnica | Sequência de fechamento |

Contagem: o diagrama desenha **45 arestas cheias** (contando cada subentrega 8.x) e **3 tracejadas**. A tabela acima reclassifica como conveniência as arestas entre subentregas da mesma ferramenta (8.2→8.5, 8.4→8.6..8.9) e P12→P13, que aparecem cheias no diagrama por legibilidade.

## Paralelismo possível

- **P5/P6 ∥ P7/P8** depois de P4 (infraestrutura e gates são independentes até P9).
- Dentro de P8: grupo tsc (8.1), grupo ESLint (8.2→8.5), Vitest (8.3), grupo depcruise (8.4→8.6–8.9), knip (8.10).
- **P15 ∥ P16** e **P12–P14 ∥ P15/P16**.

## Caminho crítico lógico

P3 → P4 → P7 → P8 (8.4 → 8.6..8.9 → 8.11) → P9 → P10 → P11 → P12 → P13 → P14 → P17 → P18 → P19 → P20.

P5/P6 ficam fora do caminho crítico se feitos em paralelo com P7/P8, mas **bloqueiam P9** (configuração) e P16.

## Pontos de integração

| Ponto | O que se junta | Verificação |
|---|---|---|
| I1 (P9) | Ambiente (P5/P6) + gates (P8) + hook | Subida ativa o hook; gates verdes; caixa-preta |
| I2 (P11) | Executor + regras próprias + runner | Exemplos B* barrados |
| I3 (P17) | Tudo | Regressão completa |
| I4 (P19) | Entrega | Roteiro do avaliador |

## Verificação de consistência

- Sem ciclos (todas as arestas apontam para passos de número maior, exceto 8.x internos, também acíclicos).
- Nenhuma sequência inviável: o hook é **criado** antes das correções e **ativado** depois delas, evitando bloquear commits do P8.
- Kit exige árvore limpa: cada subentrega do P8 termina em commit antes de rodar o kit.
