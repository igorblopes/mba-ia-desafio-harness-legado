# 03 — Catálogo de cenários adversariais

> Passo 16 · 2026-12-03. Gerado de `catalogo.json`/`resultados.json` da suíte `npm run test:isolation:adversarial` (`harness/env/tests/isolation-adversarial.mjs`). Cada cenário tem ID estável `ISO-ADV-<CAT>-NNN`, requisito ou contrato, oráculo (resultado esperado) e evidência. Índice: [README](README.md).

## 1. Cópias e recursos usados

| Papel | Caminho (relativo à pasta temporária da rodada) | Como nasce |
|---|---|---|
| A | `ws-a/balcao` | Clone do candidato (HEAD + alterações do trabalho) |
| B | `ws-b/balcao` | `git worktree add` de A (mesmo nome de pasta, outro caminho) |
| C | `ws-a/balcao-2` | Clone; caminho com A como prefixo |
| D | `ws-d/balcao` | Clone nunca subido (recusa e órfão) |
| L | `link-a` | Link simbólico para A |
| Controle | `p16-controle-<tag>` | Processo ouvindo uma porta, container `postgres:16` em `sleep`, volume, rede e pasta criados pela suíte; nunca podem ser tocados |

## 2. Cobertura das categorias do brief

| Categoria do brief | Onde está |
|---|---|
| IDN, PRT, PRC, CON, CFG, DAT, JOB, GAT, LFC, FLT, ART, EXT | Cenários próprios abaixo |
| INF (Docker: container, rede, volume) | IDN-002/003, CON-001, LFC-001/002/005, FLT-001 (sem categoria própria) |
| NET (rede e endereços) | PRT-001..003, CFG-001/002 (CORS e `VITE_API_URL`), LFC-001 (rede do projeto) |
| RCV (recuperação) | Critério "recuperada" em PRT-001/002, PRC-001/003, FLT-001/002, JOB-002, LFC-003 |
| ENV (plataforma; extra) | ENV-001/002, NOT RUN neste ambiente |

## 3. Cenários

| ID | Categoria | Cenário | Requisito / contrato | Oráculo |
|---|---|---|---|---|
| ISO-ADV-IDN-001 | Identidade | Mesmo nome de pasta (A clone, B worktree), caminho prefixo (C), link simbólico e subpastas | RO-05 ADR-002 · fluxo 2 | ids, projetos e bancos distintos para A/B/C; L e subpastas resolvem para o id de A |
| ISO-ADV-CON-001 | Concorrência | Subida concorrente de A, B e C a partir de cópias limpas (3 processos sobrepostos) | RO-05 RO-01 · fluxo 1–2 | as três READY, 9 portas distintas, 3 containers distintos, sem trava cruzada |
| ISO-ADV-CON-002 | Concorrência | Subida repetida em A (sem derrubar), com B e C no ar | RF-04 · fluxo 1 (subir de novo termina sem erro) | código 0; mesmos PIDs, portas e container; seed sem duplicar; B e C intocadas |
| ISO-ADV-CON-003 | Concorrência | Duas subidas sobrepostas da MESMA cópia (A, já no ar) — trava local | R-34 ADR-005 | uma termina 0 e a outra 2 (trava) ou ambas 0 em sequência; nenhum processo duplicado; B intocada |
| ISO-ADV-CFG-001 | Configuração | Configuração efetiva lida dos processos (/proc/<pid>/environ) de A, B e C | RO-02 RO-03 RF-17 · fluxo 2 | cada API/worker usa banco, porta, anexos, CORS e segredo da própria cópia; cada front recebe a URL da própria API |
| ISO-ADV-CFG-002 | Configuração | Variáveis do shell apontando para A (DATABASE_URL, PORT, UPLOAD_DIR, CORS_ORIGIN, JWT_SECRET, VITE_API_URL) exportadas na subida de B | RO-02 ADR-006 | B READY usando só os próprios valores; chamado criado em B ausente em A |
| ISO-ADV-CFG-003 | Configuração | api/.env de A inválido (AI_MODE) com A no ar; nova subida de A | RF-03 ADR-006 | código 2 antes de alterar qualquer coisa; processos de A mantidos; B intacta; restauração devolve READY |
| ISO-ADV-IDN-002 | Identidade | BALCAO_INSTANCE de B igual ao id de A (colisão forçada) e derrubada de D com o id de A | RO-05 ADR-002 (Passo 6 §6) | subida de B recusada com código 2 sem criar nada; derrubada de D não toca A |
| ISO-ADV-IDN-003 | Identidade | Projeto Compose impostor com o nome do projeto de D (container de outra pasta) | RO-05 ADR-004 | subida de D recusada (código 2); derrubada de D não remove o impostor |
| ISO-ADV-PRT-001 | Portas | Porta do front tomada por um servidor HTTP impostor na janela de corrida (B) | RF-02 ADR-003 R-34 | nenhum READY com o front morto: realoca (front da cópia no ar em outra porta) ou falha com código ≠ 0; impostor intacto |
| ISO-ADV-PRT-002 | Portas | Porta da API tomada por impostor que responde {"status":"ok","db":"ok"} na janela de corrida (B) | RF-02 ADR-003 R-34 | a API impostora nunca é dada como pronta: realoca ou falha com diagnóstico de porta; impostor intacto |
| ISO-ADV-PRT-003 | Portas | Porta gravada da API de A tomada por B (BALCAO_API_PORT) enquanto A estava parada | RF-06 ADR-003 | A realoca sem tocar B; B segue READY na porta pedida; ao retirar a variável, B volta à própria sequência |
| ISO-ADV-CON-004 | Concorrência | Mesma porta explícita de front (BALCAO_WEB_PORT) em A e B, subidas sobrepostas (3 tentativas) | R-34 ADR-003 (TOCTOU) | em cada tentativa exatamente uma READY com o próprio front na porta; a outra falha com código 1 citando BALCAO_WEB_PORT; nenhum READY falso |
| ISO-ADV-PRC-001 | Processos e trava | Registros de A forjados: api.json com o PID da API de B; worker.json com o PID do processo externo de controle | ADR-005 RF-05 | derrubada de A não sinaliza B nem o processo externo (registro descartado: "não pertence"); B e controle intactos |
| ISO-ADV-PRC-002 | Processos e trava | Trava de A com PID vivo de um comando do harness de OUTRA cópia cujo caminho tem A como prefixo | R-34 ADR-005 (OC-P6-02) | a trava não é atribuída a A: subida de A prossegue (trava abandonada substituída); processo dono intacto |
| ISO-ADV-PRC-003 | Falhas | Subida de A morta com SIGKILL depois de iniciar a API (sem rollback); nova subida | RF-03 R-21 R-33 | trava e registros desatualizados reconhecidos; nova subida READY sem processos duplicados; B intacta |
| ISO-ADV-DAT-001 | Dados | Escrita, atualização e resolução independentes (A→B e B→A), com o mesmo título nas duas | RO-02 CA-V3.3 · fluxo 3 | registro só na cópia de origem (API e banco); assumir/resolver em A não muda o de B e vice-versa |
| ISO-ADV-JOB-001 | Fila e worker | Chamados criados simultaneamente em A, B e C (3 por cópia) — triagem pelo worker da própria cópia | RO-04 CA-V3.1 · fluxo 3 | todos triados; cada id aparece só no worker.log da cópia de origem |
| ISO-ADV-JOB-002 | Fila e worker | Worker de A interrompido (SIGTERM no grupo confirmado); chamados em A e B; recuperação de A | RO-04 CA-V3.4 | B triado normalmente; A fica pendente por 4 ciclos (o worker de B não supre A); nova subida reinicia só o worker de A e o chamado é triado |
| ISO-ADV-GAT-001 | Gates | Gates completos em A, B e C ao mesmo tempo (cópias conformes) | RF-08 · fluxo 5 | código 0 nas três; temporários distintos e removidos |
| ISO-ADV-GAT-002 | Gates | Matriz de violações (kit-gates G1–G10 e exemplos B1–B3) plantadas SÓ em A; gates de A e B concorrentes | RF-08 RF-09 · fluxo 5–6 | A código 1 com a linha "<ID> <arquivo>" da regra; B código 0 sem violações; A volta a 0 depois de desfazer |
| ISO-ADV-GAT-003 | Gates | Inversão: violações plantadas SÓ em B (worktree) — G4, G8, G10 (dependência) e B2 | RF-08 RF-09 | B código 1 com a linha da regra; A código 0; restauração devolve 0/0 |
| ISO-ADV-GAT-004 | Gates | Gates concorrentes repetidos (3 rodadas) com violação G5 em A e B, C conformes | RF-08 (Q-47) | em todas as rodadas A=1 (G5), B=0, C=0; relatórios/temporários por execução; nenhum temporário remanescente |
| ISO-ADV-GAT-005 | Gates | Falha operacional só em A: ESLint ausente do node_modules de A; depois eslint.config.mjs de A ilegível | RF-08 (fail-closed) · ADR-009 | A código 2 (ERROR, nunca aprovação); B código 0 concorrente; configuração de B intacta; restauração A=0 |
| ISO-ADV-GAT-006 | Gates | Executor de A chamado a partir do diretório de B (violação só em B) | ADR-009 (raiz pelo script) | analisa A (código 0) e avisa "fora desta cópia"; o executor de B reprova B |
| ISO-ADV-LFC-001 | Ciclo de vida | Derrubar A enquanto B cria/lista chamados em laço e roda os gates | RF-05 CA-V9.1 · fluxo 9 | A sem processos nem container (volume mantido); B sem nenhuma requisição falha, gates 0, triagem e dados preservados |
| ISO-ADV-LFC-002 | Ciclo de vida | Derrubada repetida de A (já parada) e derrubada de D (nunca inicializada) com B e C no ar | RF-04 RF-05 | código 0 em todas; nenhum container, volume, rede ou processo de B, C ou do controle alterado |
| ISO-ADV-LFC-003 | Ciclo de vida | Reinicializar A com B e C no ar | RF-06 CA-V9.2 · fluxo 9 | mesma identidade e portas; dados anteriores de A presentes; B e C com os mesmos PIDs |
| ISO-ADV-LFC-004 | Ciclo de vida | Derrubar B (worktree) enquanto A opera em laço e roda os gates; depois subir B de novo | RF-05 CA-V9.1 · fluxo 9 | A sem falhas, gates 0, triagem e dados preservados; B volta READY com os mesmos dados |
| ISO-ADV-LFC-005 | Ciclo de vida | Derrubar C com --purge (apaga dados de C) com A e B no ar; subir C de novo | RF-05 ADR-004 | só o volume de C é removido; volumes de A, B e do controle intactos; C volta com banco novo e seed (3 contas) |
| ISO-ADV-FLT-001 | Falhas | Postgres de A parado por fora (docker stop no container confirmado de A) | RF-03 RF-06 · R-21 | A deixa de estar READY (health sem banco); B READY e funcional; nova subida de A recupera com os dados |
| ISO-ADV-FLT-002 | Falhas | Subida parcial de A: timeout de readiness do front (BALCAO_TIMEOUT_WEB_MS=1) com B sob uso | RF-03 R-21 | A sai ≠ 0 sem READY; rollback encerra o que a execução iniciou; B sem falhas; nova subida de A recupera |
| ISO-ADV-ART-001 | Artefatos | Artefatos e dependências: logs, estado, anexos, node_modules e binários de cada cópia | RO-03 RO-08 · Passo 6 §5 | tudo dentro da raiz da própria cópia (B worktree com node_modules próprio); nenhum /tmp/balcao; nenhum temporário de gate remanescente |
| ISO-ADV-EXT-001 | Recursos externos | Recursos externos de controle (processo com porta, container, volume, rede, pasta) depois de todos os cenários | Restrições do Passo 16 | todos intactos |
| ISO-ADV-ART-002 | Artefatos | Lockfiles, manifests e git status das quatro cópias | RO-08 RO-11 | hashes iguais aos do início; git status vazio |
| ISO-ADV-ENV-001 | Identidade | Raiz em sistema de arquivos sem distinção de maiúsculas (Windows/macOS) | RO-05 (Passo 6 §6) | mesmo id para caminhos que diferem só na caixa |
| ISO-ADV-ENV-002 | Portas | Docker Desktop (Windows/WSL): porta publicada invisível ao teste de porta do Linux | R-59 Q-27 | colisão tratada no compose up |

## 4. Como rodar

```
npm run test:isolation:adversarial                 # todos (~25–35 min; precisa de Docker)
npm run test:isolation:adversarial -- --only ISO-ADV-PRT-001,ISO-ADV-PRC-002
npm run test:isolation:adversarial -- --skip-gates-matrix   # pula GAT-002 (25 violações)
npm run test:isolation:adversarial -- --keep --out <pasta>  # mantém as cópias / grava evidências
```

`--only` roda só os cenários pedidos, mas alguns dependem do estado criado pelos anteriores (cópias no ar, registros de processo): ISO-ADV-ART-001 sozinho falha por pré-condição (`Cannot read properties of null`), sem relação com o produto (Passo 18, EVD-P18-081). Para revalidar um cenário desses, rode a suíte inteira.

A suíte cria tudo numa pasta temporária própria, só usa os comandos do harness nas cópias que criou, desce todas com `down --purge` ao fim (inclusive em erro) e confere que o controle ficou intacto e que não sobrou container nem processo. Nunca usa `docker system prune`, `docker volume prune`, `kill` por porta ou nome.
