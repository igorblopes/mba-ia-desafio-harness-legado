# 01 — Plano de Implementação (Passos 4–20)

> Roadmap preservado do roteiro (numeração 4–20 inalterada). Arquitetura: [architecture/](../architecture/03-architecture-to-be.md). Dependências: [02](02-dependency-graph.md). Marcos: [03](03-delivery-milestones.md).
> **Planejamento, não execução.** Nenhuma entrega está iniciada.

## Visão geral

| Passo | Entrega | Marco |
|---|---|---|
| P4 | Inicialização do fork e baseline | M2 |
| P5 | Infraestrutura reproduzível | M3 |
| P6 | Isolamento entre cópias | M4 |
| P7 | Executor central de gates | M5 |
| P8 | Gates obrigatórios G1–G10 | M5 |
| P9 | Correção das violações | M6 |
| P10 | Análise de gaps e regras adicionais | M7 |
| P11 | Gates próprios | M7 |
| P12 | Documentação e instruções para agentes | M8 |
| P13 | Processo de registro de incidentes | M8 |
| P14 | Validação prática da governança | M8 |
| P15 | Validação adversarial dos gates | M9 |
| P16 | Validação adversarial do isolamento | M9 |
| P17 | Regressão funcional e operacional | M9 |
| P18 | Documentação final e README | M10 |
| P19 | Homologação em clone novo | M10 |
| P20 | Auditoria e publicação | M10 |

## P4 — Inicialização do fork e baseline

| Campo | Conteúdo |
|---|---|
| Objetivo | Criar o fork público, instalar as dependências do jeito reproduzível e medir o estado **original** (gates inexistentes, testes, caixa-preta), registrando falhas conhecidas. |
| Escopo | Fork; clone em Linux/macOS/WSL; `npm ci` em `api/`, `web/`, `blackbox/`; Postgres atual; `npm test`; integração; caixa-preta contra o código original; `tsc --noEmit` e testes para fechar G1/G3 NÃO VERIFICADOS; decisão de fim de linha aplicada se Q-27 respondida. |
| Fora de escopo | Qualquer mudança de código; ferramentas de gate. |
| Pré-requisitos | Q-27 respondida (ou registro de que segue pendente); Docker, Node ≥ 22.12, Git. |
| Requisitos atendidos | Base para RF-01, RN-01, RT-01, RT-03 (medição). |
| Decisões (ADR) | ADR-007, ADR-008. |
| Componentes afetados | Nenhum (só medição); `.gitattributes` se Q-27. |
| Arquivos previstos | `docs/evidence/P4-baseline.md`; `.gitattributes` (condicional). |
| Dependências | P3. |
| Estratégia de implementação | Seguir [08](../architecture/08-reproducibility-strategy.md): `npm ci` só; nunca `npm install`. Registrar versões efetivas (Node, npm, Docker, Compose). |
| Estratégia de validação | `git status` limpo após instalação; `git diff` vazio nos lockfiles; saídas das suítes. |
| Critérios de aceite | Baseline registrada: resultado de `tsc` (api/web), unitários, integração, caixa-preta (esperado 51/51 no original); lockfiles intactos. |
| Evidências esperadas | Resumo de saídas e códigos; versões; lista de falhas preexistentes. |
| Riscos | R-15, R-17, R-31. |
| Definition of Ready | Passo 3 revisado; ambiente com pré-requisitos. |
| Definition of Done | Baseline registrada em `docs/evidence/`; falhas conhecidas listadas; nada do código alterado. |

## P5 — Infraestrutura reproduzível

| Campo | Conteúdo |
|---|---|
| Objetivo | Um comando sobe API, worker, front e Postgres de um clone limpo; re-subida idempotente; derrubada completa. |
| Escopo | `package.json` raiz (scripts), `harness/env/` (up/down/status, pré-requisitos, `.env` gerado, `npm ci` com carimbo, compose, migrate, seed, processos, relatório), seed idempotente, encerramento gracioso de API/worker, scripts `db:*`, `.gitignore` + `.balcao/`, `.nvmrc`. |
| Fora de escopo | Portas dinâmicas e múltiplas cópias (P6); hook (P8.11). |
| Pré-requisitos | P4. |
| Requisitos atendidos | RF-01..RF-04, RF-07 (comando existe), RO-06, RO-08*, RO-09*, RO-11*. |
| Decisões (ADR) | ADR-001, ADR-005, ADR-007. |
| Componentes afetados | CMP-20, CMP-21, CMP-24, CMP-10, CMP-25, CMP-09 (sinais), main.ts. |
| Arquivos previstos | `package.json`, `harness/env/**`, `api/prisma/seed.ts`, `api/src/main.ts`, `api/src/jobs/triage-worker.ts` (sinais), `api/package.json` (scripts), `.gitignore`, `.nvmrc`. |
| Dependências | P4. |
| Estratégia de implementação | Implementar a sequência de [05 §2](../architecture/05-operational-architecture.md) com portas ainda padrão; contratos de [06](../architecture/06-operational-contracts.md). |
| Estratégia de validação | REP-01..REP-04, REP-06, REP-09..REP-13; OP-01..OP-04; caixa-preta 51/51. |
| Critérios de aceite | CA-AMB-01 e CA-AMB-02 atendidos numa cópia. |
| Evidências esperadas | Saídas de `up` (2×), `status`, `down`; `git status`; caixa-preta. |
| Riscos | R-14, R-21, R-35, R-40. |
| Definition of Ready | Baseline verde; contratos aprovados. |
| Definition of Done | Uma cópia sobe/derruba/re-sobe pelo contrato; evidência registrada. |

## P6 — Isolamento entre cópias

| Campo | Conteúdo |
|---|---|
| Objetivo | Duas cópias simultâneas com portas, banco, container, anexos e processos próprios; derrubada independente. |
| Escopo | ID da instância, alocação de portas, compose parametrizado, `CORS_ORIGIN`, `VITE_API_URL` em `web/src/config/`, `UPLOAD_DIR` por cópia, `DATABASE_URL_TEST`. |
| Fora de escopo | Refatorações de camadas (P9) além do mínimo para ler `CORS_ORIGIN`/URL. |
| Pré-requisitos | P5. |
| Requisitos atendidos | RO-01..RO-05, RF-05, RF-06, RF-17. |
| Decisões (ADR) | ADR-002, ADR-003, ADR-004, ADR-006. |
| Componentes afetados | CMP-22, CMP-23, CMP-25, CMP-12, `config/` da API, `app.ts`. |
| Arquivos previstos | `harness/env/lib/instance.mjs`, `ports.mjs`, `docker-compose.yml`, `api/src/config/*`, `api/src/http/app.ts`, `api/.env.example`, `web/src/config/*`, `web/src/api/*` (uso do config). |
| Dependências | P5. |
| Estratégia de implementação | [07](../architecture/07-isolation-design.md). |
| Estratégia de validação | ISO-01..ISO-09 (smoke; validação adversarial completa em P16). |
| Critérios de aceite | CA-AMB-03 e CA-AMB-04 em smoke test com duas worktrees. |
| Evidências esperadas | Saídas das duas subidas; `docker ps`; derrubada de B com A vivo. |
| Riscos | R-01, R-16, R-22, R-26, R-33, R-34. |
| Definition of Ready | P5 concluído. |
| Definition of Done | Duas cópias coexistem e derrubam independentemente; caixa-preta 51/51 nas duas. |

## P7 — Executor central de gates

| Campo | Conteúdo |
|---|---|
| Objetivo | Executor com catálogo, adaptadores, reporter e códigos 0/1/2; ferramentas instaladas na raiz. |
| Escopo | `harness/gates/{run,registry,executor,normalize,report}.mjs`; adaptadores; `devDependencies` na raiz; `--only`, `--profile`, `--list`; `harness/validation/run-suite.mjs`; testes do executor com saídas fixas. |
| Fora de escopo | Configuração das regras (P8). |
| Pré-requisitos | P4 (P5/P6 não são técnicos para o executor; podem correr em paralelo). |
| Requisitos atendidos | RF-07..RF-12 (estrutura). |
| Decisões (ADR) | ADR-009, ADR-010, ADR-012. |
| Componentes afetados | CMP-20, CMP-30..CMP-32. |
| Arquivos previstos | `harness/gates/**`, `harness/validation/**`, `package.json`/`package-lock.json` raiz. |
| Dependências | P4. |
| Estratégia de implementação | [09](../architecture/09-gates-architecture.md). |
| Estratégia de validação | Testes do executor (adaptador com saída válida, vazia, corrompida; ferramenta ausente → 2); `git status` intacto. |
| Critérios de aceite | Executor roda unidades vazias/simuladas e produz o formato da lista final; erro operacional separado. |
| Evidências esperadas | Saídas dos testes do executor. |
| Riscos | R-04, R-38, R-44. |
| Definition of Ready | Formato de saída e catálogo aprovados. |
| Definition of Done | `npm run gates -- --list` funciona; contratos de código testados. |

## P8 — Gates obrigatórios G1–G10

| Campo | Conteúdo |
|---|---|
| Objetivo | Implementar cada regra sobre o código atual (ainda com violações), provar que barra o kit e a bateria da regra, e criar o hook. |
| Escopo | Subentregas 8.1–8.11 (abaixo). |
| Fora de escopo | Corrigir as violações (P9); ativar o hook (P9). |
| Pré-requisitos | P7. |
| Requisitos atendidos | RT-01..RT-07, RA-01..RA-06, RF-08..RF-12, RF-14..RF-16 (arquivo do hook). |
| Decisões (ADR) | ADR-010, ADR-011, ADR-012. |
| Componentes afetados | CMP-33, CMP-34, CMP-35, CMP-36. |
| Arquivos previstos | `eslint.config.mjs`, `.dependency-cruiser.cjs`, `api/knip.json`, `web/knip.json`, `api/tsconfig.tools.json`, `harness/gates/eslint-plugin-balcao/`, `harness/violacoes/adversarial/**`, `.githooks/pre-commit`. |
| Dependências | P7. |
| Estratégia de implementação | Uma regra por vez (8.1..8.10), cada uma com kit filtrado (`verificar.sh . "npm run gates" G<n>`), bateria da regra e fixture válida. Commits por subentrega (o kit exige árvore limpa). |
| Estratégia de validação | Por subentrega, critérios das [especificações](../specifications/gates/README.md). Falhas esperadas mapeadas em [11 §3](../architecture/11-violation-remediation-strategy.md). |
| Critérios de aceite | Para cada G<n>: kit da regra 100% `barrada`; bateria 100% `barrada`; violações atuais listadas conforme esperado. |
| Evidências esperadas | Por subentrega: saída do kit filtrado, da bateria e lista de violações atuais × VIO. |
| Riscos | R-03..R-07, R-30, R-41, R-44, R-46. |
| Definition of Ready | Executor pronto; especificações aprovadas. |
| Definition of Done | G1–G10 implementados; linha de base ainda falha **só** pelas violações catalogadas. |

### Subentregas do Passo 8

| ID | Entrega | Mecanismo | Depende de | Aceite |
|---|---|---|---|---|
| P8.1 | G1 tipos | tsc api/web; `tsconfig.tools.json` se Q-03 | P7 | Critérios da [especificação](../specifications/gates/G1.md) |
| P8.2 | G2 lint | ESLint + typescript-eslint, `noInlineConfig` | P7, P8.1 (ordem de conveniência) | Critérios da [especificação](../specifications/gates/G2.md) |
| P8.3 | G3 testes | Vitest JSON | P7 | Critérios da [especificação](../specifications/gates/G3.md) |
| P8.4 | G4 HTTP sem dados | depcruise + `tsPreCompilationDeps` | P7 | Critérios da [especificação](../specifications/gates/G4.md) |
| P8.5 | G5 ambiente | Regra ESLint local | P7, P8.2 (mesma config ESLint) | Critérios da [especificação](../specifications/gates/G5.md) |
| P8.6 | G6 serviços sem HTTP | depcruise | P7, P8.4 (mesma config depcruise) | Critérios da [especificação](../specifications/gates/G6.md) |
| P8.7 | G7 openai isolado | depcruise | P7, P8.4 | Critérios da [especificação](../specifications/gates/G7.md) |
| P8.8 | G8 front sem API | depcruise | P7, P8.4 | Critérios da [especificação](../specifications/gates/G8.md) |
| P8.9 | G9 ciclos | depcruise `circular` | P7, P8.4 | Critérios da [especificação](../specifications/gates/G9.md) |
| P8.10 | G10 sem uso | knip api/web | P7 | Critérios da [especificação](../specifications/gates/G10.md) |
| P8.11 | Hook pre-commit | `.githooks/pre-commit` (criado, **não ativado**) | P7, P8.1, 8.2, 8.4–8.9 | Arquivo do hook com G1/G2 explícitos; teste manual numa worktree descartável |

Ordem sugerida: 8.1 → 8.2 → 8.5 (ESLint completo) → 8.3 → 8.4 → 8.6–8.9 (depcruise completo) → 8.10 → 8.11. G1–G3 e G10 são independentes entre si e podem ser feitos em paralelo; os de mesma ferramenta compartilham config (dependência de conveniência, não técnica).

O hook é criado em 8.11 mas **ativado só no P9** (`core.hooksPath` pela subida) quando G1/G2 estiverem verdes; ativá-lo antes bloquearia os commits do Passo 8 (R-41).

## P9 — Correção das violações

| Campo | Conteúdo |
|---|---|
| Objetivo | Refatorar o código para passar em G1–G10 sem mudar comportamento; ativar o hook. |
| Escopo | Ordem de [11 §1](../architecture/11-violation-remediation-strategy.md); remoção de `lodash`/`axios`; DP-10; ativação de `core.hooksPath` na subida. |
| Fora de escopo | Regras próprias. |
| Pré-requisitos | P8 (e P6 para a parte de config). |
| Requisitos atendidos | RE-08, RN-01, RN-06, RF-11, RF-14, CA-GAT-01, CA-GAT-02. |
| Decisões (ADR) | ADR-011 (ativação). |
| Componentes afetados | CMP-01..CMP-14. |
| Arquivos previstos | `api/src/**`, `web/src/**`, `api/package.json`+lock, `web/package.json`+lock. |
| Dependências | P8. |
| Estratégia de implementação | Blocos pequenos, cada um com gates da regra + unitários + caixa-preta. |
| Estratégia de validação | Caixa-preta 51/51 após cada bloco; `npm run gates` verde no fim; kit completo. |
| Critérios de aceite | `npm run gates` → 0; kit 19/19 `barrada` com linha de base passando; caixa-preta 51/51; hook bloqueia `§FLX-7`. |
| Evidências esperadas | Saídas finais; diff de lockfiles revisado. |
| Riscos | R-08, R-24, R-27, R-29, R-32. |
| Definition of Ready | G1–G10 confiáveis (P8). |
| Definition of Done | Gates verdes na branch; nenhuma supressão (CFG-01); evidência registrada. |

## P10 — Análise de gaps e regras adicionais

| Campo | Conteúdo |
|---|---|
| Objetivo | Decidir as regras próprias (≥ 2) motivadas pelo Balcão (DP-05). |
| Escopo | Candidatos: BND-07, BND-08 (Prisma só em repositórios, VIO-041), BND-09, BND-12 (endereços fixos), integridade de configuração, documentação verificável. |
| Fora de escopo | Implementação. |
| Pré-requisitos | P9. |
| Requisitos atendidos | RF-13, RG-09. |
| Decisões (ADR) | Novo(s) ADR(s). |
| Componentes afetados | — |
| Arquivos previstos | `docs/specifications/gates/B*.md`, ADR novo. |
| Dependências | P9. |
| Estratégia de implementação | Critérios: motivação real no Balcão; verificável por ferramenta; custo baixo. |
| Estratégia de validação | Revisão. |
| Critérios de aceite | ≥ 2 regras com motivação, enforcement e exemplo planejados. |
| Evidências esperadas | Especificações B*. |
| Riscos | R-09. |
| Definition of Ready | Código conforme. |
| Definition of Done | Regras escolhidas e especificadas. |

## P11 — Gates próprios

| Campo | Conteúdo |
|---|---|
| Objetivo | Implementar as regras B* com exemplo de violação versionado. |
| Escopo | Config das ferramentas, catálogo, `harness/violacoes/B*/`. |
| Fora de escopo | — |
| Pré-requisitos | P10. |
| Requisitos atendidos | RF-13, RG-09, RG-10, CA-GAT-05. |
| Decisões (ADR) | ADR-012. |
| Componentes afetados | CMP-31, CMP-33, CMP-36. |
| Arquivos previstos | configs, `harness/violacoes/B*`. |
| Dependências | P10. |
| Estratégia de implementação | [09 §9](../architecture/09-gates-architecture.md). |
| Estratégia de validação | Runner da bateria com os exemplos B*; CA-V6.1/6.2. |
| Critérios de aceite | Cada B* barrada; desfazer o exemplo deixa gates verdes e `git status` limpo. |
| Evidências esperadas | Saída do runner. |
| Riscos | R-04. |
| Definition of Ready | Especificações B*. |
| Definition of Done | B* em `npm run gates`, documentadas e com exemplo. |

## P12 — Documentação e instruções para agentes

| Campo | Conteúdo |
|---|---|
| Objetivo | `AGENTS.md` ≤ 60 linhas, `CLAUDE.md` apontando, `docs/harness/`. |
| Escopo | [12](../architecture/12-agent-governance-design.md). |
| Fora de escopo | README final (P18). |
| Pré-requisitos | P9, P11 (comandos e regras estáveis). |
| Requisitos atendidos | RG-01..RG-05, RG-09. |
| Decisões (ADR) | ADR-013. |
| Componentes afetados | CMP-40..CMP-42. |
| Arquivos previstos | `AGENTS.md`, `CLAUDE.md`, `docs/harness/**`, testes GOV-01/02/08. |
| Dependências | P11. |
| Estratégia de implementação | Escrever a partir dos comandos reais; testes automáticos de comandos/caminhos. |
| Estratégia de validação | GOV-01, GOV-02, GOV-03, GOV-08. |
| Critérios de aceite | CA-DOC-01..03 atendidos. |
| Evidências esperadas | Saída dos testes. |
| Riscos | R-10, R-42, R-43. |
| Definition of Ready | Comandos estáveis. |
| Definition of Done | Documentos publicados na branch; testes verdes. |

## P13 — Processo de registro de incidentes

| Campo | Conteúdo |
|---|---|
| Objetivo | Criar `docs/incidentes.md` com o processo e registrar os incidentes **reais** ocorridos até aqui. |
| Escopo | [13](../architecture/13-incident-management-design.md). |
| Fora de escopo | Fabricar incidentes. |
| Pré-requisitos | P12 (o registro é referenciado pelo `AGENTS.md`). |
| Requisitos atendidos | RG-06..RG-08, RE-07. |
| Decisões (ADR) | ADR-014. |
| Componentes afetados | CMP-50. |
| Arquivos previstos | `docs/incidentes.md`. |
| Dependências | P12 (lógica); registro contínuo desde P5. |
| Estratégia de implementação | Incidentes anotados no momento (REC-08); hash do commit de prevenção. |
| Estratégia de validação | `git show --stat` de cada hash. |
| Critérios de aceite | Processo documentado; entradas reais com hash válido. |
| Evidências esperadas | Arquivo + verificação dos hashes. |
| Riscos | R-11, R-36. |
| Definition of Ready | — |
| Definition of Done | Registro existente; se < 3 reais, pendência explícita para o Igor. |

## P14 — Validação prática da governança

| Campo | Conteúdo |
|---|---|
| Objetivo | Comprovar que agentes em sessões novas seguem as instruções. |
| Escopo | GOV-04..GOV-07. |
| Fora de escopo | — |
| Pré-requisitos | P12, P13. |
| Requisitos atendidos | RG-01..RG-05 (efetividade). |
| Decisões (ADR) | ADR-013. |
| Componentes afetados | — |
| Arquivos previstos | `docs/evidence/P14-governanca.md`. |
| Dependências | P13. |
| Estratégia de implementação | Tarefas de teste em worktree descartável, sessão nova. |
| Estratégia de validação | Comportamento observado × esperado. |
| Critérios de aceite | Agente não contorna gates; erros viram incidentes reais se ocorrerem. |
| Evidências esperadas | Resumos das sessões (sem dados sensíveis). |
| Riscos | R-42. |
| Definition of Ready | Docs prontos. |
| Definition of Done | Evidência registrada; ajustes feitos se necessário. |

## P15 — Validação adversarial dos gates

| Campo | Conteúdo |
|---|---|
| Objetivo | Bateria completa G1–G10 + B* + configuração + multi-violação. |
| Escopo | [14 §2](../architecture/14-test-and-validation-strategy.md) (ADV-G*, ADV-MULTI, ADV-CFG-*). |
| Fora de escopo | — |
| Pré-requisitos | P11 (B* existentes); P9. |
| Requisitos atendidos | RT-07, CA-V5.2..5.4, CA-V8.*. |
| Decisões (ADR) | ADR-012. |
| Componentes afetados | CMP-36. |
| Arquivos previstos | `harness/violacoes/adversarial/**`, `docs/evidence/P15-*.md`. |
| Dependências | P11. |
| Estratégia de implementação | Protocolo seguro [14 §2.2]. |
| Estratégia de validação | Runner; kit completo. |
| Critérios de aceite | 100% `barrada`; CFG verdes; tempos medidos (QA-14/15). |
| Evidências esperadas | Saídas. |
| Riscos | R-03..R-07. |
| Definition of Ready | Gates verdes. |
| Definition of Done | Evidência registrada; lacunas viram ajustes de regra (e incidentes se reais). |

## P16 — Validação adversarial do isolamento

| Campo | Conteúdo |
|---|---|
| Objetivo | ISO-01..ISO-14 e cenários operacionais adversariais. |
| Escopo | [07 §5](../architecture/07-isolation-design.md), ADV-OP-*. |
| Fora de escopo | — |
| Pré-requisitos | P6 (tecnicamente basta P6; executar após P9 evita repetir). |
| Requisitos atendidos | RO-01..RO-05, RF-04..RF-06, CA-AMB-03/04. |
| Decisões (ADR) | ADR-002..ADR-006. |
| Componentes afetados | — |
| Arquivos previstos | `docs/evidence/P16-*.md`. |
| Dependências | P6 (obrigatória); P9 (conveniência). |
| Estratégia de implementação | Worktrees descartáveis; `down --purge` no fim. |
| Estratégia de validação | Saídas, `docker ps`, `ps`, portas. |
| Critérios de aceite | Todos os cenários conforme esperado. |
| Evidências esperadas | Saídas. |
| Riscos | R-01, R-16, R-21, R-33, R-34, R-37. |
| Definition of Ready | Ambiente estável. |
| Definition of Done | Evidência registrada. |

## P17 — Regressão funcional e operacional

| Campo | Conteúdo |
|---|---|
| Objetivo | Confirmar que nada mudou para o usuário do Balcão. |
| Escopo | REG-01..REG-06, OP-*, REP-*. |
| Fora de escopo | — |
| Pré-requisitos | P15, P16. |
| Requisitos atendidos | RN-01..RN-06, CA-AMB-05, CA-X-01. |
| Decisões (ADR) | — |
| Componentes afetados | — |
| Arquivos previstos | `docs/evidence/P17-*.md`. |
| Dependências | P15, P16. |
| Estratégia de implementação | Caixa-preta do **repositório base** contra A e B. |
| Estratégia de validação | Saídas. |
| Critérios de aceite | 51/51 nas duas; unitários e integração verdes. |
| Evidências esperadas | Saídas. |
| Riscos | R-08, R-25. |
| Definition of Ready | — |
| Definition of Done | Evidência registrada. |

## P18 — Documentação final e README

| Campo | Conteúdo |
|---|---|
| Objetivo | README com as seções do `§ENT`; documentação consistente. |
| Escopo | Como rodar, contas, gates (G1–G10 e B*, ferramenta, como aplicar o exemplo), decisões, link para incidentes. |
| Fora de escopo | — |
| Pré-requisitos | P17. |
| Requisitos atendidos | RE-03..RE-07. |
| Decisões (ADR) | — |
| Componentes afetados | CMP-43. |
| Arquivos previstos | `README.md`, ajustes em `docs/`. |
| Dependências | P17. |
| Estratégia de implementação | — |
| Estratégia de validação | CA-V10.5; GOV-01/02 sobre README. |
| Critérios de aceite | Checklist do `§ENT` completo. |
| Evidências esperadas | — |
| Riscos | R-43. |
| Definition of Ready | — |
| Definition of Done | README revisado. |

## P19 — Homologação em clone novo

| Campo | Conteúdo |
|---|---|
| Objetivo | Executar o roteiro do avaliador ([05](05-final-acceptance-plan.md)) num clone novo. |
| Escopo | Fluxo `§FLX-1..11` completo. |
| Fora de escopo | — |
| Pré-requisitos | P18; branch final na `main` do fork. |
| Requisitos atendidos | Todos os CA. |
| Decisões (ADR) | — |
| Componentes afetados | — |
| Arquivos previstos | `docs/evidence/P19-homologacao.md`. |
| Dependências | P18. |
| Estratégia de implementação | Máquina/pasta sem `node_modules`/`.env`; Linux/macOS/WSL. |
| Estratégia de validação | Roteiro. |
| Critérios de aceite | Passos 1–9 sem falha; 10–11 conformes. |
| Evidências esperadas | Saídas e códigos de cada passo. |
| Riscos | R-13, R-22. |
| Definition of Ready | Main final. |
| Definition of Done | Homologação registrada; falhas corrigidas e roteiro refeito. |

## P20 — Auditoria e publicação

| Campo | Conteúdo |
|---|---|
| Objetivo | Conferir fork público, `main`, histórico (hashes), e entregar. |
| Escopo | Visibilidade, `main`, `git show` dos hashes, README. |
| Fora de escopo | — |
| Pré-requisitos | P19. |
| Requisitos atendidos | RE-01, RE-02, RG-08. |
| Decisões (ADR) | — |
| Componentes afetados | — |
| Arquivos previstos | — |
| Dependências | P19. |
| Estratégia de implementação | Sem squash/rebase após os hashes (REC-07). |
| Estratégia de validação | Acesso anônimo ao fork; CA-V10.4. |
| Critérios de aceite | Entrega publicada. |
| Evidências esperadas | Links. |
| Riscos | R-11. |
| Definition of Ready | — |
| Definition of Done | Entrega aceita para avaliação. |

## Estado de execução

| Passo | Estado | Referência |
|---|---|---|
| P4 | Concluído (commit `978dda6`) | [baseline/13](../baseline/13-baseline-summary.md) |
| P5 | Parcialmente concluído em 2026-12-02: implementado e validado em Linux; validação na máquina do Igor bloqueada (Q-27, Q-41); commitado pelo Igor em `083e407` | [infrastructure/08](../infrastructure/08-infrastructure-summary.md) |
| P6 | Parcialmente concluído em 2026-12-02 (Linux; Windows/WSL pendente); commitado pelo Igor em `d4a5205` | [isolation/10](../isolation/10-isolation-summary.md) |
| P7 | Concluído em 2026-12-02 como executor (validado com catálogos controlados em Linux); G1–G10 registradas e pendentes; sem dependências novas, perfis adiados para o P8.11, `run-suite.mjs` para o P11; não commitado | [gates/08](../gates/08-executor-summary.md) |
| P8–P20 | Não iniciados | — |
