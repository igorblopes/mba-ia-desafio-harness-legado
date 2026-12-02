# 09 — Elegibilidade e Sobreposição (6.23–6.25)

## 1. Critérios de elegibilidade (6.23)

E1 propriedade relevante · E2 evidência ou risco plausível · E3 comportamento objetivo · E4 escopo delimitável · E5 automatizável · E6 aprovação/reprovação claras · E7 diagnóstico acionável · E8 detecta violações **novas** · E9 não duplica G1–G10 · E10 não é defeito de gate obrigatório · E11 não subjetiva · E12 manutenção aceitável · E13 exemplo reproduzível possível · E14 compatível com o executor. (✓ atende · ~ atende com ressalva · ✗ não atende)

| Cand. | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 | E10 | E11 | E12 | E13 | E14 | Classificação |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CAND-01 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | **ELEGÍVEL** |
| CAND-02 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ (opção `specify` toca a config compartilhada) | ✓ | ✓ | **ELEGÍVEL COM RESTRIÇÕES** (validar `specify` no P11) |
| CAND-03 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | **ELEGÍVEL** |
| CAND-04 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ | ✗ | ✓ | ✓ | ✓ | ✓ | **NÃO ELEGÍVEL como regra própria** → correção da G3 (decisão Q-P10-02) |
| CAND-05 | ✓ | ~ | ~ | ✓ | ✓ | ~ | ✓ | ✓ | ✓ | ✓ | ✗ (há `Error` legítimo) | ~ | ✓ | ✓ | NÃO ELEGÍVEL |
| CAND-06 | ~ | ✗ (hipótese) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | PENDENTE DE INVESTIGAÇÃO (falta evidência) |
| CAND-07 | ~ | ✗ (hipótese) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | PENDENTE DE INVESTIGAÇÃO |
| CAND-08 | ✓ | ✓ | ~ | ✓ | ~ | ~ | ✓ | ~ | ✓ | ✓ | ✓ | ✗ | ✓ | ~ (exige referência Git) | NÃO ELEGÍVEL (redundante com `npm ci` + não determinístico no working tree) |
| CAND-09 | ~ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ | ✓ | ✓ | ✗ (lint com tipos) | ✓ | ✓ | NÃO ELEGÍVEL (custo × impacto) |
| CAND-10 | ~ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ | ✓ | ✓ | ✓ | ✓ | NÃO ELEGÍVEL como própria → melhoria da G8 |
| CAND-11 | ~ | ~ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ | ✓ | ✓ | ✗ (métrica, não invariante) | ✓ | ✓ | ✓ | NÃO ELEGÍVEL |
| CAND-12 | ✓ | ~ | ~ | ✓ | ~ | ~ | ✓ | ~ | ✓ | ✓ | ~ | ~ | ✓ | ✓ | PENDENTE DE INVESTIGAÇÃO |
| CAND-13 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | — | ✓ | ✓ | ✓ | ✓ | NÃO ELEGÍVEL (já existe) |
| CAND-14 | ✓ | ~ | ✗ | ~ | ~ | ✗ | ✓ | ~ | ✓ | ✓ | ✗ | ✗ | ✓ | ✓ | NÃO ELEGÍVEL (contextual) |
| CAND-15 | ~ | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ | ✓ | ✓ | ✓ | ✓ | NÃO ELEGÍVEL como própria → G6 (Q-P8-03) |
| CAND-16 | ✓ | ✗ | ~ | ✓ | ~ | ~ | ✓ | ~ | ✓ | ✓ | ✓ | ~ | ✓ | ~ | PENDENTE DE INVESTIGAÇÃO |

Resultado: **3 elegíveis** (CAND-01, 02, 03; CAND-02 com restrição técnica), 4 pendentes de investigação (06, 07, 12, 16), 9 não elegíveis — dos quais 1 redundante (13), 3 correções de gate obrigatório (04, 10, 15) e 5 por subjetividade, custo ou redundância parcial (05, 08, 09, 11, 14).

## 2. Sobreposição com G1–G10 (6.24)

| Candidato | Gate relacionado | Sobreposição | Proteção adicional (independência semântica) | Decisão |
|---|---|---|---|---|
| CAND-01 | G5 | Mesma exceção estrutural (`config/`), propriedades diferentes | A G5 proíbe **ler** o ambiente fora de `config/`; a B1 proíbe **dispensar** o ambiente com um valor fixo. Código conforme à G5 pode violar a B1 (`fetch('http://localhost:4000')`) e vice-versa (`process.env.X` numa rota não tem literal). Demonstrado pela sonda: as 6 formas barradas pela B1 passam na G5 | **COMPLEMENTAR** |
| CAND-02 | G4 | Mesma família (acesso a dados); a G4 vale só para `http/` | A B2 vale para `jobs/`, `services/`, `integrations/`, `domain/`, `config/` e pastas novas; distingue tipo × valor (a G4 barra até `import type` de repositório em `http/`). `http/` fica **fora** da B2 de propósito para não gerar linha dupla com a G4 | **COMPLEMENTAR** (escopo disjunto) |
| CAND-03 | G8, G5 | G8: front × API (pastas); G5: leitura de ambiente | A B3 é uma fronteira **interna** do front (páginas/componentes × camada de acesso) e olha chamadas globais (`fetch`, `localStorage`), não só imports | **INDEPENDENTE** |
| CAND-04 | G3 | Mesma propriedade ("testes rodam") | Nenhuma além da G3 | **CORREÇÃO DE GATE EXISTENTE** |
| CAND-06 | G6, G9 | G6 só `services/`; G9 só ciclos | Separação do processo do worker | COMPLEMENTAR (adiado) |
| CAND-07 | G9 | Parcial | Direção das dependências do domínio | COMPLEMENTAR (adiado) |
| CAND-10 | G8 | Total | — | CORREÇÃO DE GATE EXISTENTE |
| CAND-13 | integridade de G1–G10 | Total | — | REDUNDANTE |
| CAND-15 | G6 | Total na intenção | — | CORREÇÃO DE GATE EXISTENTE |

Nenhuma das três regras selecionadas é variação sintática de uma regra obrigatória.

## 3. Sobreposição com testes e outros mecanismos (6.25)

| Candidato | Mecanismo relacionado | O que o gate acrescenta | Veredito |
|---|---|---|---|
| CAND-01 | `test:isolation` (ISO-011 olha a URL que o navegador chama; ISO de anexos olha a pasta), `.env` por cópia | **Antecipa** (no commit/gate, sem subir duas cópias) e **generaliza** para código novo; ISO só cobre os fluxos que existem hoje e leva minutos | Complementar, justificado |
| CAND-02 | Unitários (G3) — serviço com repositório concreto falha sem banco **se** tiver teste que o importe | Detecta sem depender da existência de teste e aponta a causa (camada), não um erro de `DATABASE_URL` | Complementar, justificado |
| CAND-02 | Integração (7) | Não cobre estrutura | Independente |
| CAND-03 | Caixa-preta (API), navegador (P9 7/7) | Nenhum teste verifica **por onde** a tela chama a API | Adiciona proteção inexistente |
| CAND-08 | `npm ci` da subida (falha com lock dessincronizado; `install.mjs:80` acusa diff) | Pouco; o resto exige referência Git | Duplicação → rejeitado |
| CAND-12 | ISO (token de A recusado em B) | Só cobre o comportamento atual | Adiado |
