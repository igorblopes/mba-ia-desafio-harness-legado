# 01 — Requisitos, contratos e modelo de ameaças do isolamento

> Passo 16 · 2026-12-03 · revisão candidata inicial `c9387aa`. Índice: [README](README.md).

## 1. Requisitos oficiais de isolamento

Fonte de verdade: `ENUNCIADO.md` (seção "1. Ambiente", critérios de aceite e Fluxo do avaliador, passos 1–3, 4 e 9). Explícito = escrito no brief; complementar = teste proposto nesta etapa.

| Requisito oficial | Origem | Propriedade de isolamento | Cenários | Evidência necessária |
|---|---|---|---|---|
| Duas cópias (worktrees) ao mesmo tempo | ENUNCIADO §1, fluxo 2 · RO-05 | Coexistência e subida concorrente | ISO-003, ISO-004, ISO-022 · ISO-ADV-CON-001, IDN-001 | Status READY nas cópias ao mesmo tempo; subida sobreposta |
| Portas próprias por cópia | fluxo 2 · RO-01 | Portas distintas e donas corretas | ISO-005, ISO-018 · PRT-001..003, CON-004 | Portas distintas, dono do socket em escuta |
| Banco próprio por cópia | fluxo 2–3 · RO-02 | Dados sem vazamento | ISO-007, ISO-008 · DAT-001, LFC-005 | Registro presente só na origem (API e banco) |
| Pasta de anexos própria | fluxo 3 · RO-03 | Arquivos só na cópia de origem | ISO-013 · ART-001 | Arquivo na pasta de A e não na de B |
| Worker próprio; cada cópia faz a própria triagem | fluxo 3 · RO-04 RF-18 | Sem processamento cruzado | ISO-010 · JOB-001, JOB-002 | Chamado triado e citado só no worker da origem |
| Cada front conversa com a sua API; login nas duas | fluxo 1, 3 · RF-17 | Ligação front→API, sessões | ISO-011, ISO-012 · CFG-001, CFG-002 | URL embutida, CORS, token cruzado recusado |
| Subida informa endereços, banco e anexos | §1 · RF-02 | Saída = recursos reais | ISO-005 · CFG-001, PRT-001/002 | Saída comparada ao estado observado |
| Subir de novo sem derrubar termina sem erro | fluxo 1 · RF-03 RO-06 | Idempotência | ISO-004b · CON-002, CON-003 | Mesmos PIDs, portas, container e seed |
| Derrubar uma cópia não afeta a outra | fluxo 9 · RF-04 RF-05 | Ciclo de vida independente | ISO-015, ISO-016, ISO-021 · LFC-001, LFC-002, LFC-004 | Outra cópia atende operações reais durante e depois |
| Subir a cópia derrubada de novo | fluxo 9 · RF-06 | Reinicialização | ISO-017 · LFC-003, LFC-004 | READY, mesmas portas, dados |
| Caixa-preta passa contra as duas cópias | fluxo 4 · RN-01 | Funcionamento simultâneo | ISO-024 | 51/51 em A e em B |
| Gates passam na cópia; kit barra | fluxo 5–6 · RF-08 | Gates analisam só a própria cópia | — (P8/P11/P15) · GAT-001..006 | Violação em A reprova só A |

Complementares (não exigidos literalmente pelo brief): colisões forçadas de identidade, impostores de porta, registros e travas forjados, ambiente do shell conflitante, falhas injetadas (SIGKILL, banco parado, timeout), gates concorrentes e com ferramenta ausente, três cópias.

## 2. Contratos de isolamento recuperados (Passo 6)

Fonte: `docs/isolation/01..10` e ADR-002..006. Nenhuma garantia nova foi inventada; as linhas marcadas "P16" foram corrigidas nesta etapa.

| Propriedade | Garantia esperada | Mecanismo implementado | Exceção autorizada / limitação | Validação |
|---|---|---|---|---|
| Identidade | Cópias distintas têm ids distintos; mesma cópia, mesmo id | `slug(pasta)-sha256(realpath)[0..8]` (`lib/instance.mjs`); `BALCAO_INSTANCE` sobrescreve | Mover a pasta muda o id (fora do contrato) | IDN-001..003 |
| Projeto Compose | Projeto próprio; nunca toca projeto de outra raiz | `-p balcao-<id>`; dono = rótulo `com.docker.compose.project.working_dir` | Projeto de outra raiz com o mesmo nome → código 2 | IDN-002, IDN-003 |
| Portas | Sem disputa; colisão tratada no uso | Variável > gravada > sequência da cópia (20000–32767); `EADDRINUSE` → realoca (≤ 3); explícita ocupada → falha | Faixa compartilhada com outros programas | PRT-001..003, CON-004 |
| Readiness | READY só com o serviço da cópia respondendo | Sondagem HTTP + processo vivo; **P16:** dono do socket em escuta | Sem `/proc` nem `lsof`: volta ao critério antigo | PRT-001, PRT-002 |
| Processos | Só sinaliza processo comprovadamente da cópia | Registro + PID vivo + líder do grupo + linha de comando + binário em `<raiz>/` | Registro não é prova | PRC-001, PRC-003 |
| Trava | Uma operação por vez na mesma cópia; nenhuma trava global | `.balcao/lock` (O_EXCL); dono morto ou de outro programa = abandonada; **P16:** dono comparado com `<raiz>/` | — | CON-003, PRC-002 |
| Configuração | Chaves gerenciadas sempre da cópia | `api/.env` gerado; `apiEnv()` aplica o `.env` por cima do shell; `VITE_API_URL` da cópia | Valores próprios do usuário em `UPLOAD_DIR`/`JWT_SECRET` preservados (aviso) | CFG-001..003 |
| Persistência | Um Postgres e um volume por cópia | Container e volume do projeto; banco `balcao_<slug>_<hash>` e `_test` | — | DAT-001, LFC-005 |
| Workers | Worker só lê o banco da cópia | `DATABASE_URL` da cópia; sem broker (fila = tabela `Ticket`) | — | JOB-001, JOB-002 |
| Encerramento | `down` só atua no que é da cópia | Processos validados; projetos com `working_dir` = raiz; `--purge` só volume com o rótulo da instância | Volume mantido por padrão | LFC-001..005 |
| Gates | Cada execução analisa a própria cópia | Raiz pelo caminho do script; ferramentas do `node_modules` da cópia; temporário `mkdtemp` por execução | — | GAT-001..006 |

## 3. Modelo de ameaças

Probabilidade e impacto em Baixa/Média/Alta, para o uso pretendido: vários agentes de desenvolvimento, de boa-fé, no mesmo host e com o mesmo usuário Unix.

| # | Superfície | Condição adversa | Prob. | Impacto | Requisito | Recurso | Proteção existente | Teste | Prioridade |
|---|---|---|---|---|---|---|---|---|---|
| T-ISO-01 | Identidade | Mesmo nome de pasta, worktree, link simbólico, caminho prefixo | Alta | Alto | RO-05 | id, projeto, banco | Hash do realpath | IDN-001 | Alta |
| T-ISO-02 | Identidade | `BALCAO_INSTANCE` igual ao de outra cópia | Baixa | Alto | RO-05 | projeto Compose | Rótulo `working_dir` | IDN-002 | Média |
| T-ISO-03 | Containers | Projeto com o nome do nosso, criado por outra pasta | Baixa | Alto | RO-02 | container, volume | Rótulo `working_dir` | IDN-003 | Média |
| T-ISO-04 | Portas | Porta tomada entre verificar e usar (TOCTOU), inclusive por servidor que responde | Média | Alto | RO-01 RF-02 | porta, readiness | `EADDRINUSE` → realoca | PRT-001, PRT-002 | Alta |
| T-ISO-05 | Portas | Mesma porta explícita em duas cópias ao mesmo tempo | Baixa | Médio | RO-01 | porta | Explícita ocupada → erro | CON-004 | Média |
| T-ISO-06 | Portas | Porta gravada de A usada por B enquanto A parada | Média | Médio | RF-06 | porta | Gravada ocupada → realoca | PRT-003 | Média |
| T-ISO-07 | Processos | Registro de PID forjado ou PID reutilizado | Baixa | Alto | RF-05 | processo | Validação de propriedade | PRC-001 | Alta |
| T-ISO-08 | Estado | Trava de processo vivo de outra cópia (prefixo de caminho) | Baixa | Médio | R-34 | `.balcao/lock` | PID + linha de comando | PRC-002 | Média |
| T-ISO-09 | Ciclo de vida | Subida morta sem rollback (SIGKILL) | Média | Médio | RF-03 | trava, registros | Trava abandonada; reconciliação | PRC-003 | Alta |
| T-ISO-10 | Configuração | Shell com `DATABASE_URL`/`PORT`/`VITE_API_URL` de outra cópia | Média | Alto | RO-02 RF-17 | `.env`, processos | `.env` da cópia sobre o shell | CFG-002 | Alta |
| T-ISO-11 | Configuração | `.env` inválido / `.env` copiado de outra cópia | Média | Médio | RF-03 | `api/.env` | Validação antes de escrever; chaves gerenciadas | CFG-003, ISO-019 | Média |
| T-ISO-12 | Persistência | Escrita/atualização em uma cópia visível na outra | Baixa | Alto | RO-02 | banco | Postgres por cópia | DAT-001 | Alta |
| T-ISO-13 | Mensageria | Worker de A triando chamados de B (ou suprindo B parado) | Baixa | Alto | RO-04 | worker, `Ticket` | `DATABASE_URL` por cópia | JOB-001, JOB-002 | Alta |
| T-ISO-14 | Gates | Violação em A afetando B; execução concorrente; ferramenta ausente; executor chamado de outra pasta | Média | Alto | RF-08 | executor, temporários | Raiz pelo script; `mkdtemp` | GAT-001..006 | Alta |
| T-ISO-15 | Ciclo de vida | `down` de uma cópia parada, repetido ou nunca iniciada | Média | Alto | RF-05 | Docker, processos | Escopo por projeto e registro | LFC-002 | Alta |
| T-ISO-16 | Falhas | Banco de A parado por fora; timeout de readiness | Média | Médio | RF-03 RF-06 | container, processos | Status observado; rollback | FLT-001, FLT-002 | Média |
| T-ISO-17 | Externos | Limpeza atingindo recurso não relacionado | Baixa | Alto | Restrições | processos, Docker | Nada global (sem prune/killall) | EXT-001, LFC-002 | Alta |
| T-ISO-18 | Artefatos | Logs, anexos, `node_modules` ou temporários compartilhados | Baixa | Médio | RO-03 | arquivos | Tudo em `<raiz>/`; `mkdtemp` | ART-001, ART-002 | Média |

## 4. Fronteiras de confiança

| ID | Fronteira | O que é garantido | O que NÃO é garantido |
|---|---|---|---|
| TB-ISO-01 | Mesmo usuário Unix e mesmo daemon Docker | Isolamento **operacional** entre cópias que usam os comandos do harness | Isolamento de **segurança**: um agente pode `docker rm` ou `kill` qualquer recurso do usuário; o harness só garante que os comandos dele não fazem isso |
| TB-ISO-02 | Rede local | Postgres publicado só em `127.0.0.1`; API e front escutam no host | Isolamento de rede entre cópias (qualquer processo local alcança qualquer porta); não é requisito |
| TB-ISO-03 | Credenciais de desenvolvimento | Segredo JWT por cópia (token de A recusado em B) | Usuário/senha `balcao/balcao` do Postgres são públicos e iguais em todas (decisão do Passo 5) |
| TB-ISO-04 | Navegador | `localStorage` por origem (porta); a API não usa cookies | Cookies de outro sistema em `localhost` não são separados por porta (o Balcão não usa) |
| TB-ISO-05 | Plataforma | Linux validado (container) | Windows/WSL e Docker Desktop não executados (Q-27, Q-41, R-59) |
