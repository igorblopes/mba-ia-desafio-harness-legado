# 06 — Avaliação de Riscos da Arquitetura

> Base: [requirements/07](../requirements/07-risk-register.md) (R-01..R-23) e [discovery/15](../discovery/15-technical-risk-register.md) (R-24..R-32). IDs preservados; riscos novos a partir de **R-33**.
> **Nenhum risco é encerrado nesta etapa**: mitigação planejada não é mitigação comprovada. Status possíveis: *Mitigado conceitualmente* (há decisão, falta validar), *Depende de validação técnica*, *Sem solução*, *Introduzido pela arquitetura*, *Agravado*.

## 1. Riscos existentes revisados

| ID | Risco | Situação após o Passo 3 | Mitigação / ADR | Entrega | Critério de encerramento | Status |
|---|---|---|---|---|---|---|
| R-01 | Isolamento insuficiente | 30 recursos com estratégia ([07](../architecture/07-isolation-design.md)) | ADR-002..006 | P6, P16 | ISO-01..14 conformes | Mitigado conceitualmente |
| R-02 | Configuração local não versionada | `.env` gerado; `npm ci`; pré-requisitos checados | ADR-006, ADR-007 | P5, P19 | REP-01 em clone novo | Mitigado conceitualmente |
| R-03 | Gates só pegam o kit | Bateria adversarial (≈ 40 cenários) | ADR-012 | P8, P15 | Bateria 100% | Depende de validação técnica |
| R-04 | Regra desligada silenciosamente | Achado sem mapeamento = erro; CFG-01..08; bateria a cada mudança | ADR-009, ADR-012 | P8, P15 | ADV-CFG-01..03 detectados | Depende de validação técnica |
| R-05 | Falsos positivos (G10) | Entradas explícitas no knip; sem `ignore` | ADR-010 | P8.10 | Código conforme passa sem `ignore` | Depende de validação técnica |
| R-06 | Falsos negativos em imports de tipo | depcruise `tsPreCompilationDeps: true`; TV-01..03 | ADR-010 | P8.4–8.9 | Bateria G4/G6/G8/G9 com tipo | Depende de validação técnica |
| R-07 | Órfãos/ciclos não analisados | Cruise sobre pastas inteiras; `include` do tsc; knip `project` | ADR-010 | P8 | ADV-G1-01, ADV-G9-01 | Mitigado conceitualmente |
| R-08 | Regressão funcional | Ordem de correção; caixa-preta após cada bloco | [11](../architecture/11-violation-remediation-strategy.md) | P9, P17 | 51/51 em A e B | Mitigado conceitualmente |
| R-09 | Interpretação do brief | Q-01, derivados e Q-27 seguem **abertas**; leitura mais estrita adotada (T-07) | — | Igor | Respostas registradas | Sem solução (depende do Igor) |
| R-10 | Instruções erradas para agentes | `AGENTS.md` novo + GOV-01..08 | ADR-013 | P12, P14 | GOV conformes | Mitigado conceitualmente |
| R-11 | Hashes de incidentes inválidos | Sem reescrever histórico; hash do commit de prevenção | ADR-014 | P13, P20 | CA-V10.4 | Mitigado conceitualmente |
| R-12 | Falta de evidência | Estratégia de evidências | ADR-014, [04](04-evidence-strategy.md) | Todos | Evidências validadas por marco | Mitigado conceitualmente |
| R-13 | Incompatibilidade com critérios oficiais | Roteiro do avaliador com caixa-preta do repositório base | [05](05-final-acceptance-plan.md) | P19 | Roteiro sem falha | Mitigado conceitualmente |
| R-14 | Seed não idempotente | `upsert` + criação condicional | [11 §4](../architecture/11-violation-remediation-strategy.md) | P5 | REP-02 | Mitigado conceitualmente |
| R-15 | CRLF/Windows | ADR-008 **bloqueado por Q-27**; harness em Node | ADR-008 | P4/P5 | REP-01 no ambiente decidido | Sem solução (aguarda Q-27) |
| R-16 | Derrubada afeta outra cópia | Projeto Compose por ID; PIDs validados | ADR-004, ADR-005 | P6, P16 | ISO-06, ISO-11 | Mitigado conceitualmente |
| R-17 | Lockfile reescrito | `npm ci` sempre | ADR-007 | P5 | REP-14 | Mitigado conceitualmente |
| R-18 | Artefatos não ignorados | `.balcao/` + saídas em `os.tmpdir()` | ADR-001 | P5 | REP-13 | Mitigado conceitualmente |
| R-19 | Hook inativo | `core.hooksPath` pela subida; vale em worktrees (hipótese) | ADR-011 | P9, P19 | CA-V7.1, 7.4 | Depende de validação técnica |
| R-20 | Esforço acima do previsto | Plano com 17 entregas e 11 subentregas | [01](01-implementation-plan.md) | — | — | **Agravado** (escopo de validação grande) |
| R-21 | Processos órfãos/duplicados | Grupos de processos, PID + linha de comando, sinais | ADR-005 | P5, P16 | CA-V9.4, REP-02 | Mitigado conceitualmente |
| R-22 | Conflito com serviços da máquina | Portas dinâmicas; bind 127.0.0.1 | ADR-003 | P6 | ISO-09 | Mitigado conceitualmente |
| R-23 | Triagem > 15 s | Intervalos atuais mantidos | — | P17 | REG-06 | Depende de validação técnica |
| R-24 | Testes dependem de elisão de import de tipo | Erros movidos para `domain/` | [11](../architecture/11-violation-remediation-strategy.md) | P9 | G3 verde | Mitigado conceitualmente |
| R-25 | Caixa-preta frágil a dados compartilhados | Banco por cópia | ADR-004 | P16, P17 | REG-01/02 | Mitigado conceitualmente |
| R-26 | CORS por cópia × contrato | Padrão igual ao atual; só a origem muda | ADR-006 | P6 | Caixa-preta + ISO-05 | Mitigado conceitualmente |
| R-27 | Remoção de deps altera lockfile | Uma vez, revisada | ADR-007 | P9 | Diff só com remoções | Mitigado conceitualmente |
| R-28 | Integração apaga o banco configurado | `DATABASE_URL_TEST` = `<db>_test` | ADR-004 | P5 | Inspeção do `.env` | Mitigado conceitualmente |
| R-29 | Unificar sugestão muda texto fake | Preservar prompt/resposta da rota; **DP-10 aberta** | [11](../architecture/11-violation-remediation-strategy.md) | P9 | Caixa-preta `suggest` | Depende de decisão (DP-10) |
| R-30 | Escopo dos verificadores < escopo das regras | Escopos explícitos por gate; Q-03/Q-04 abertas | ADR-010 | P8 | CFG-02 | Depende de validação técnica |
| R-31 | Node mínimo efetivo 22.12 | Verificado pela subida | ADR-001 | P5 | REP-11 | Mitigado conceitualmente |
| R-32 | Front sem testes | Roteiro manual + `tsc`/lint + G8 | [14](../architecture/14-test-and-validation-strategy.md) | P9, P17 | REG-05 | Sem solução automatizada (aceito) |

## 2. Riscos novos

| ID | Descrição | Evidência / motivação | Prob. | Impacto | Severidade | Mitigação | ADR | Entrega | Critério de encerramento | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| R-33 | Pasta movida/renomeada vira outra instância; a antiga fica órfã | ID depende do caminho (ADR-002) | Baixa | Médio | Baixa | Aviso com o ID antigo; `docker compose ls` documentado | ADR-002 | P6 | Mensagem testada | Introduzido pela arquitetura |
| R-34 | Corrida na alocação de portas entre subidas simultâneas | Teste de porta livre e uso não são atômicos | Média | Médio | Média | `strictPort`/`EADDRINUSE` → realocar 1×; mensagem | ADR-003 | P6, P16 | ISO-08 | Introduzido pela arquitetura |
| R-35 | `npm ci` apaga `node_modules` com processos da cópia no ar | Comportamento do `npm ci` | Média | Médio | Média | Parar processos antes de reinstalar | ADR-007 | P5 | REP-05 | Introduzido pela arquitetura |
| R-36 | Menos de três incidentes reais até a entrega | RG-06 exige ≥ 3; não se pode fabricar | Média | Alto | **Alta** | Registrar no momento (REC-08) desde P5; pendência explícita ao Igor se faltar | ADR-014 | P13, P18 | ≥ 3 entradas reais | Sem solução garantida |
| R-37 | PID reciclado leva a sinalizar processo alheio | PIDs são reutilizados pelo SO | Baixa | Alto | Média | Conferir linha de comando com caminho da cópia | ADR-005 | P5, P16 | ISO-11 | Introduzido pela arquitetura |
| R-38 | Dependência excessiva de scripts próprios | Executor, adaptadores, gerenciador | Média | Médio | Média | Ferramentas maduras + camada fina; testes do executor | ADR-001, ADR-009 | P7 | Testes do executor verdes | Introduzido pela arquitetura |
| R-39 | Colisão de ID da instância | 8 hex de SHA-256 | Muito baixa | Alto | Baixa | Conferência do ID salvo × calculado; `BALCAO_INSTANCE` | ADR-002 | P6 | — | Introduzido pela arquitetura |
| R-40 | Subida sobrescreve chaves do `.env` definidas pelo usuário | `.env` passa a ser gerado | Média | Médio | Média | Merge: só chaves gerenciadas são escritas | ADR-006 | P5 | REP-08 | Introduzido pela arquitetura |
| R-41 | Hook bloqueando commits durante P8/P9 | Gates falham até o fim do P9 | Alta | Médio | Média | Hook criado em 8.11 e ativado só no P9 | ADR-011 | P8, P9 | Ativação após gates verdes | Introduzido pela arquitetura |
| R-42 | Divergência entre instruções e enforcement | Duas fontes (AGENTS.md × configs) | Média | Médio | Média | IDs comuns; GOV-01/02 automáticos | ADR-013 | P12 | GOV conformes | Mitigado conceitualmente |
| R-43 | Documentação excessiva para agentes | Volume deste próprio Passo 3 | Média | Médio | Média | `AGENTS.md` ≤ 60 linhas como índice; detalhe sob demanda | ADR-013 | P12, P18 | CA-V10.1 | Mitigado conceitualmente |
| R-44 | Incompatibilidade entre versões das ferramentas (Node 22.12, TS 5.9, ESLint, typescript-eslint, depcruise, knip) | Versões ainda não fixadas | Média | Médio | Média | Fixar no lock da raiz no P7 após teste | ADR-010 | P7 | `npm run gates -- --list` e unidades executam | Depende de validação técnica |
| R-45 | Inicialização parcial deixa recursos meio criados | Falha entre etapas da subida | Média | Médio | Média | Encerrar o que a execução iniciou; `down` tolera estado parcial | ADR-005 | P5, P16 | ADV-OP-04 | Mitigado conceitualmente |
| R-46 | Leitura estrita de tipo (T-07) diverge da do avaliador | Q-07/Q-08 abertas | Baixa | Baixo | Baixa | Estrita é superconjunto: pega tudo que a leitura literal pega | ADR-010 | P8 | — | Aceito |

## 3. Prioridades

1. **R-36** (incidentes reais) — único risco alto sem solução técnica; depende de acontecer e de registrar na hora.
2. **R-15 / R-09** — dependem de respostas do Igor (Q-27, Q-01, derivados).
3. **R-03, R-04, R-06** — efetividade dos gates; resolvidos só por execução (P8, P15).
4. **R-20** — esforço; o plano permite paralelizar P5/P6 com P7/P8.
