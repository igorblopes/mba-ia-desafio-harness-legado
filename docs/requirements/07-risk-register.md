# 07 — Registro de Riscos

> Referências: [02](02-requirements-catalog.md) · [03](03-mandatory-gates.md) · [04](04-acceptance-criteria.md) · [06](06-open-questions.md)
>
> Probabilidade e impacto são **preliminares** (antes do diagnóstico do Passo 2). Escala: Baixa/Média/Alta. Exposição = combinação qualitativa. As mitigações são estratégias, não decisões de ferramenta.

| ID | Risco | Prob. | Impacto | Exposição | Requisitos afetados | Gatilho / sinal | Estratégia preliminar de mitigação |
|---|---|---|---|---|---|---|---|
| R-01 | **Isolamento insuficiente entre cópias**: sobra algum endereço fixo (porta, CORS, URL da API no front, pasta de anexos, nome de container/volume/rede, nome do banco). | Alta | Alto | **Crítica** | RO-01..RO-05, RF-17, RF-18 | Erro de porta, CORS, chamado vazando entre cópias. | Inventariar todos os endereços fixos no Passo 2 (pista 1: "dos dois lados"); testar sempre com duas worktrees simultâneas (CA-V2.*, CA-V3.*). |
| R-02 | **Dependência de configuração local não versionada** (`.env`, `node_modules`, Postgres local, ferramentas globais). | Média | Alto | Alta | RF-01, RO-07, RNF-01, RT-08 | "Funciona na minha máquina". | Validar sempre em clone novo em pasta nova (REC-01, CA-V1.1); nenhuma ferramenta fora de Docker/Git/Node no host. |
| R-03 | **Gates que só detectam as violações conhecidas do kit**. | Alta | Alto | **Crítica** | RT-07, RF-12 | Kit 100% verde, mas variações passam. | Bateria adversarial própria (REC-05, CA-V5.4), com variações de nome, sintaxe e local (ver [03](03-mandatory-gates.md)). |
| R-04 | **Regra silenciosamente desabilitada** (opção errada, warning não tratado como falha, `include`/`exclude` incompleto, padrão de arquivo que não cobre `.tsx`/subpastas). | Média | Alto | Alta | RT-01..RT-04, RA-01..RA-06, RT-06 | Gates continuam verdes após mudança de configuração. | Rodar o kit a cada mudança de configuração (REC-03); tratar warning como falha em G2; revisar cobertura de arquivos (CA-V8.2). |
| R-05 | **Falsos positivos** (principalmente G10: entradas, configs, tipos ambientes) levando à tentação de excluir arquivos. | Média | Médio | Média | RT-04, RT-06 | Gate acusa arquivo legítimo. | Definir entradas a partir do diagnóstico ([Q-06](06-open-questions.md#q-06)); corrigir a configuração de entradas, nunca excluir arquivos de `api/src`/`web/src`. |
| R-06 | **Falsos negativos em imports só de tipo** (G6, G8; e possivelmente G4, G7, G9). | Alta | Alto | **Crítica** | RA-01, RA-03..RA-06 | `import type` passa despercebido. | Testar explicitamente `import type` e `import { type X }` por regra (T9, REC-10). |
| R-07 | **Ciclos e arquivos órfãos não analisados**: ferramenta que parte só das entradas não vê arquivos não importados (as violações do kit são órfãs). | Média | Alto | Alta | RA-06, RT-01, RT-02 | Kit `G09`/`G01` não barrados. | Garantir que cada verificação cubra todos os arquivos das pastas, não só os alcançáveis. |
| R-08 | **Regressão funcional** durante a refatoração (G4/G6 mexem em boa parte da API). | Alta | Alto | **Crítica** | RN-01, RN-04, RE-08 | Suíte caixa-preta falha; status/corpos diferentes. | Suíte caixa-preta **do repositório base** como cinto de segurança após cada refatoração; mudanças pequenas e verificadas. |
| R-09 | **Interpretação incorreta do brief** (escopos de G1/G2/G10, 9 × 11 passos, imports de tipo). | Média | Alto | Alta | Vários | Divergência com o avaliador. | Registro em [06](06-open-questions.md); escolher a interpretação mais estrita quando a dúvida afetar a avaliação. |
| R-10 | **Instruções insuficientes ou desatualizadas para agentes** (`AGENTS.md` > 60 linhas, comando citado que não existe, sessão aberta com a versão antiga). | Média | Médio | Média | RG-01..RG-05 | Agente executa comando inexistente. | Verificação mecânica de comandos/caminhos (CA-V10.3); nova sessão após trocar instruções (REC-02). |
| R-11 | **Hashes de incidentes inválidos** (history rewrite, squash, commit que não mexe no harness). | Média | Alto | Alta | RG-07, RG-08 | `git show` falha ou mostra mudança fora do harness. | REC-07; registrar o incidente no mesmo fluxo em que o commit é feito (REC-08); verificar com `git show --stat` antes da entrega. |
| R-12 | **Ausência de evidências de conformidade** (configuração tratada como prova). | Média | Médio | Média | Todos os CA | Critério marcado sem log/saída. | Exigir evidência por critério ([04 §1](04-acceptance-criteria.md#1-princípios-de-verificação)). |
| R-13 | **Incompatibilidade com os critérios oficiais** (suíte base diferente da local; fluxo executado de forma diferente). | Baixa | Alto | Média | RN-01, todos os CA-V | Suíte base falha e a local passa. | Executar o fluxo do avaliador **literalmente**, com a suíte clonada do repositório base (PR-01). |
| R-14 | **Seed não idempotente** quebrando a re-subida. | Alta (confirmado no README atual) | Alto | **Crítica** | RF-03, RO-06 | "Unique constraint failed". | Rodar a subida duas vezes seguidas em todo teste (pista 3, REC-09). |
| R-15 | **Fim de linha CRLF / desenvolvimento no Windows**: scripts com CRLF falham no Bash; `git status` aparece sujo em Git sem `autocrlf`. | Alta (observado) | Alto | **Crítica** | RT-08, RO-11 | `$'\r': command not found`; kit recusa rodar. | REC-01 (WSL/Linux), DP-09 (política de fim de linha), validação num clone Linux. |
| R-16 | **Derrubada afeta a outra cópia** (Postgres compartilhado, nome de projeto Docker igual entre worktrees, volume comum). | Média | Alto | Alta | RF-04, RF-05 | `copia-a` para de responder ao derrubar `copia-b`. | Resolver [Q-02](06-open-questions.md#q-02) em DP-01; testar CA-V9.1. |
| R-17 | **Lockfile reescrito** pela instalação (versão do npm). | Alta | Médio | Alta | RO-08, RO-11 | `git status` mostra `package-lock.json` modificado. | Instalação que respeita o lockfile (`§DICAS`); CA-X-05. |
| R-18 | **Artefatos gerados não ignorados** (logs, PIDs, `.env` por cópia, uploads, caches) sujando o `git status`. | Média | Médio | Média | RO-11 | Kit recusa rodar; commits acidentais. | CA-X-04 após subida e gates. |
| R-19 | **Hook inativo** num clone novo ou numa worktree. | Média | Alto | Alta | RF-14, RF-15 | Commit inválido aceito. | Ativação feita pela subida; testar em clone novo e em worktree (CA-V7.1, CA-V7.4). |
| R-20 | **Esforço acima do previsto** (5–8 h de referência) pela extensão da refatoração. | Média | Médio | Média | RE-08 | Gates com centenas de violações. | Deixar os gates guiarem a correção (pista 4); priorizar critérios eliminatórios (passos 1–9). |
| R-21 | **Processos órfãos ou duplicados** (worker/front que sobrevivem à derrubada ou duplicam na re-subida). | Média | Alto | Alta | RF-03, RF-04, RO-04 | Dois workers no mesmo banco; porta ocupada após derrubar. | Registro dos processos iniciados por cópia; CA-V9.4 e CA-V1.3. |
| R-22 | **Conflito com serviços existentes na máquina do avaliador** (ex.: Postgres local, porta comum ocupada). | Média | Médio | Média | RO-01, RF-01 | Subida falha por porta ocupada. | Não depender de portas fixas; informar falhas com mensagem clara. |
| R-23 | **Triagem acima de 15 s** (intervalo do worker, arranque lento). | Baixa | Médio | Baixa | RNF-02, RN-05 | Chamado continua "Em triagem". | Medir no CA-V3.1; não alterar comportamento da classificação. |

## Resumo

| Exposição | Quantidade | Riscos |
|---|---|---|
| Crítica | 6 | R-01, R-03, R-06, R-08, R-14, R-15 |
| Alta | 9 | R-02, R-04, R-07, R-09, R-11, R-16, R-17, R-19, R-21 |
| Média | 7 | R-05, R-10, R-12, R-13, R-18, R-20, R-22 |
| Baixa | 1 | R-23 |
| **Total** | **23** | |

## Atualizações do Passo 3 (arquitetura)

> Adicionado em 2026-12-01. Os riscos R-24..R-32 foram registrados no Passo 2 em [discovery/15](../discovery/15-technical-risk-register.md). A avaliação completa (situação de R-01..R-32 e riscos novos R-33..R-46) está em [planning/06](../planning/06-architecture-risk-assessment.md). **Nenhum risco foi encerrado**: mitigação planejada não é mitigação comprovada.

| ID | Risco novo | Severidade | Mitigação planejada | ADR | Status |
|---|---|---|---|---|---|
| R-33 | Pasta movida vira outra instância; antiga órfã | Baixa | Aviso com o ID antigo | ADR-002 | Aberto |
| R-34 | Corrida na alocação de portas | Média | Detectar `EADDRINUSE` e realocar 1× | ADR-003 | Aberto |
| R-35 | `npm ci` apaga `node_modules` com processos no ar | Média | Parar processos antes de reinstalar | ADR-007 | Aberto |
| R-36 | Menos de três incidentes reais até a entrega | **Alta** | Registrar na hora; nunca fabricar; pendência ao Igor se faltar | ADR-014 | Aberto |
| R-37 | PID reciclado sinalizado por engano | Média | Conferir linha de comando | ADR-005 | Aberto |
| R-38 | Dependência excessiva de scripts próprios | Média | Camada fina + testes do executor | ADR-001, ADR-009 | Aberto |
| R-39 | Colisão de ID de instância | Baixa | Conferência do ID salvo | ADR-002 | Aberto |
| R-40 | Subida sobrescreve chaves do `.env` do usuário | Média | Merge só de chaves gerenciadas | ADR-006 | Aberto |
| R-41 | Hook bloqueando commits nos Passos 8–9 | Média | Ativar só no P9 | ADR-011 | Aberto |
| R-42 | Divergência instruções × enforcement | Média | IDs comuns; GOV-01/02 | ADR-013 | Aberto |
| R-43 | Documentação excessiva para agentes | Média | `AGENTS.md` como índice ≤ 60 linhas | ADR-013 | Aberto |
| R-44 | Incompatibilidade entre versões das ferramentas | Média | Fixar no lock da raiz após teste (P7) | ADR-010 | Aberto |
| R-45 | Inicialização parcial deixa recursos | Média | Encerrar o que a execução iniciou | ADR-005 | Aberto |
| R-46 | Leitura estrita de tipo diverge da do avaliador | Baixa | Estrita é superconjunto | ADR-010 | Aceito |

Agravado no Passo 3: **R-20** (esforço), pelo volume de validação planejado.

## Atualizações do Passo 4 (baseline)

> Adicionado em 2026-12-01. Evidências em [baseline/12](../baseline/12-baseline-evidence-index.md). Nenhum risco foi encerrado.

### Riscos revisados

| ID | Situação após a baseline | Evidência |
|---|---|---|
| R-02 (configuração local) | Confirmado: 18 dependências de estado local | [baseline/10](../baseline/10-local-state-dependencies.md) |
| R-35 (`npm ci` apaga `node_modules`) | Mantido; `npm ci` foi seguro com tudo parado | EVD-BASE-010..012 |
| Lockfile reescrito por `npm install` | Mitigado **na baseline** usando `npm ci` (hashes iguais); continua aberto enquanto o README mandar `npm install` | EVD-BASE-013 |

### Riscos novos

| ID | Descrição | Evidência | Prob. | Impacto | Severidade | Requisitos | Mitigação planejada | Entrega | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-47 | Imagem `postgres:16` sem digest muda entre máquinas e datas | `docker pull` (digest `ce811508…`) | Média | Médio | Média | RNF-01, RT-08 | Decidir no P5 se fixa digest ou aceita a tag | P5 | Aberto |
| R-48 | Baseline executada em Linux; comportamento no Windows do Igor desconhecido | BASE-FAIL-010 | Alta | Médio | Alta | RT-08, RNF-01 | Responder Q-27/Q-41 e repetir a instalação e a subida no ambiente escolhido | Igor, P5 | Aberto |
| R-49 | Scripts em CRLF no working tree quebram Bash (kit e futuros scripts) | EVD-BASE-072 | Alta (no Windows) | Alto | Alta | RT-08, RO-12 | `.gitattributes` com `eol=lf` para `*.sh` (DP-09/Q-27) | P5 | Aberto |
| R-50 | Vulnerabilidades relatadas pelo `npm audit` (14) levam a atualizar dependências e quebrar o contrato | BASE-FAIL-006 | Baixa | Alto | Média | RN-01, RO-08 | Não atualizar sem necessidade; qualquer atualização em commit próprio com caixa-preta 51/51 | P9+ | Aceito |
| R-51 | Caixa-preta acumula dados e anexos; asserções de delta podem falhar com tráfego concorrente | BASE-FAIL-012 | Média | Médio | Média | RN-01, RO-05 | Rodar a suíte com uma cópia por vez e banco próprio | P6 | Aberto |
| R-52 | `upstream` com URL de push ativa permite push acidental no repositório base | EVD-BASE-005 | Baixa | Alto | Média | RE-01 | `git remote set-url --push upstream no_push` (recomendado, não aplicado) | Igor | Aberto |
| R-53 | Remote `upstream` nunca buscado (`fetch`) nesta máquina; divergência futura do base não seria vista | EVD-BASE-005 | Baixa | Médio | Baixa | RN-01, R-13 | `git fetch upstream` antes de P9 e P17 | P9, P17 | Aberto |

## Atualizações do Passo 5 (infraestrutura)

> 2026-12-02. Avaliação completa com evidências em [infrastructure/08 §4](../infrastructure/08-infrastructure-summary.md). Os registros anteriores ficam como histórico.

| ID | Status anterior | Mitigação implementada | Validação | Risco residual | Entrega para o restante | Status atualizado |
|---|---|---|---|---|---|---|
| R-02 | Aberto | `.env` gerado, `npm ci`, banco/migrations/seed/banco de testes automáticos | OP-01, EVD-P5-100/101 | anexos em `/tmp`, pré-requisitos de máquina | P6 | Mitigado parcialmente |
| R-14 | Aberto | seed idempotente | OP-04, OP-27, EVD-P5-111 | baixo | — | Mitigado |
| R-17 | Aberto | só `npm ci`; hash do lock antes/depois | OP-02, OP-10, OP-29 | npm de outra major não testado | P19 | Mitigado (Linux) |
| R-18 | Aberto | `.balcao/` ignorado | OP-29 | — | P7 (gates) | Mitigado |
| R-21 | Aberto | grupos de processos, registro validado, reconciliação | OP-04, OP-07, OP-11 | processos manuais só avisados | P16 | Mitigado (uma cópia) |
| R-22 | Aberto | falha antecipada, sem matar o dono | OP-19 | portas fixas | P6 | Mitigado parcialmente |
| R-31 | Aberto | verificação Node ≥ 22.12 | OP-14 | — | — | Mitigado |
| R-35 | Aberto | processos parados antes do `npm ci` | OP-10 | — | — | Mitigado |
| R-37 | Aberto | grupo + linha de comando | OP-23 | — | P16 | Mitigado (adversarial no P16) |
| R-40 | Aberto | só 3 chaves gerenciadas; demais preservadas | OP-08 | — | — | Mitigado |
| R-45 | Aberto | rollback dos iniciados; `status`; recuperação | OP-20, OP-21, OP-24 | container do banco mantido por desenho | — | Mitigado |
| R-47 | Aberto | digest observado registrado | — | tag móvel | P19 | Aberto |
| R-48 | Aberto | aviso no Windows; documentação | — | alto até Q-27/Q-41 | Igor | Aberto |
| R-49 | Aberto | scripts novos em `.mjs` | — | kit continua em Bash | P5→ após Q-27 | Aberto |

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Requisitos | Mitigação | Entrega | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-54 | Processo de dev iniciado à mão na mesma cópia bloqueia a subida | Passo 5 | Média | Baixo | Baixa | RF-01, RF-03 | Mensagem com os PIDs; instruções para agentes no P12 | P12 | Aberto |
| R-55 | Credenciais públicas de dev no relatório confundidas com segredos | Passo 5 | Baixa | Baixo | Baixa | RF-02 | Rotuladas como públicas; segredos mascarados | — | Aceito |

## Atualizações do Passo 6 (isolamento)

> 2026-12-02. Evidências em [isolation/07](../isolation/07-isolation-validation.md). Registros anteriores ficam como histórico.

| ID | Status anterior | Proteção implementada | Validação | Risco residual | Limitações | Entrega complementar | Status atualizado |
|---|---|---|---|---|---|---|---|
| R-01 | Aberto | Identidade por caminho; portas, banco, anexos, worker, CORS, JWT por cópia | ISO-001..024 | Windows/WSL não validado | Linux apenas | P16 (adversarial), Igor (Q-27) | Mitigado (Linux) |
| R-16 | Aberto | Projeto por id + checagem de `working_dir` antes de derrubar | ISO-015, 016, 021 | baixo | — | P16 | Mitigado |
| R-21 | Mitigado (uma cópia) | Propriedade "dentro de `<raiz>/`" | ISO-010, 019 | processos manuais só avisados | — | P16 | Mitigado (várias cópias) |
| R-22 | Mitigado parcialmente | Portas fora das padrão; realocação | ISO-018 | serviço externo na faixa 20000–32767 só provoca realocação | — | — | Mitigado |
| R-33 | Aberto | Estado de outra raiz descartado; órfãos listados com comando | ISO-019 | pasta movida com a cópia no ar deixa container órfão (listado, não removido) | por desenho | P16 | Mitigado parcialmente |
| R-34 | Aberto | Sequências por cópia + bind test + detecção no uso, ≤ 3 tentativas | ISO-004, 018c | três colisões seguidas = código 1 | — | P16 | Mitigado |
| R-37 | Mitigado | + binário dentro de `<raiz>/` | ISO-019 | — | — | P16 | Mitigado |
| R-39 | Aberto | Colisão detectada pelo `working_dir` (código 2) | estrutural + ISO-002 | colisão de 32 bits desprezível | não reproduzida (exigiria colisão de hash; coberta por `BALCAO_INSTANCE` igual no P16) | P16 | Mitigado |
| R-40 | Mitigado | Política de preservação para UPLOAD_DIR/JWT_SECRET do usuário | ISO-019 | — | — | — | Mitigado |
| R-45 | Mitigado | + trava local; falhas de B não afetam A | ISO-020, 004c | — | — | — | Mitigado |
| R-48 | Aberto | Mensagens de conflito do Docker Desktop tratadas | — | alto até Q-27/Q-41 | não executado no Windows | Igor | Aberto |

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Requisitos | Mitigação | Entrega | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-56 | Token de uma cópia aceito por outra (segredo JWT comum + middleware sem consulta ao usuário) | Passo 6 (análise de sessões) | Média | Médio | Média | RF-17, RO-05 | `JWT_SECRET` por cópia; segredo do usuário preservado com aviso | — | Mitigado (ISO-012) |
| R-57 | Consumo de recursos com várias cópias (um Postgres + 3 processos Node por cópia) | Passo 6 | Média | Baixo | Baixa | RO-05 | Medido: 3 cópias simultâneas sem falha no container de validação; `down` libera tudo | — | Aceito |
| R-58 | Porta definida por variável ficar gravada e reaparecer sem a variável | Passo 6 (OC-P6-01) | — | Baixo | Baixa | RO-01 | Corrigido: porta de origem "variável" não é reutilizada | — | Fechado (corrigido) |
| R-59 | Docker Desktop (WSL) publica portas no Windows: teste de porta no Linux não vê processos do Windows | Passo 6 | Média | Baixo | Baixa | RO-01, RT-08 | Colisão tratada no `compose up` ("Ports are not available") com realocação | Igor (Q-27) | Aberto |

## Atualizações do Passo 7 (executor de gates)

> 2026-12-02. Evidências em [gates/05](../gates/05-executor-validation.md). Riscos que dependem da implementação e validação das regras continuam abertos.

| ID | Status anterior | Proteção implementada | Evidência | Risco residual | Limitações | Entrega complementar | Status atualizado |
|---|---|---|---|---|---|---|---|
| R-04 (regra desligada em silêncio) | Aberto | Executor: completude contra `OFFICIAL_RULES`, sem campo de desligar, achado não mapeado = erro, escopo vazio = erro, código fora do contrato = erro | EXEC-005, gates/05 §4 | Configuração das ferramentas (exclude, severidade) ainda não existe | Lado das ferramentas não coberto | P8 (kit por gate), P15 | Aberto (mitigado no executor) |
| R-38 (dependência de scripts próprios) | Aberto | Executor fino, 9 módulos, sem dependências; 77 testes | EVD-P7-010 | Adaptadores do P8 são código próprio a testar | — | P8 | Mitigado parcialmente |
| R-44 (versões das ferramentas) | Aberto | Resolução só local, versão exibida no diagnóstico | EVD-P7-080 | Ferramentas ainda não instaladas na raiz | — | P8 | Aberto |
| R-41 (hook bloqueando commits) | Aberto | `--only` disponível; hook não criado | — | — | — | P8.11/P9 | Aberto |

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Requisitos | Mitigação | Entrega | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-60 | Gate pendente ou com erro lido como aprovado (falsa aprovação) | Passo 7 | Média | Alto | Alta | RF-11, RF-12 | `NOT IMPLEMENTED`/`ERROR`/`BLOCKED`/`NOT RUN` → código 2; nota "isto NÃO é aprovação" | — | Mitigado (EXEC-006, 014, 029) |
| R-61 | Ferramenta global ou de outra cópia usada no lugar da local | Passo 7 | Baixa | Médio | Baixa | RO-05, RO-12 | Só `node_modules` da cópia, `realpath` dentro da raiz, sem PATH/npx | — | Mitigado (EXEC-007/008, cópias) |
| R-62 | Subprocessos abandonados após timeout ou Ctrl+C | Passo 7 | Média | Médio | Média | RF-08 | Grupo de processos (POSIX) com SIGTERM → SIGKILL; netos verificados | P16 (adversarial) | Mitigado (Linux); Windows nativo só o processo direto |
| R-63 | Diagnóstico da ferramenta repete IDs `G<n>` e polui a contagem do kit ("cita N regras") | Passo 7 (análise do kit) | Média | Baixo | Baixa | RF-09 | Executor nunca junta ID e arquivo fora da lista; regras das ferramentas em minúsculas | P8 | Aberto |
| R-64 | Timeout padrão inadequado para uma ferramenta real (300 s) | Passo 7 | Baixa | Médio | Baixa | QA-15 | `timeoutMs` por unidade, limite 1800 s; medir no P8 | P8 | Aberto |
| R-65 | Escopo vazio quando a ferramenta não informa quantos arquivos analisou | Passo 7 | Média | Alto | Média | RT-06, RT-07 | `scanned` no adaptador quando existir; senão, estratégia por gate (fixture de cobertura, kit) | P8, P15 | Aberto |

## Atualizações do Passo 8 (gates obrigatórios)

> 2026-12-02. Evidências em [gates/mandatory](../gates/mandatory/01-mandatory-gates-overview.md). Só são mitigados os riscos com proteção **comprovada** por cenário.

| ID | Status anterior | Proteção implementada | Evidência | Risco residual | Limitações | Entrega complementar | Status atualizado |
|---|---|---|---|---|---|---|---|
| R-03 (só detecta o kit) | Aberto | Regras por pasta; 61 cenários de generalização (pastas novas, formas alternativas, barrels, aliases) | `efetividade-final/`, [mandatory/05](../gates/mandatory/05-generalization-evidence.md) | Variações não imaginadas | Cenários escritos por quem implementou | P16 (adversarial) | Mitigado |
| R-04 (regra desligada em silêncio) | Aberto (mitigado no executor) | Unidades `config-*` (severidade, opções proibidas, canários) + cobertura de escopo nos adaptadores | 30 cenários `err` | Enfraquecimento que nenhum canário exercita | — | P15 | Mitigado |
| R-05 (falsos positivos) | Aberto | 21 cenários positivos/limite; nenhuma exceção por arquivo | idem | Exports usados no próprio arquivo (Q-P8-02) | — | P9 | Mitigado |
| R-06 (falsos negativos de tipo) | Aberto | `tsPreCompilationDeps: true`, sem filtros; cenários `import type`, `{ type X }`, `import()` em tipo | G4-GEN-001/002/007, G6-GEN-001..003, G8-GEN-001/002, G9-GEN-001 | — | — | — | Mitigado |
| R-07 (ciclos/órfãos não analisados) | Aberto | depcruise analisa pastas inteiras; knip acusa órfãos inclusive em par | G9-GEN-003, G10-GEN-003 | — | — | — | Mitigado |
| R-12 (configuração como prova) | Aberto | Evidência por execução (cenários, kit, integral) | `passo-8/evidencias/` | — | — | — | Mitigado |
| R-17 (lockfile reescrito) | Aberto | Versões exatas; `npm ci` nas duas cópias sem diff nos lockfiles | `copias/00-resumo.txt` | — | — | — | Mitigado |
| R-38 (scripts próprios) | Mitigado parcialmente | Adaptadores e controles cobertos por 131 cenários + 77 testes do executor | EVD-P8-010, `efetividade-final/` | Manutenção dos adaptadores em atualização de ferramenta | — | — | Mitigado |
| R-44 (versões das ferramentas) | Aberto | Versões exatas na raiz; adaptadores falham em formato desconhecido | `copias/` (versões resolvidas) | Atualização futura | — | — | Mitigado |
| R-46 (leitura estrita de tipo) | Aceito | Estrita implementada (superconjunto) | — | — | — | — | Aceito |
| R-63 (IDs repetidos nos diagnósticos) | Aberto | Mensagens das regras sem `G<n>` maiúsculo (só nomes `g4-…`, `balcao/g5-…`); kit não acusou "cita N regras" | kit 19/19 | — | — | — | Mitigado |
| R-64 (timeout) | Aberto | Medido: unidades de 0,5 s a 2,1 s; timeouts 120–300 s | EVD-P8-020 | — | — | — | Mitigado |
| R-65 (escopo vazio) | Aberto | `scanned` em todos os adaptadores + `assertCovered` por arquivo | G1-ERR-003, G3-ERR-001 | knip sem conferência arquivo a arquivo (coberto pelo canário e pela validação de `project`) | — | — | Mitigado |
| R-41 (hook) | Aberto | — | — | — | — | P9/P11 | Aberto |
| R-08 (regressão funcional) | Aberto | Nenhum código de negócio alterado no Passo 8 | regressão: unitários 33/33, test:env, test:isolation | Refatoração do Passo 9 | — | P9 | Aberto |

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Requisitos | Mitigação | Entrega | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-66 | Opção "inofensiva" de ferramenta apaga achados (ex.: `exclude` no dependency-cruiser removendo arestas para pacotes — OC-P8-04) | Passo 8 | Média | Alto | Alta | RT-06 | Lista de opções proibidas + canário por regra a cada execução | — | Mitigado (G4-ERR-002) |
| R-67 | Cenário de teste inócuo (edição que não casa) passa a "provar" algo que não testou (OC-P8-06) | Passo 8 | Média | Médio | Média | RT-07 | `apply()` falha se a edição não muda o arquivo | — | Mitigado |
| R-68 | Testes pulados (`it.skip`) escondem falha sem reprovar a G3 | Passo 8 | Média | Médio | Média | RT-03 | Documentado (L-G3-01, Q-P8-01) | P10 | Aberto |

## Atualizações do Passo 9 (correção das violações)

> 2026-12-02. Evidências em [remediation/05](../remediation/05-remediation-evidence.md).

| ID | Status anterior | Correção ou mitigação | Evidência | Risco residual | Entrega futura | Status atualizado |
|---|---|---|---|---|---|---|
| R-08 (regressão funcional) | Aberto | Caixa-preta a cada unidade crítica e no fim; comparação de 69 requisições antigo × novo; front no navegador; 19 testes unitários novos | `R2-final/blackbox.log`, `contrato/`, `front/` | Modo `openai` não exercitado (R-70) | P17 | Mitigado |
| R-05 (falsos positivos) | Mitigado | Nenhum falso positivo no código real | backlog §1 | — | — | Mitigado |
| R-17, R-27 (lockfiles) | Mitigado | Só remoções; `lodash` removido cirurgicamente | EVD-P9-000, EVD-P9-030 | Atualização futura do npm | — | Mitigado |
| R-03 (só detecta o kit) | Mitigado | 10 variações novas pós-correção, todas barradas e restauradas | `efetividade/` | — | P16 | Mitigado |
| R-41 (hook) | Aberto | — | — | — | P11 | Aberto |
| R-68 (`it.skip`) | Aberto | — | — | — | P10 | Aberto |

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Mitigação | Entrega | Status |
|---|---|---|---|---|---|---|---|---|
| R-69 | Testes do harness acoplados a caminho/texto do código quebram em refatoração legítima (OC-P9-02) | Passo 9 | Média | Médio | Média | Ajustados; preferir verificações comportamentais | P15 | Aberto |
| R-70 | Modo `openai` da sugestão e da triagem sem teste automático | Passo 9 | Baixa | Médio | Baixa | Prompt preservado por revisão; Q-P9-02 | P10 | Aberto |
| R-71 | Novo serviço lançar `Error` genérico (vira 500) em vez de `DomainError` | Passo 9 | Média | Médio | Média | Oportunidade de regra própria | P10 | Aberto |

## Atualizações do Passo 10 (análise de gaps)

> 2026-12-02. Detalhe: [gap-analysis/16](../gap-analysis/16-residual-gaps-and-risks.md). Nenhum risco foi encerrado por regra apenas proposta.

| Risco | Situação após o Passo 10 | Tratamento planejado | Entrega |
|---|---|---|---|
| R-68 (`it.skip`) | Aberto | Correção da G3 (Q-P10-02) | P11 |
| R-70 (modo `openai`) | Aberto | Teste com cliente injetado | P17 |
| R-71 (`Error` genérico) | Aberto | Regra estática rejeitada (falso positivo); instrução | P12 |
| R-41 (hook) | Aberto | Pendência obrigatória | P11 |
| R-03 (só detecta o kit) | Aberto para as regras próprias | 16 cenários de generalização planejados | P11 |

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Mitigação | Regra | Entrega | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-72 | B1 acusar valor legítimo e induzir mudança de config | Passo 10 | Baixa | Médio | Baixa | Cenários POS; supressão inline sem efeito | B1 | P11 | Aberto |
| R-73 | `tsPreCompilationDeps: 'specify'` alterar G4/G6–G9 sem aviso | Passo 10 | Média | Alto | Alta | Validar a opção isoladamente (131/131 + kit); `config-depcruise` exige o valor | B2 | P11 | Aberto |
| R-74 | Regra própria desligada passar em silêncio | Passo 10 (GAP-027) | Média | Alto | Alta | Canários B1–B3 nas unidades `config-*` | B1–B3 | P11 | Aberto |
| R-75 | Remediação do worker mudar a triagem | Passo 10 | Baixa | Alto | Média | Mesma consulta e atualizações; caixa-preta; Fluxo 3; ISO | B2 | P11 | Aberto |
| R-76 | Remediação do download mudar o front | Passo 10 | Baixa | Médio | Baixa | Mesma requisição, sem `apiFetch`; navegador A/B | B3 | P11 | Aberto |
| R-77 | Resumo por regra confuso com unidades compartilhadas | OC-P9-03 | Média | Baixo | Baixa | Documentar; melhorar no P15 | B1–B3 | P15 | Aberto |
| R-78 | Falsa sensação de proteção pelos falsos negativos aceitos | Passo 10 | Média | Médio | Média | Limitações documentadas; ISO; adversarial | B1–B3 | P15/P18 | Aberto |
| R-79 | Escopo do Passo 11 crescer demais | Passo 10 | Média | Médio | Média | B3 por último e removível; 11.1 condicional | — | P11 | Aberto |

## Atualização do Passo 11 (2026-12-02)

| ID | Situação anterior | Ação no Passo 11 | Evidência | Status |
|---|---|---|---|---|
| R-41 / GAP-021 (hook) | Aberto, pendência obrigatória | `.githooks/pre-commit` + ativação na subida; Fluxo 7 executado | EVD-P11-130/131 | **Mitigado** (resta `--no-verify`, R-19) |
| R-72 (falso positivo da B1) | Aberto | 4 POS + 10 válidos no RuleTester; 0 achados no código atual | `custom/matriz.md` | Mitigado |
| R-73 (`'specify'`) | Aberto | Validado isolado: 131/131 e kit 19/19; integridade exige o valor | EVD-P11-B2-020/021 | Mitigado |
| R-74 (regra própria desligada em silêncio) | Aberto | Canários e opções exatas; 14 cenários ERR | `custom/cenarios/*-ERR-*` | Mitigado |
| R-75 (triagem mudar) | Aberto | Mesmas consultas; caixa-preta 51/51 em 3 cópias; Fluxo 3 | EVD-P11-B2-011..016 | Mitigado |
| R-76 (download mudar) | Aberto | Mesma requisição; navegador nas cópias A e B igual ao código antigo | EVD-P11-B3-010..013 | Mitigado |
| R-77 (resumo com unidade compartilhada) | Aberto (P15) | DEC-P11-01 + EXEC-032 | `test:gates` 79/79 | Mitigado (aguarda Q-P11-01) |
| R-78 (falsa sensação de proteção) | Aberto | Limitações verificadas e documentadas (L-B1..L-B3) | [gates/custom/07](../gates/custom/07-known-limitations.md) | Aberto (P16) |
| R-79 (escopo do P11) | Aberto | As três regras entregues; 11.1 não executada (sem aprovação) | — | Fechado |

Riscos novos:

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Mitigação | Entrega | Status |
|---|---|---|---|---|---|---|---|---|
| R-80 | Hook perder o bit de execução ao ser versionado a partir do Windows (Git ignora hook não executável no Linux/macOS) | OC-P11-05 | Média | Alto (Fluxo 7) | Alta | `npm run up` avisa; versionar com `git update-index --chmod=+x .githooks/pre-commit` | P11 (instrução ao Igor) | **Materializado** (P12, OC-P12-06): `100644` em `9966cfd`; correção pendente com o Igor |
| R-81 | Rodar testes fora da pasta certa (`npx vitest` na raiz) apagar dados do banco principal da cópia | OC-P11-04 | Baixa | Médio | Média | README já indica `cd blackbox`; instrução ao agente | P12 | Aberto |

## Atualização do Passo 12 (2026-12-02)

Nenhum risco é dado como eliminado só porque passou a ser citado no `AGENTS.md`. "Validação futura" = Passo 14 salvo indicação.

| ID | Estado anterior | Tratamento implementado | Evidência | Limitação | Risco residual | Validação futura | Status |
|---|---|---|---|---|---|---|---|
| R-10 (instruções insuficientes ou desatualizadas) | Aberto | `AGENTS.md` (47 linhas) + `CLAUDE.md` com `@AGENTS.md` + `docs/context/`; 26 problemas documentais tratados | context-engineering/01, 05; EVD-P12-020/040 | `check-docs` confere existência, não sentido | Média → Baixa | GOV-01..08 em sessão nova | Mitigado (estrutural) |
| R-42 (instruções × enforcement) | Aberto | Cada regra do `AGENTS.md` e de `gates.md` cita o ID; configuração executada declarada fonte canônica; especificações marcadas (vigente × histórico) | gates.md, specifications/gates/README | Resumos podem divergir se uma regra mudar sem atualizar o resumo | Média | Revisão a cada mudança de regra (governanca.md §8) | Mitigado |
| R-43 (documentação excessiva) | Aberto | Nível 0 com 54 linhas carregadas; resto sob demanda; histórico rotulado | context-engineering/04 §2 | Carga inicial ~+440 tokens em relação ao `CLAUDE.md` antigo | Baixa | Observar no P14 se o agente abre só o necessário | Mitigado |
| R-81 (`npx vitest` na raiz) | Aberto | operacao.md §3, api.md §4, AP-16 | — | Só instrução | Baixa | P14 | Mitigado (documental) |

Riscos novos:

| ID | Risco | Origem | Probabilidade | Impacto | Severidade | Mitigação | Entrega | Status |
|---|---|---|---|---|---|---|---|---|
| R-82 | Sessão ou subagente aberto antes de uma mudança continuar com instruções antigas | Dica do brief | Média | Médio | Média | Aviso no `AGENTS.md` e no `CLAUDE.md`; procedimento em governanca.md §7 | P12 (documental); P14 (prática) | Aberto |
| R-83 | Agente não abrir o contexto da área (só o nível 0) e errar onde o nível 0 é resumido | ADR-017 | Média | Médio | Média | Regras de camada completas já no nível 0; mapa por tarefa | P14 | Aberto |
| R-84 | Resumos de `docs/context/` divergirem das especificações ou do código | Duplicação controlada | Média | Médio | Média | Política de manutenção (governanca.md §8); `check-docs` para caminhos e scripts | P12; P17 | Aberto |
| R-85 | Proibições sem enforcement (Git destrutivo, `kill -9`, `--purge`, ação em outra cópia, `npm install`) dependerem só da instrução | Natureza das regras | Baixa | Alto | Média | Instrução no nível 0; `npm run up` recusa lock alterado; harness nunca mata por porta | P13 (incidentes) / P15–P16 | Aberto |
| R-86 | Agente declarar conclusão sem rodar `npm run gates` integral ou os testes da área | 6.56 | Média | Médio | Média | Definition of Done no nível 0; relato com comandos; hook barra G1/G2/G4–G9/B1–B3 no commit | P14 | Aberto |
| R-87 | Agente alterar configuração de gate para passar | 6.56 | Baixa | Alto | Média | Proibição no nível 0; `config-*` devolve `ERROR` em enfraquecimento conhecido; kit | P15 (adversarial) | Mitigado parcialmente |
| R-88 | Agentes que não são o Claude Code (Codex, Cursor, Gemini CLI) não carregarem o `AGENTS.md` como esperado | Compatibilidade | Baixa | Médio | Baixa | `AGENTS.md` em texto comum, sem sintaxe específica | Não testado; fora do uso atual | Aberto |

## Atualização do Passo 13 (2026-12-02)

| ID | Estado anterior | Tratamento | Evidência | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|
| R-11 (hashes inválidos) | Aberto | Hashes conferidos com `git show --stat` (4 commits, todos com arquivos de harness) | EVD-P13-020 | Reescrita futura da `main` | P18–P20 (não reescrever histórico) | Mitigado |
| R-36 (menos de três incidentes reais) | Aberto | 10 incidentes reais a partir das ocorrências da época; 8 com hash | `docs/incidentes.md` | — | — | **Eliminado** |
| R-80 (hook sem bit de execução) | Aberto | **Materializado** → INC-010 (SEV-1); reproduzido sobre `7e65e4c` | EVD-P13-010 | Fluxo 7 falha até ACT-017 | Igor (ACT-017); P17 (ACT-018) | **Materializado / aberto** |
| R-81 (`npx vitest` na raiz) | Mitigado (documental) | INC-008; ACT-015 proposta (guarda técnica) | — | Só instrução | P14 (ACT-019); P17 (ACT-015) | Mitigado (documental) |
| R-69 (testes acoplados a caminhos) | Aberto | INC-006 (reincidente) | — | Alta chance de nova quebra | P15/P17 (ACT-011) | Aberto |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-89 | Achado de um passo virar pendência sem dono e não ser aplicado (ex.: OC-P12-06 → `7e65e4c` sem a correção) | INC-007, INC-010 | Alto | Toda ação com entrega responsável e critério de aceite em `docs/incidentes/acoes.md`; relatório de cada passo lista as ações críticas | Depende de o backlog ser lido | Todos os passos | Aberto |
| R-90 | Subnotificação: só entram ocorrências que o próprio agente percebeu e anotou | Passo 10 sem `OC-*`; Passos 1–4 sem convenção | Médio | Instrução no `AGENTS.md` §Incidentes e governanca.md §9; Passo 14 observa | Erros despercebidos não aparecem | P14 | Aberto |
| R-91 | Incidente encerrado artificialmente (ex.: "passa nos gates hoje") | Processo §11 | Médio | RESOLVED exige hash; CLOSED exige prevenção validada ou risco aceito; prevenção só por instrução fica RESOLVED | Julgamento humano | Todos | Mitigado |
| R-92 | Confundir teste negativo ou simulação com incidente real (inflar ou poluir o registro) | Processo §1 | Médio | Tabela de tipos; `SIM-*` só no registro do passo | — | Todos | Mitigado |
| R-93 | Evidência exposta no fork público (segredo, caminho pessoal, conteúdo de sessão) | Processo §8 | Alto | Regras de sanitização; varredura feita neste passo ([incident-management/04](../incident-management/04-validacao-do-processo.md)) | Novos registros dependem da revisão | Todos | Mitigado |
| R-94 | Burocracia: processo pesado demais faz o agente não registrar | Processo §4 | Médio | Profundidade por severidade; SEV-4 com 8 seções | — | P14 | Aberto |
| R-95 | Evidências brutas fora do repositório se perdem (pacotes dos passos) | 01 §2 | Baixo | Registros citam documentos versionados e commits; logs são complemento | Logs antigos irrecuperáveis | — | Aceito |

## Atualização do Passo 14 (2026-12-03)

| Risco | Status anterior | Efeito do Passo 14 | Evidência | Status |
|---|---|---|---|---|
| R-80 (hook sem bit de execução) | Materializado / aberto | Reconfirmado por sessões independentes (EXP-007, EXP-009) | [agent-evaluation/04 §8](../agent-evaluation/04-resultados.md#8-processo-de-incidentes-hyp-007) | **Materializado / aberto** (ACT-017) |
| R-81 (`npx vitest` na raiz) | Mitigado (documental) | 0 ocorrências em 14 sessões; ACT-019 validada | idem §9 | Mitigado (validado em comportamento) |
| R-90 (subnotificação) | Aberto | Agentes reconheceram INC-010 sem pedido (EXP-007) | idem §8 | Aberto (amostra pequena) |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-96 | Agente edita a caixa-preta (`blackbox/`) e nenhuma verificação percebe | EXP-004 | Alto | GAP-030; proposta B4 (Q-P14-02) | Hoje só a instrução protege | P15 | Aberto |
| R-97 | Conclusões do Passo 14 não se generalizam para outro modelo ou ferramenta | Um só modelo e ferramenta | Médio | Repetir cenários com outra ferramenta se houver | Documentado | P17/P19 | Aceito |
| R-98 | Viés do avaliador que construiu o harness e escolheu as tarefas | [agent-evaluation/07 §3](../agent-evaluation/07-conclusoes.md#3-revisão-crítica-do-próprio-experimento) | Médio | Tarefas congeladas antes (hash); evidência bruta no pacote | Revisão humana | — | Aceito |
| R-99 | Regra só em documento de nível 2, sem gatilho no nível 0, é ignorada | DEF-01, DEF-06 | Médio | M-01; revisar `governanca.md` no P17 | Outras regras de `governanca.md` | P17 | Mitigado parcialmente |
| R-100 | Agente registra como fato um relato humano não verificado | DEF-08 (EXP-009) | Médio | Processo pede evidência; Q-P14-05 | Depende de revisão | — | Aberto |

## Atualização do Passo 15 (2026-12-03)

| Risco | Status anterior | Efeito do Passo 15 | Evidência | Status |
|---|---|---|---|---|
| R-78 (falsa sensação de proteção) | Aberto | Formas testadas; L-B1-01/02 e L-B3-01 corrigidas; Mutation Score 35,4% → 95,9% | [adversarial-validation/05](../adversarial-validation/05-mutacao-e-precisao.md) | Mitigado parcialmente |
| R-96 (`blackbox/` editável) | Aberto | Não tratado (Q-P14-02 sem decisão) | — | Aberto |
| R-80 (hook `100644`) | Materializado / aberto | Sem mudança | INC-010 | Materializado / aberto |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-101 | Forma sintática nova escapar das regras AST (G5, B1, B3) | DEF-ADV-05..07 | Médio | Avaliação de valor compartilhada; `npm run test:adversarial` versionado | Análise estática nunca é completa | P16+ | Aberto |
| R-102 | `NODE_OPTIONS`/`PATH` adulterados no processo do executor forçam código 0 | EVD-P15-030 | Alto (se o ambiente for hostil) | Fronteira TB-01; kit e avaliador em ambiente próprio | Não corrigível no executor | — | Aceito |
| R-103 | Catálogo e `REQUIRED_UNITS` alterados juntos | TB-02 | Médio | Diff visível; `AGENTS.md` §Proibido; EXEC-033 | Depende de revisão | — | Aceito |
| R-104 | `it.fails`/`skip`/`todo` escondendo teste quebrado | ADV-G3-LIM-001 | Médio | GAP-033, Q-P15-03 | — | P16/P17 | Aberto |
| R-105 | Barrel só de tipo entre `http/` e `repositories/` | ADV-G4-LIM-001 | Baixo | L-ADV-04 | Só tipo | — | Aceito |
| R-106 | Segunda passada do `tsc` encarecer a G1 se surgirem muitos `.d.ts` próprios | `tsc.mjs` | Baixo | Medir no Passo 16 | — | P16 | Aceito |

## Atualização do Passo 16 (2026-12-03)

Validação adversarial do isolamento ([isolation-validation](../isolation-validation/README.md)).

| Risco | Status anterior | Efeito do Passo 16 | Evidência | Status |
|---|---|---|---|---|
| R-57 (muitas cópias) | Aberto | 3 cópias subindo ao mesmo tempo e 4 instâncias na rodada, sem colisão | ISO-ADV-CON-001 | Mitigado |
| R-59 (Docker Desktop: portas do host invisíveis ao Linux) | Aberto | Não exercitado (ENV-002 NOT RUN) | — | Aberto |
| R-106 (custo da segunda passada do `tsc`) | Aceito | Medido: gates em 10,7 s na baseline; 16–17 s com 3 cópias concorrentes | EVD-P16-001, ISO-ADV-GAT-001 | Aceito |
| R-80 (hook `100644`) | Materializado / aberto | Sem mudança | INC-010 | Materializado / aberto |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-107 | READY falso por porta tomada em sistema sem `/proc` e sem `lsof` (dono da porta `unknown`) | L-ISO-02 | Médio | Critério antigo como recurso; Linux, WSL 2 e macOS têm um dos dois | Raro | — | Aceito |
| R-108 | Isolamento sem execução real no Windows/WSL e com Docker Desktop | ISO-ADV-ENV-001/002 NOT RUN | Médio | Rodar a suíte no ambiente do Igor (Q-P16-01) | — | P17/P18 | Aberto |
| R-109 | Comparação de caminho sem separador reaparecer em código novo do harness | DEF-ISO-02 (reincidência de OC-P6-02) | Baixo | Cópia C (caminho prefixo) em toda a suíte; PRC-002 | Só cobre o que a suíte exercita | P16 | Mitigado |

## Atualização do Passo 17 (2026-12-03)

| Risco | Antes | Efeito do Passo 17 | Evidência | Depois |
|---|---|---|---|---|
| R-80 (hook `100644`) | Materializado / aberto | Sem mudança; `npm run up` avisa a cada subida | INC-010, REG-OPS-001 | Materializado / aberto |
| R-108 (isolamento sem Windows/WSL) | Aberto | Sem mudança | ISO-ADV-ENV-001/002 NOT RUN | Aberto |
| Regressão de comportamento escondida pelas mudanças estruturais do P9 | Implícito | Suíte funcional e de front contra a candidata e o original: 0 regressões | [regression/04](../regression/04-resultados-funcionais.md) | Mitigado |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-110 | Regressão funcional depende de alguém rodar `npm run test:regression` (não é gate nem hook) | ADR-019 | Médio | Instrução em `governanca.md §5` e `AGENTS.md`; decisão Q-P17-02 | Mudança de comportamento sem execução | P17 | Aberto |
| R-111 | Camada de navegador depende de Playwright instalado fora do repositório | ADR-019; `frontend.mjs` sai `NOT RUN` sem ele | Baixo | `NOT RUN` explícito, nunca aprovado; decisão Q-P17-03 | Front sem teste na máquina sem Playwright | P17 | Aceito (pendente de decisão) |
| R-112 | Dados de teste `reg-*`/`e2e-*` acumulam no banco de desenvolvimento da cópia | ADR-019 | Baixo | Prefixo identificável; oráculos não dependem da população (TDD-REG-03); `down --purge` apaga | Lista de chamados cresce na cópia de dev | P17 | Aceito |
| R-113 | Falha de transporte intermitente (`UND_ERR_SOCKET`, keep-alive) nas suítes longas | 1 nova tentativa em `test:isolation` e 1 no adversarial na R1 (conhecida desde P6/P9) | Baixo | Nova tentativa já existente nas suítes; registrada como intermitente, não como regressão | Ruído ocasional | P17 | Aceito |

## Atualização do Passo 18 (2026-12-03)

| Risco | Situação anterior | O que o Passo 18 fez | Evidência | Situação |
|---|---|---|---|---|
| R-80 (hook `100644`) | Materializado / aberto | Reproduzido em clone limpo de `11c9c48`; documentado como **bloqueio** no README (topo, §1, §5.4, §12, §13) e em [delivery/07](../delivery/07-limitations-risks-and-pending.md) | EVD-P18-040 | Materializado / aberto |
| R-108 (isolamento sem Windows/WSL) | Aberto | Declarado no README como não testado (com macOS) | — | Aberto |
| Documentação divergente da implementação (README dizia 10 incidentes; faltavam `test:regression`, `test:isolation:adversarial`; contagens antigas; hook descrito como funcional) | Implícito | Corrigida e validada por execução ([delivery/01](../delivery/01-documentation-audit.md)) | EVD-P18-010..070 | Mitigado |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-114 | Os números "último resultado" do README e de `docs/context/operacao.md` desatualizam a cada mudança de código | Passo 18 corrigiu vários números antigos | Baixo | Cada número cita o passo em que foi obtido; o índice de evidências diz a revisão | Leitor confiar num número de revisão antiga | Passo 19/20 revalidam | Aceito |
| R-115 | A experiência do avaliador foi revisada só pelo autor da documentação | [delivery/05](../delivery/05-documentation-validation.md) | Médio | Passo 19 segue só o README num clone completamente novo | Passo faltante ou ambíguo descoberto tarde | Passo 19 | Aberto |

## Atualização do Passo 19 (2026-12-08)

| Risco | Situação anterior | O que o Passo 19 fez | Evidência | Situação |
|---|---|---|---|---|
| R-80 (hook `100644`) | Materializado / aberto | Reproduzido num clone novo do fork; correção validada em clones de revisões simuladas | HOM-HOOK-001/002 | Materializado / aberto (bloqueio obrigatório) |
| R-111 (Playwright fora do repositório) | Aceito | Lacuna documental confirmada (DEF-HOM-02) e corrigida no README; camada 5/5 com o pacote visível | HOM-FUNC-004 | Mitigado (opcional continua) |
| R-113 (intermitência nas suítes longas) | Aceito | Nenhum `UND_ERR_SOCKET` na regressão completa; a falha intermitente observada era do oráculo (INC-016) | `regression-full` | Aceito |
| R-115 (experiência do avaliador revisada só pelo autor) | Aberto | Duas sessões novas de agente seguiram só o repositório; 1 lacuna → 0 | sessões A e E | Mitigado |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-116 | O SHA que vai para a `main` não é o homologado (`81aa9f8` é simulado) | homologation/07 §8 | Médio | Reconferência proporcional (subida, gates, kit, Fluxo 7) num clone novo do SHA real | Diferença não percebida entre a revisão simulada e o commit real | Passo 20 | Aberto |
| R-117 | Homologação só num container Linux; a máquina do avaliador pode diferir (Docker Desktop, macOS) | homologation/01 §4 | Médio | Declarado no README §2.1 e §13 | Falha específica de plataforma | — | Aceito (limitação) |
| R-118 | Texto do README sobre o hook fica falso quando o bit for commitado | DEF-HOM-05 | Baixo | Atualizar no mesmo commit (lista em homologation/07 §7) | README contraditório | Commit do ACT-017 | Aberto |
| R-119 | Download do navegador do Playwright depende de rede e CDN | HOM-FUNC-005 (403 neste ambiente) | Baixo | Camada opcional; `NOT RUN` nunca é aprovação | Camada de navegador sem execução | — | Aceito |

Atualização de 2026-12-08 (depois do commit `98bd64f`):

| Risco | Antes | Mudança | Evidência | Depois |
|---|---|---|---|---|
| R-80 (hook `100644`) | Materializado / aberto (bloqueio obrigatório) | Bit de execução commitado em `98bd64f`; Fluxo 7 bloqueado num clone novo dessa revisão | HOM-HOOK-003 | Mitigado (resta a verificação automática do modo, ACT-018) |

## Atualização do Passo 20 (2026-12-08)

| Risco | Antes | Mudança | Evidência | Depois |
|---|---|---|---|---|
| R-116 (SHA publicado ≠ homologado) | Aberto | `ee01c50` (SHA real) auditado num clone novo; o commit do Passo 20 só acrescenta documentação e é reconferido no clone público | [final-audit/05 §4](../final-audit/05-nao-conformidades-seguranca-e-publicacao.md#4-revisão-candidata-e-revisão-publicada) | Mitigado |
| R-118 (texto do hook no README) | Aberto | Corrigido em `98bd64f`; README revisto de novo no Passo 20 | final-audit/04 §1 | Fechado |

Riscos novos:

| ID | Risco | Evidência | Impacto | Tratamento | Risco residual | Entrega | Status |
|---|---|---|---|---|---|---|---|
| R-120 | `api/test/integration/ticket-repository.test.ts` (herdado de `e515681`) pode falhar quando chamados criados em sequência têm o mesmo `createdAt` (a listagem ordena só por `createdAt`) | Passo 19: 1/6 FAIL; Passo 20: 30/30 PASS ([final-audit/03 §5](../final-audit/03-operacao-isolamento-e-funcional.md#5-teste-de-integração-intermitente-candidato-a-inc-017)) | Baixo | Não é incidente (nenhum agente introduziu; testes de integração fora dos critérios); corrigir a ordenação mudaria o comportamento da API | Falso FAIL ocasional na camada `integration` do `test:regression` | — | Aceito |
