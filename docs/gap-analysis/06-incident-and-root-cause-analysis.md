# 06 — Violações Corrigidas, Ocorrências Reais e Causas Raiz (6.16, 6.17)

> Classificação da origem: **VH** violação herdada do repositório original · **IR** incidente/ocorrência real durante os passos (erro de agente, de projeto ou de ambiente) · **TA** falha introduzida de propósito para teste · **CH** cenário hipotético · **RA** risco identificado por análise. Testes adversariais (cenários `*-NEG`, `*-GEN`, kit) **não** aparecem aqui como incidentes.

## 1. Padrões das violações corrigidas no Passo 9 (6.16)

| Padrão recorrente | Violações | Causa raiz ([remediation/03](../remediation/03-root-cause-analysis.md)) | Propriedade mais ampla | Proteção hoje | Regra adicional? |
|---|---|---|---|---|---|
| Camada errada acessando dados | VIO-001..005 (rotas) | Sem raiz de composição; rota montava a consulta | Acesso ao banco **só** pela camada de repositórios, em qualquer camada | G4 cobre só `http/`; o worker (VIO-041) ficou de fora e foi **mantido** | **Sim → B2** (estende a propriedade a `jobs/`, `services/`, `integrations/` e pastas novas, e protege a composição criada no Passo 9) |
| Ambiente lido em qualquer lugar | VIO-006..014 | Sem módulo de configuração | Configuração por cópia vem de `config/` | G5 | Não (G5 suficiente para a **leitura**) |
| Endereço fixo | VIO-036, 037, 038; I-01..I-05, I-16 | O código "acha que é a única cópia" (pista do brief) | Nenhum endereço/porta/pasta de dados literal fora de `config/` | Harness grava `.env` por cópia; **nada** impede o literal voltar no código | **Sim → B1** |
| Serviço conhecendo HTTP | VIO-015..018 | Erros como `HttpError` | Serviços falam domínio | G6 + `DomainError` | Não (G6 suficiente); variação "`Error` genérico" → instrução (GAP-008) |
| Front duplicando acesso à API | VIO-013, 014, 020, 021, **047** | Cada tela resolvia a própria chamada | Rede e sessão do front só em `web/src/api/` | G5 e G8 corrigiram parte; VIO-047 continua (download na página) | **Sim → B3** |
| Código morto e exports ociosos | VIO-023..030, 043, 051; OC-P9-01 | Acúmulo sem verificação | — | G10 | Não (G10 suficiente) + instrução |
| Ciclo | VIO-022 | Dependência bidirecional serviço ↔ serviço | — | G9 | Não |

Refatorações que revelaram necessidade nova: a raiz de composição (`composition.ts`, ADR-015) criou uma propriedade que **só existe por convenção** (GAP-003); a separação `config/env.ts` × `config/runtime.ts` (DEC-P9-01) existe porque um serviço que importe `repositories/prisma.ts` faz a carga do `env.ts` exigir `DATABASE_URL` nos unitários — a mesma propriedade de B2.

## 2. Ocorrências reais registradas (6.17)

Fonte: `OC-P5-*` ([infrastructure/08](../infrastructure/08-infrastructure-summary.md)), `OC-P6-*` ([isolation/10](../isolation/10-isolation-summary.md)), `OC-P7-*` ([gates/08](../gates/08-executor-summary.md)), `OC-P8-*` ([mandatory/10](../gates/mandatory/10-mandatory-gates-summary.md)), `OC-P9-*` ([remediation/11](../remediation/11-residual-risks-and-gaps.md)). Só as que têm relação com proteção do sistema ou do harness; as de ambiente puro (OC-P5-01 ponte caiu, OC-P7-07 limite do Docker Hub) não geram regra.

| Ocorrência | Origem | Contexto | Causa raiz | Detecção | Proteção que existia | Por que foi insuficiente | Recorrência | Impacto | Medida preventiva | Enforcement adicional? |
|---|---|---|---|---|---|---|---|---|---|---|
| OC-P5-05 | VH | `CLAUDE.md` manda `kill -9` por porta, `npm install`, `docker compose down -v` | Documentação escrita sem verificação | Revisão | Nenhuma | Instrução do agente é o primeiro contexto | Alta enquanto o arquivo existir | Alto | Passo 12 (`AGENTS.md`, `CLAUDE.md` aponta) | Não (governança) |
| OC-P6-05 | IR (achado de revisão) | Token de admin de A aceito pela API de B | `JWT_SECRET` com o mesmo padrão em todas as cópias | Revisão do agente ao preparar ISO-012 | Nenhuma | Ninguém olhava segredo como recurso por cópia | Baixa (corrigido; ISO cobre) | Alto | `JWT_SECRET` por cópia + cenário ISO | Parcial: B1 não cobre segredo (CAND-12 adiado); a regressão é comportamental |
| OC-P8-03 | IR | `it.skip` aprovava na G3 | Vitest considera pulado como sucesso | Cenário G3-POS-003 | `--allowOnly=false` | Só cobre `.only` | Média | Médio | Correção da G3 (GAP-005) | Sim, **na G3** |
| OC-P8-04 | IR | `options.exclude` do depcruise apagava `@prisma/client` | Opção "inofensiva" remove arestas | Cenário | Revisão | Opção silenciosa | Média | Alto | `config-depcruise` recusa a opção | Já tratado (M-11); **B2 precisa da mesma conferência** (GAP-027) |
| OC-P8-06 | IR | Cenário inócuo passava sem testar | Edição que não casa | Teste | — | — | Média | Médio | `apply()` falha se não muda | Já tratado; vale para os cenários B1–B3 |
| OC-P9-01 | IR | Agente exportou tipo/função sem consumidor | Hábito | G10 da unidade | G10 | Funcionou (detectou) | Média | Baixo | Instrução (P12) | Não |
| OC-P9-02 | IR | 4 testes do harness quebraram após refatoração | Teste acoplado a caminho/texto | Suítes | — | Testes estruturais frágeis | Média | Médio | Cenários plantam os próprios alvos | Não (prática de teste; aplicar em B1–B3) |
| OC-P9-03 | IR | Resumo `FAIL — 0 violações` | Estado da regra derivado da unidade compartilhada | Leitura do relatório | — | Contrato do executor | Média | Baixo | Melhoria do relatório (P15) | Não; **atenção**: B1/B3 vão compartilhar a unidade `eslint` com G2/G5 |
| OC-P9-04 | IR | `npm uninstall` acrescentou 35 `"peer": true` ao lock | Versão do npm diferente da que gerou o lock | Revisão do diff | `npm ci` na subida | `npm install`/`uninstall` manual não passa pelo `npm ci` | Média | Médio | Instrução + revisão do diff | Rejeitado como gate (CAND-08): o `npm ci` da subida já falha com lock dessincronizado e o diff de metadados exige uma referência Git, não uma propriedade do working tree |
| OC-P9-05 | IR | 51 falhas `Invalid URL` na caixa-preta | Script de evidência extraiu URL errada | Log | — | Erro de script, não do sistema | Baixa | Baixo | Script corrigido | Não |
| OC-P9-06 | IR | Kit avisou "não voltou limpo" | Agente editou a cópia durante o kit | Kit | O kit | Funcionou | Baixa | Baixo | Instrução | Não |

**Limitação declarada:** nenhuma ocorrência real mostrou um agente **reintroduzindo** endereço fixo ou acesso direto ao banco depois das correções — a motivação de B1 e B2 vem de violações **herdadas** (VH) cuja causa raiz continua sem proteção, e de B2/B3 há ocorrências **presentes** no código (VIO-041, VIO-047). Nenhuma ocorrência foi criada para justificar regra.

## 3. Cadeias causa raiz → propriedade → regra

```text
VIO-036/037/038, I-01..I-05 (endereço fixo dos dois lados)
  → causa: código assume cópia única; CLAUDE.md legado reforça portas fixas
  → propriedade: valores de instância só pela config da cópia (INV-005)
  → proteção: harness gera .env; G5 limita a leitura; nada barra o literal
  → B1

VIO-041 (worker com PrismaClient próprio) + composição do Passo 9
  → causa: sem camada de dados obrigatória fora de http/
  → propriedade: banco só via repositories/, ligado nas raízes de composição (INV-002, INV-003)
  → proteção: G4 só em http/
  → B2

VIO-047 (página com fetch próprio)
  → causa: cada tela resolvia a própria chamada
  → propriedade: rede e sessão do front só em web/src/api/ (INV-011)
  → proteção: nenhuma
  → B3
```
