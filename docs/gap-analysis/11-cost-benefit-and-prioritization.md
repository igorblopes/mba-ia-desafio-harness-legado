# 11 — Custo × Benefício, Priorização e Ranking (6.31–6.34)

> Escalas **qualitativas**: não há medições de tempo além das existentes (execução integral ~9–10 s no Passo 8; unidades de 0,5–2,1 s). As notas abaixo são julgamento fundamentado, **não** medição de risco.

## 1. Custo × benefício (6.31)

| Candidato | Benefício esperado | Custo de implementação | Custo de manutenção | Trade-off |
|---|---|---|---|---|
| CAND-01 (B1) | Protege a trava central do brief (duas cópias) para **código novo**; feedback no gate em segundos, sem subir duas cópias; tira do `CLAUDE.md` legado a autoridade sobre portas | Baixo: uma regra AST no plugin existente + mapeamento no adaptador + canário | Baixo: padrões estáveis (hosts, esquemas) | Muito favorável |
| CAND-02 (B2) | Fecha a lacuna da G4 fora de `http/`; protege a composição do Passo 9 e os unitários sem banco; corrige o contraexemplo do worker | Médio: 3 regras depcruise + opção `'specify'` + ajuste da integridade + **remediação do worker** (novo repositório de triagem) + kit | Baixo-médio: lista de raízes de composição muda se surgir outra entrada | Favorável |
| CAND-03 (B3) | Centraliza URL base, token e 401 no front; corrige o contraexemplo da página de detalhe | Baixo-médio: regra AST + **remediação** de `TicketDetailPage.tsx` (download para `web/src/api/tickets.ts`, sem mudar comportamento) | Baixo | Favorável |
| CAND-06 | Separação do worker | Baixo | Baixo | Neutro (sem evidência) |
| CAND-07 | Domínio puro | Baixo | Baixo | Neutro (sem evidência) |
| CAND-12 | Segredo literal | Médio | Médio | Desfavorável hoje (FN alto) |

## 2. Modelo de priorização (6.32)

Pesos do roteiro mantidos (são proposta, não requisito do brief): Impacto 20, Probabilidade 15, Relevância 15, Prevenção de erro de agente 15, Viabilidade 10, Generalização 10, Precisão 10, Manutenção 5. Score = Σ(nota/5 × peso), faixa 20–100. Só candidatos **elegíveis ou pendentes** foram pontuados; não elegíveis ficam fora do ranking por definição (6.33).

| Critério | Peso | CAND-01 | CAND-02 | CAND-03 | CAND-06 | CAND-07 | CAND-12 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Impacto | 20 | 5 | 4 | 3 | 3 | 2 | 3 |
| Probabilidade | 15 | 4 | 3 | 4 | 2 | 2 | 2 |
| Relevância | 15 | 5 | 5 | 3 | 3 | 3 | 3 |
| Prevenção de erro de agente | 15 | 5 | 4 | 4 | 3 | 3 | 3 |
| Viabilidade | 10 | 4 | 3 | 4 | 5 | 5 | 2 |
| Generalização | 10 | 4 | 4 | 3 | 4 | 4 | 2 |
| Precisão | 10 | 4 | 4 | 4 | 5 | 4 | 2 |
| Manutenção | 5 | 4 | 4 | 4 | 5 | 5 | 3 |
| **Score** | 100 | **90** | **78** | **71** | **69** | **63** | **51** |

Justificativa das notas que decidem: CAND-01 impacto 5 (quebra o requisito R1 e o Fluxo 2–3 do avaliador), relevância 5 (pista explícita do brief); CAND-02 probabilidade 3 (há um contraexemplo presente, VIO-041, mas a composição está documentada no ADR-015), viabilidade 3 (opção global compartilhada); CAND-03 impacto 3 (afeta consistência do front, não o contrato da API), probabilidade 4 (o padrão errado está na página mais complexa do front); CAND-06/07 probabilidade 2 (nenhuma ocorrência, código atual conforme).

**Sensibilidade:** CAND-03 (71) e CAND-06 (69) ficam próximos e a ordem entre eles **não é robusta**: dobrando só o peso de Viabilidade, empatam (79 × 79); dobrando Viabilidade e Precisão, CAND-06 passa (87 × 89). A seleção não se apoia no score: CAND-06 não atende E2 (nenhuma evidência de violação; código atual conforme) e ficou PENDENTE DE INVESTIGAÇÃO em [09](09-overlap-and-eligibility-analysis.md), enquanto CAND-03 tem violação **presente** que um agente copiaria (VIO-047). Pela regra 6.33, pontuação não supera elegibilidade. Confiança da posição 3: média.

## 3. Ranking (6.33)

| Posição | Candidato | Gap | Score | Confiança | Decisão |
|---|---|---|---:|---|---|
| 1 | CAND-01 | GAP-001 | 90 | Alta | **Prioritário — selecionado (B1)** |
| 2 | CAND-02 | GAP-002, 003 | 78 | Média-alta (depende de `'specify'`) | **Prioritário — selecionado (B2)** |
| 3 | CAND-03 | GAP-004 | 71 | Média | **Recomendado — selecionado (B3)** |
| 4 | CAND-06 | GAP-014 | 69 | Baixa (sem evidência) | Opcional — adiado |
| 5 | CAND-07 | GAP-015 | 63 | Baixa | Opcional — adiado |
| 6 | CAND-12 | GAP-013 | 51 | Baixa | Dependente de investigação — adiado |
| — | CAND-16 | GAP-026 | — | — | Dependente de investigação — adiado (sem pontuação: evidência IND) |
| — | CAND-04, 10, 15 | GAP-005, 006, 007 | — | — | Fora do ranking: correção de gate obrigatório |
| — | CAND-05, 08, 09, 11, 13, 14 | — | — | — | Rejeitados ([13](13-rejected-and-deferred-candidates.md)) |

## 4. Seleção (6.34)

O brief exige **pelo menos duas**; não há máximo. Foram selecionadas **três**:

- **B1 e B2** cobrem as duas propriedades com maior impacto e origem direta no brief e no diagnóstico (endereço fixo; acesso a dados fora da camada).
- **B3** foi mantida acima do mínimo porque (a) há violação **presente** no código que um agente copiaria, (b) a propriedade é independente de G1–G10 e de B1/B2, e (c) o custo é baixo e compartilha a execução do ESLint com B1. Se o Passo 11 precisar reduzir escopo, B3 é a primeira a sair sem comprometer o mínimo do brief — decisão registrada em Q-P10-01.
- Mais regras (CAND-06/07) não trazem benefício proporcional hoje: protegem propriedades sem nenhuma evidência de violação.

Diversidade: B1 = isolamento/operação (API e front), B2 = arquitetura da persistência (API e worker), B3 = arquitetura do front. Nenhuma é variação de outra nem de G1–G10.
