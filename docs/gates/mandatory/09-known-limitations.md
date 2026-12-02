# 09 — Limitações Conhecidas e Riscos Residuais

> Só entram aqui limites **observados ou demonstrados** por cenário. Cada um diz quem cobre o buraco (outra regra, um passo futuro) ou se fica aceito.

## 1. Limitações das regras

| ID | Gate | Limitação | Como foi constatada | Cobertura / tratamento |
|---|---|---|---|---|
| L-G1-01 | G1 | `web/vite.config.ts` e `api/vitest*.mts` estão fora do `include` dos tsconfigs | Leitura dos tsconfigs (sem alteração) | G2 analisa esses arquivos; alterar os tsconfigs das apps ficou fora do escopo |
| L-G1-02 | G1 | `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck` escondem erros do `tsc` | Comportamento do compilador | G2 (`ban-ts-comment`) barra os três (G2-GEN-006/007) |
| L-G2-01 | G2 | Sem regras que exigem informação de tipo (`recommendedTypeChecked`) | Decisão (custo/escopo) | G1 cobre tipos; reavaliar no Passo 10 |
| L-G3-01 | G3 | `it.skip`/`it.todo` não reprovam | OC-P8-03; cenário G3-POS-003 | Candidato a regra própria no Passo 10 |
| L-G5-01 | G5 | Acesso totalmente dinâmico (`globalThis[a][b]`) ou via biblioteca (`dotenv`) | Limite de análise estática (Q-09) | Aceito; revisão de código |
| L-G6-01 | G6 | Tipos globais `Express.*` usados sem import | Análise do grafo (não há aresta) | Hoje sem uso em `services/`; candidato a regra própria |
| L-G6-02 | G6 | `express-serve-static-core` (tipos internos do express) não está na lista de pacotes proibidos | Revisão da regra | Q-P8-03 |
| L-G8-01 | G8 | Import de arquivo **inexistente** em `api/` não é resolvido e não casa `^api/` | Cenário G8-NEG-001 (fixture original) | G1 barra (módulo não encontrado) |
| L-G10-01 | G10 | Exports usados só no próprio arquivo são acusados (interpretação estrita) | Execução integral (VIO-029) | Q-P8-02; correção no Passo 9 é tirar o `export` |
| L-G10-02 | G10 | Uso só por string/reflexão não é visto | Natureza da análise estática | Aceito |
| L-DC-01 | G4, G6–G9 | Acoplamento sem import (objeto injetado por outra camada) não é dependência de módulo | Natureza do grafo | Fora da letra das regras |

## 2. Limites do processo de validação

| ID | Limite | Situação |
|---|---|---|
| L-VAL-01 | Validação só em Linux (container) | Q-27/Q-41 seguem sem resposta; sem acesso a Windows/WSL nesta etapa |
| L-VAL-02 | Aprovação oficial do kit depende do Passo 9 | Linha de base do kit falha com as violações preexistentes |
| L-VAL-03 | Concorrência medida com 2 cópias | Sem medição com mais cópias |
| L-VAL-04 | Cenários de efetividade são escritos por quem implementou | Mitigado com generalização ampla e revisão intermediária; bateria adversarial independente prevista no Passo 16 |

## 3. Riscos residuais

| Risco | Proteção | Residual |
|---|---|---|
| Configuração desligada ou enfraquecida | Unidades `config-*` + canários, executadas a cada `npm run gates` | Enfraquecimentos que o canário não exercita (ex.: regra nova do ESLint que alguém acrescente e desligue) — baixo |
| Versão nova de ferramenta mudar o formato de saída | Versões exatas; adaptadores falham (ERROR) com linha ou JSON desconhecido | Baixo: atualização exige rodar `test:mandatory` |
| Falso negativo não previsto | 61 cenários de generalização + canários | Médio-baixo; Passo 16 (adversarial) |
| Ruído no Passo 9 por exports usados no próprio arquivo | Documentado (Q-P8-02) | Baixo: correção mecânica |
| Tempo de execução | Integral ~9–10 s no container | Baixo (QA-15) |
