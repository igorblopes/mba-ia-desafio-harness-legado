# 08 — Resumo da Infraestrutura (Passo 5)

> 2026-12-02 · base `978dda6` · validado no container Linux da sessão (não no Windows do Igor). Implementação: [01](01-infrastructure-implementation.md) · Configuração: [02](02-environment-configuration.md) · Ciclo de vida: [03](03-operational-lifecycle.md) · Validação: [04](04-operational-validation.md) · Reprodutibilidade: [05](05-reproducibility-evidence.md) · Problemas: [06](06-troubleshooting.md) · Isolamento: [07](07-isolation-readiness.md).

## 1. Resultado

`npm run up` leva um clone limpo (sem `node_modules`, `.env` nem banco) a API + worker + front + Postgres prontos em 24–39 s, sem nenhum outro passo; repetir leva ~8 s e não duplica nada; `npm run down` encerra tudo que a subida iniciou e preserva os dados; `npm run status` mostra o estado real. 29/29 cenários operacionais automatizados aprovados; regressão sem diferenças (unitários 33/33, integração 7/7, caixa-preta 51/51, `tsc` 0 erros em api e web, build OK, 10/10 verificações funcionais); lockfiles intactos; `git status` limpo em todo o ciclo.

**Status da entrega: PARCIALMENTE CONCLUÍDA** — todos os contratos obrigatórios desta etapa estão implementados e validados no Linux, mas a validação na máquina do Igor (Windows/WSL) está bloqueada por Q-27/Q-41, e as alterações ainda não foram commitadas (decisão do Igor).
**Estado da infraestrutura: OPERACIONAL COM LIMITAÇÕES DE REPRODUTIBILIDADE** — reproduzível em Linux com Docker/Node 22; Windows nativo não suportado/validado; anexos em `/tmp` compartilhado e portas fixas até o Passo 6.

## 2. Requisitos

| Requisito | Componente | Arquivo | Validação | Evidência | Status |
|---|---|---|---|---|---|
| RF-01 Comando único de subida | `up` | `harness/env/up.mjs` | OP-01, fluxo manual | EVD-P5-101 | VALIDADO (Linux) |
| RF-02 Subida informa a cópia | relatório | `up.mjs › printReport` | OP-01, inspeção | EVD-P5-104 | VALIDADO (anexos ainda compartilhados → RO-03 no P6) |
| RF-03 Subida reexecutável | reconciliação + seed | `up.mjs`, `seed.ts` | OP-04, OP-07 | EVD-P5-104, 112 | VALIDADO |
| RF-04 Comando de derrubada | `down` | `harness/env/down.mjs` | OP-11, OP-12 | EVD-P5-131/132 | VALIDADO (uma cópia) |
| RF-05 Derrubada isolada | escopo por projeto/PID | `down.mjs`, `processes.mjs` | OP-19, OP-23 (parcial) | — | PARCIALMENTE VALIDADO (duas cópias: P6) |
| RF-06 Re-subida após derrubada | — | — | OP-22 | EVD-P5-136 | VALIDADO |
| RF-07 Comando de gates | — | — | — | — | PLANEJADO (P7) |
| RF-15 Hook ativo após subida | — | — | — | — | PLANEJADO (P8.11/9) |
| RN-01..RN-05 Comportamento preservado | — | — | caixa-preta, funcional | EVD-P5-110, 122 | VALIDADO (sem regressão) |
| RA-08 Worker separado | `processes.mjs` | — | `ps` | EVD-P5-130 | VALIDADO |
| RT-08 Portabilidade | `preflight.mjs` | — | Linux | — | PARCIALMENTE VALIDADO (macOS/WSL não testados) |
| RO-01..RO-05 Isolamento | parametrização | `context.mjs`, compose | — | — | PLANEJADO (P6); preparação em [07](07-isolation-readiness.md) |
| RO-06 Seed idempotente | seed | `api/prisma/seed.ts` | OP-04, OP-27, 3 subidas | EVD-P5-111 | VALIDADO |
| RO-07 Clone limpo | `up` | — | OP-01, EVD-P5-100 | EVD-P5-101 | VALIDADO (Linux) |
| RO-08* Lockfiles preservados | `install.mjs` | — | OP-02, OP-10, OP-29 | EVD-P5-102/132 | VALIDADO |
| RO-09* Subida não bloqueante | `spawn(detached)` | `processes.mjs` | OP-01 (comando termina) | EVD-P5-101 | VALIDADO (aprovação do derivado pendente) |
| RO-10* Configuração automática | `envfile.mjs` | — | OP-01, OP-08 | — | VALIDADO |
| RO-11* `git status` limpo | `.gitignore` | — | OP-02, OP-29 | EVD-P5-132 | VALIDADO (subida/derrubada; gates no P7) |
| RO-12* Pré-requisitos do kit | `npm ci` api/web | — | kit roda após a subida | EVD-P5-050 | PARCIALMENTE VALIDADO (falta o comando de gates) |
| RNF-01 Reprodutibilidade | todos | — | §5 de [05](05-reproducibility-evidence.md) | EVD-P5-100..141 | PARCIALMENTE VALIDADO (só Linux) |
| RE-09 Testes de integração | banco de testes | `database.mjs` | integração 7/7 sem passo manual | EVD-P5-121 | VALIDADO |

Totais (21 linhas): VALIDADO 14 · PARCIALMENTE VALIDADO 4 · PLANEJADO 3 (RF-07, RF-15 e o grupo RO-01..RO-05) · NÃO ATENDIDO 0 · BLOQUEADO 0. Implementados = 18 (validados + parciais). O bloqueio de Q-27/Q-41 aparece como validação parcial de RT-08 e RNF-01.

## 3. Falhas da baseline

| ID | Situação após o Passo 5 |
|---|---|
| BASE-FAIL-001 (integração exige `balcao_test` manual) | **Resolvida**: a subida cria e migra o banco (EVD-P5-121) |
| BASE-FAIL-002 (seed não idempotente) | **Resolvida** (OP-04, EVD-P5-111) |
| BASE-FAIL-005 (CRLF quebra o kit) | Aberta: depende de Q-27 (ADR-008). Os scripts novos são `.mjs`, indiferentes a CRLF |
| BASE-FAIL-010 (Windows do Igor não testado) | Aberta (Q-41) |
| BASE-FAIL-011 (recursos fora do repositório) | Parcial: estado, logs e PIDs agora em `.balcao/`; anexos continuam em `/tmp` (P6) |
| BASE-FAIL-013 (encerramento informal) | **Resolvida**: `npm run down`, mensagens de encerramento na API e no worker (EVD-P5-133) |
| BASE-FAIL-003/004/006/007/008/009/012 | Inalteradas (outras etapas) |

## 4. Riscos

| Risco | Antes | Evidência / mitigação | Residual | Responsável | Status |
|---|---|---|---|---|---|
| R-02 Configuração local não versionada | Alto | `.env` gerado; `npm ci`; banco/seed automáticos (8 de 18 dependências eliminadas) | Uploads em `/tmp`; pré-requisitos de máquina | P6 | Mitigado parcialmente |
| R-14 Seed não idempotente | Alto | seed por e-mail/título; OP-04, OP-27 | Baixo | — | **Mitigado** |
| R-17 Lockfile reescrito | Médio | só `npm ci`; hash antes/depois; OP-02/29 | npm de outra major (ex.: 12) não testado | P19 | **Mitigado** (Linux) |
| R-18 Artefatos não ignorados | Médio | `.balcao/` ignorado; porcelain vazio | `web/dist` já ignorado | — | **Mitigado** |
| R-21 Processos órfãos/duplicados | Alto | grupos de processos, registro, reconciliação; OP-04/07/11 | processos iniciados fora do harness só são avisados | P16 | **Mitigado** (uma cópia) |
| R-22 Conflito com serviços da máquina | Alto | falha antecipada com mensagem, nunca mata o dono (OP-19) | portas fixas ainda colidem | P6 | Mitigado parcialmente |
| R-31 Node < 22.12 | Médio | verificação com código 2 (OP-14); `engines`, `.nvmrc` | — | — | **Mitigado** |
| R-35 `npm ci` com processos no ar | Médio | para os processos antes (OP-10) | — | — | **Mitigado** |
| R-37 PID reciclado | Médio | validação por grupo + linha de comando (OP-23) | — | P16 | **Mitigado** (validação adversarial no P16) |
| R-40 Subida sobrescreve `.env` do usuário | Médio | só chaves gerenciadas; demais preservadas (OP-08) | chave gerenciada editada à mão é corrigida (por desenho) | — | **Mitigado** |
| R-45 Inicialização parcial deixa recursos | Médio | rollback dos iniciados; `status` DEGRADED; `up` recupera (OP-20/21/24) | container do banco fica no ar (por desenho) | — | **Mitigado** |
| R-47 `postgres:16` sem digest | Médio | digest observado registrado em [05](05-reproducibility-evidence.md) | tag continua móvel | P19 | Aberto (decisão: não fixar digest sem necessidade, preservar a política do projeto) |
| R-48 Windows do Igor | Médio | aviso no verificador; documentação | alto até Q-27/Q-41 | Igor | Aberto |
| R-38 Dependência excessiva de scripts próprios | Médio | ~1.750 linhas `.mjs` (≈1.420 de harness + ≈330 do teste), sem dependências, em 8 módulos de responsabilidade única | manutenção própria | P18 | Aceito |
| R-54 *(novo)* Processo de dev iniciado à mão na mesma cópia bloqueia a subida | — | mensagem com PIDs; nunca encerra | Baixo | P12 (instruções) | Aberto |
| R-55 *(novo)* Credenciais públicas de dev impressas no relatório confundidas com segredos | — | rotuladas como públicas; segredos mascarados | Baixo | — | Aceito |

## 5. Decisões

| Decisão | ADR | Justificativa | Consequência | Status |
|---|---|---|---|---|
| Comandos npm na raiz, Node sem dependências | ADR-001 | runtime já exigido | `npm run up` funciona sem instalação prévia | Implementada |
| Gestão de processos por grupo + registro validado | ADR-005 | não afetar outros processos | sem reinício automático (status/up reconciliam) | Implementada e validada (uma cópia) |
| `npm ci` + carimbo + verificação do lock | ADR-007 | reprodutibilidade | reinstalação apaga `node_modules` → processos parados antes | Implementada e validada |
| Projeto Compose = nome da pasta, sempre `-p` | ADR-002 (ajuste temporário) | preservar o volume da baseline até o ID do P6 | duas pastas homônimas colidem até o P6 | **Nova decisão provisória** |
| Portas padrão parametrizáveis por `BALCAO_*` | ADR-003 (preparação) | P5 não implementa alocação | colisão entre cópias até o P6 | Provisória |
| Postgres só em `127.0.0.1` + healthcheck | architecture/05 §8 | segurança e readiness real | acesso ao banco de fora da máquina deixa de funcionar | Implementada |
| `balcao_test` criado pela subida | — | eliminar 3 comandos manuais (BASE-FAIL-001) | volume guarda dois bancos | **Nova** (sem determinação direta do brief) |
| Reiniciar API/worker quando `api/.env` muda | — | `.env` alterado não valia até reiniciar | re-subida após edição reinicia os dois | **Nova** |
| Recusar subir com processos da cópia sem registro | — | evita duplicação e `npm ci` sob processos | usuário encerra manualmente | **Nova** |
| Chaves de `api/.env` aplicadas explicitamente aos filhos | — | `DATABASE_URL` do shell poderia apontar para outro banco | o `.env` da cópia sempre vence | **Nova** |
| Critério de readiness do worker por log + 2 ciclos | architecture/05 §3 (ajustado de "vivo após 3 s") | evita tempo fixo arbitrário | depende das mensagens atuais do worker | Ajustada |
| `test:env` em cópia descartável | — | não simular falhas no ambiente principal | exige portas padrão livres | **Nova** |
| Fim de linha (`.gitattributes`) | ADR-008 | — | — | **Pendente** (Q-27) |

## 6. Ocorrências reais (para o Passo 13)

| # | Contexto | Causa | Detecção | Correção | Evidência | Prevenção |
|---|---|---|---|---|---|---|
| OC-P5-01 | Ponte com o computador do Igor caiu no início da execução | Ambiente (sessão remota) | Erro "device not connected" nas ferramentas | Trabalho feito num clone do fork (mesmo commit `978dda6`, working tree local limpo confirmado antes da queda); arquivos copiados depois | Relatório §12.11 | Já previsto: validar sempre numa cópia descartável |
| OC-P5-02 | Primeira verificação funcional reprovou o anexo (415) | Erro do agente no script de verificação: `Blob` sem tipo MIME | Resultado F-08 | Script corrigido (`text/plain`); sistema sem mudança | EVD-P5-010 | Verificações devem reproduzir o cliente real (o front envia o tipo) |
| OC-P5-03 | Detector de "processos sem registro" contaria os filhos do `tsx`/`esbuild` como órfãos | Erro de projeto do agente (o PID registrado é o do `tsx`; o Node da aplicação e o `esbuild` são filhos no mesmo grupo) | Revisão do código antes da 1ª execução | Exclusão por grupo de processos (`pgid`) | `processes.mjs › unmanagedProcesses` | Validar propriedade por grupo, não por PID isolado |
| OC-P5-04 | Configuração inválida (código 2) marcava `state.json=failed` e imprimia "Estado: FAILED" apesar de "nada foi alterado" | Erro do agente: rollback condicionado à existência de `.balcao/`, não ao início efetivo das alterações | Leitura do log do cenário OP-17 | Flag `began`; corrigido e revalidado (29/29) | EVD-P5-040 (antes) × EVD-P5-140 (depois) | Testes negativos devem conferir também que o estado não muda |
| OC-P5-05 | `CLAUDE.md` manda `kill -9` por porta, `npm install` e `docker compose down -v` | Instrução existente incorreta (VIO-040) | Leitura no início da etapa | Ignorada; README e [06](06-troubleshooting.md) dão o procedimento seguro | — | Passo 12 |

Testes negativos intencionais (OP-14..OP-28) não são ocorrências.

## 7. Limitações e pendências

- **Bloqueios externos**: Q-27 (WSL × Windows) e Q-41 (versões na máquina do Igor) impedem validar no ambiente dele; BASE-FAIL-005/010 abertas.
- **Decisões pendentes do Igor** (não decididas aqui): Q-01, aprovação dos derivados RO-08..RO-12 e RNF-03, Q-38..Q-40, Q-42 (o README passou a orientar `npm ci`, conforme a recomendação já registrada), Q-39 (nomes dos comandos, implementados como propostos).
- **Previstas no roadmap**: isolamento (P6), `npm run gates` (P7), hook (P8.11/9), `CLAUDE.md` (P12), homologação em clone novo (P19).
- **Checkpoint**: alterações **não commitadas**, como nos passos anteriores; sugestão de commits no relatório de encerramento do Passo 5.

## 8. Entrada para o Passo 6

Comandos e contratos efetivos ([03](03-operational-lifecycle.md)), ponto único de configuração (`context.mjs`), chaves gerenciadas (`envfile.mjs`), `instance.json`, nomes atuais dos recursos e pontos de extensão ([07](07-isolation-readiness.md)), cenários OP como regressão (`npm run test:env`).
