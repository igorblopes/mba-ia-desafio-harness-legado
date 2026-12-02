# 16 — Backlog Residual, Riscos e Pendências (6.52, 6.53)

## 1. Backlog residual (gaps que não viram gate próprio)

| Gap | Tratamento | Justificativa | Entrega responsável | Prioridade |
|---|---|---|---|---|
| GAP-021 hook de pre-commit | **Pendência obrigatória do brief** (CA-GAT-06, Fluxo 7) — não é regra própria | Critério eliminatório; R-41 já o aloca ao Passo 11 | **Passo 11** (junto com as regras) | **Alta** |
| GAP-005 `skip`/`todo` na G3 | Correção da G3 (condicional) | 5.12 | Passo 11 (11.1), se Q-P10-02 | Média |
| GAP-020 instruções mentem / sem `AGENTS.md` | Reescrita (`AGENTS.md` ≤ 60 linhas, `CLAUDE.md` aponta) | Requisito do brief | Passo 12 | Alta |
| GAP-008 `Error` genérico em serviço | Instrução + revisão | Contextual | Passo 12 | Média |
| GAP-012 rota sem autenticação | Instrução + revisão + caixa-preta | Contextual | Passo 12 / 14 | Média |
| GAP-016 lockfile reescrito | Instrução (`npm ci`) | Redundante com `npm ci` da subida | Passo 12 | Média |
| GAP-022 export sem consumidor | Instrução | G10 já barra | Passo 12 | Baixa |
| GAP-023 editar a cópia durante o kit | Instrução | Kit já detecta | Passo 12 | Baixa |
| GAP-014, GAP-015 worker/domínio | Instrução; reconsiderar como regra se houver ocorrência | Sem evidência | Passo 12 / 13 | Baixa |
| Ocorrências deste passo (OC-P10-*) e dos anteriores | Registro de incidentes (≥ 3 com hash de commit que mexe no harness) | Requisito do brief | Passo 13 | Alta |
| Frases de orientação de B1–B3 | Entrar no `AGENTS.md` | Agente acerta de primeira | Passo 12 | Média |
| GAP-018 resumo com unidade compartilhada | Melhoria do relatório | OC-P9-03; agravado por B1–B3 | Passo 15 | Baixa |
| GAP-019 testes do harness acoplados a caminhos | Cenários plantam os próprios alvos | OC-P9-02 | Passo 15 (e já no 11) | Média |
| GAP-006 G8 não resolvido | Melhoria do diagnóstico | G1 já barra | Passo 15 | Baixa |
| Adversarial de B1–B3 | Bateria independente | L-VAL-04 | Passo 15 | Média |
| GAP-017 pastas fixas | Teste de regressão (`ls -d` do Fluxo 11) | Brief | Passo 17 | Média |
| GAP-009 modo `openai` sem teste (Q-P9-02) | Teste com cliente injetado | Fora dos critérios; o Passo 10 é só documental | Passo 17 | Baixa |
| GAP-010 serviço sem unitário | Avaliar | Baixo impacto | Passo 17 | Baixa |
| README com as regras próprias | Seção "Gates" com B1–B3 e como aplicar cada exemplo | RE-05 | Passo 18 | Alta |
| GAP-025 Windows/WSL | Validação no ambiente do Igor | Q-27/Q-41 | Igor (antes do Passo 19) | Média |
| GAP-007 G6 / `express-serve-static-core` | Decisão Q-P8-03 | — | Igor | Baixa |
| GAP-011 transações, GAP-024 `any` implícito | Aceitação de risco | Mudaria comportamento / custo × benefício | — | — |
| GAP-013, GAP-026 | Adiados | Sem forma objetiva / sem evidência | Reavaliar no Passo 15 | Baixa |

## 2. Riscos novos (continuação de `requirements/07`)

| ID | Risco | Evidência/motivação | Prob. | Impacto | Severidade | Tratamento planejado | Regra | Entrega | Residual | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| R-72 | B1 acusar valor legítimo (URL externa com porta, exemplo em texto) e induzir supressão/mudança de config | FP analisado em [10 §4](10-tooling-and-feasibility-assessment.md#4-falsos-positivos-629) | Baixa | Médio | Baixa | Cenários POS; mensagem orienta para `config/`; supressão inline sem efeito | B1 | P11 | Baixo | Aberto |
| R-73 | Trocar `tsPreCompilationDeps` de `true` para `'specify'` alterar G4/G6–G9 sem aviso | Opção compartilhada; brief §Dicas | Média | Alto | Alta | Sonda (sem efeito no código atual); 11.3 valida a opção **isoladamente** com `test:mandatory` 131/131 + kit 19/19; `config-depcruise` passa a exigir `'specify'` | B2 | P11 | Baixo | Aberto |
| R-74 | Regra própria desligada ou enfraquecida passar em silêncio | GAP-027; brief §Dicas | Média | Alto | Alta | Estender `config-eslint`/`config-depcruise` com canário B1–B3 (critério de aceite) | B1–B3 | P11 | Baixo | Aberto |
| R-75 | Remediação do worker mudar a triagem | 11.3 | Baixa | Alto | Média | Mesma consulta/atualizações/logs; caixa-preta A/B; Fluxo 3 (≤ 15 s); ISO do worker | B2 | P11 | Baixo | Aberto |
| R-76 | Remediação do download mudar o comportamento do front (ex.: passar a limpar a sessão em 401) | 11.4 | Baixa | Médio | Baixa | Mover a **mesma** requisição, sem `apiFetch`; navegador A/B | B3 | P11 | Baixo | Aberto |
| R-77 | Resumo por regra confuso com 3 unidades compartilhadas | OC-P9-03 | Média | Baixo | Baixa | Documentar; melhoria no P15 | B1–B3 | P15 | Baixo | Aberto |
| R-78 | Falsa sensação de proteção pelos FN aceitos (valor montado, acesso computado, especificador dinâmico) | [10 §5](10-tooling-and-feasibility-assessment.md#5-falsos-negativos-630) | Média | Médio | Média | Limitações nas specs e no README; ISO continua cobrindo o comportamento; adversarial P15 | B1–B3 | P15/P18 | Médio | Aberto |
| R-79 | Escopo do Passo 11 crescer (3 regras + 2 remediações + hook + correção da G3) | Plano 15 | Média | Médio | Média | Ordem com B3 por último e removível (Q-P10-01); 11.1 condicional | — | P11 | Médio | Aberto |

## 3. Riscos existentes revistos

| Risco | Situação após o Passo 10 |
|---|---|
| R-68 (`it.skip`) | Tratamento definido: correção da G3 (GAP-005), condicionada a Q-P10-02; continua Aberto |
| R-70 (modo `openai`) | Redirecionado ao Passo 17 (o Passo 10 não cria testes); Aberto |
| R-71 (`Error` genérico) | Regra estática rejeitada (CAND-05, FP); instrução no Passo 12; Aberto |
| R-41 (hook) | Pendência obrigatória confirmada para o Passo 11; Aberto |
| R-69 (testes acoplados) | Aplicado como critério dos cenários B1–B3; Aberto |
| R-03 (gate só detecta o kit) | Para as regras próprias: generalização planejada (16 GEN); Aberto até o P11 |

Nenhum risco foi encerrado por uma regra apenas proposta.

## 4. Pendências e bloqueios (12.24)

| Item | Tipo | Bloqueia o Passo 11? |
|---|---|---|
| Q-P10-01 aprovação da seleção B1–B3 | Decisão do Igor | Não (o plano começa por B1/B2; B3 por último) |
| Q-P10-02 G3 `skip`/`todo` (revisão de Q-P8-01) | Decisão do Igor | Não (11.1 é condicional) |
| Q-P10-03 mudar `tsPreCompilationDeps` (config de gate obrigatório) | Decisão do Igor | Só a 11.3 |
| Viabilidades a comprovar | `'specify'` sem regressão; *template literal* com porta interpolada; lista de pacotes HTTP | Não (resolvem-se no 11) |
| Q-27/Q-41 Windows/WSL; Q-44..Q-47; Q-P8-02..04; Q-P9-01/02 | Herdadas | Não |
| Hook (R-41) | Requisito obrigatório pendente | Não bloqueia as regras; bloqueia a homologação final |
