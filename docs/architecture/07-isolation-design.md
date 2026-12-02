# 07 — Projeto de Isolamento entre Cópias

> Diagnóstico: [discovery/08](../discovery/08-isolation-assessment.md) (I-01..I-26). Decisões: [ADR-002](adr/ADR-002-identificacao-das-instancias.md), [ADR-003](adr/ADR-003-gerenciamento-de-portas.md), [ADR-004](adr/ADR-004-persistencia-e-recursos-por-copia.md), [ADR-005](adr/ADR-005-gestao-de-processos.md), [ADR-006](adr/ADR-006-configuracao-gerada-e-ligacao-front-api.md).
> **Nada aqui está validado.** A validação é dos Passos 6 e 16.

## 1. Identificação da instância

### 1.1 Alternativas avaliadas

| Alternativa | Determinismo | Colisão | Pastas com nome igual | Após mover a pasta | Diagnóstico | Encerramento | Complexidade | Config. manual |
|---|---|---|---|---|---|---|---|---|
| A1. Nome da pasta (padrão atual do Compose) | Alto | **Alta** (`copia-a` em dois lugares) | Colide | Mantém | Bom | Bom | Mínima | Não |
| A2. Hash do caminho canônico (`realpath` da raiz do Git) | Alto | Desprezível (8 hex de SHA-256) | Distingue | **Muda** (vira outra instância) | Médio (hash opaco) | Bom | Baixa | Não |
| A3. Nome da pasta + hash do caminho | Alto | Desprezível | Distingue | Muda | **Bom** (legível) | Bom | Baixa | Não |
| A4. Identificador configurável (variável) | Depende do usuário | Depende | Depende | Mantém | Bom | Bom | Baixa | **Sim** |
| A5. UUID gerado e persistido em arquivo ignorado | Alto após criado | Desprezível | Distingue | **Mantém** | Médio | Bom | Média | Não; mas `cp -r` da pasta copia o UUID e colide |
| A6. Namespace por usuário/host | — | — | Não resolve cópias do mesmo usuário | — | — | — | — | — |
| A7. Alocação dinâmica pura (sem ID) | Baixo | — | — | — | Ruim (não há como achar os próprios recursos) | **Ruim** | Média | Não |

### 1.2 Decisão proposta

**A3 com escape A4**: `id = <slug(basename)>-<sha256(realpath(raiz))[0..8]>`, ex.: `copia-a-1a2b3c4d`. `BALCAO_INSTANCE` sobrescreve (uso avançado, documentado). O ID é gravado em `.balcao/instance.json` na primeira subida e **recalculado e conferido** nas seguintes: se divergir (pasta movida), a subida avisa que existe uma instância antiga com outro ID e indica `npm run down` na localização antiga ou `docker compose -p balcao-<id-antigo> down` (limitação documentada, R-33).

`git worktree add` não copia arquivos ignorados, então cada worktree nasce sem `.balcao/` e recebe ID próprio pelo seu caminho.

## 2. Estratégia por recurso

Recursos relevantes do diagnóstico (I-01..I-26) mais os introduzidos pelo harness (H-*).

| Recurso | Ref. | Estratégia de isolamento | Identificação | Ciclo de vida | Validação |
|---|---|---|---|---|---|
| Porta da API | I-01 | Exclusiva, alocada dinamicamente e persistida | `instance.json.ports.api` | Alocada na 1ª subida; revalidada a cada subida; liberada na derrubada | Duas saídas diferentes; `ss -ltnp`/`lsof` |
| Porta do front | I-02 | Exclusiva; Vite `--port P --strictPort` (falha explícita, nunca "pula" de porta silenciosamente) | `ports.web` | idem | idem |
| Porta do Postgres | I-03 | Exclusiva por cópia, publicada em `127.0.0.1` | `ports.db` | idem | idem |
| Origem CORS | I-04 | Por cópia: `CORS_ORIGIN=http://localhost:<P_web>` lido em `config/` | `api/.env` | Gerado na subida | Login pelo front em A e B (CA-V2.3) |
| URL da API no front | I-05 | Por cópia: `VITE_API_URL` injetada no processo do Vite; lida só em `web/src/config/` | ambiente do processo web | Por execução do Vite | Front de B lista só chamados de B (CA-V3.3) |
| Instância Postgres | I-06 | **Uma por cópia** (container próprio) | projeto Compose | `up --wait` / `down` | `docker ps` mostra um container por cópia |
| Projeto Compose | I-07 | Nome explícito `balcao-<id>` (`-p`) | ID | Toda chamada de Compose passa `-p` | `docker compose ls` |
| Volume de dados | I-08 | Exclusivo (`balcao-<id>_pgdata`) | projeto | Criado na subida; mantido no `down`; removido com `--purge` | `docker volume ls` |
| Container / rede | I-09 | Exclusivos (gerados pelo projeto) | projeto | Removidos no `down` | `docker ps -a`, `docker network ls` |
| Nome do banco | I-10 | Exclusivo e legível: `balcao_<slug>_<hash>` (≤ 63 caracteres) | `instance.json.dbName` | Criado pelo `POSTGRES_DB` | Saídas diferentes (CA-V2.2) |
| Banco de testes de integração | I-11 | Exclusivo: `<dbName>_test` no Postgres da cópia (R-28) | `.env` | Criado sob demanda por quem roda integração | Inspeção do `.env` |
| Credenciais do banco | I-12 | **Compartilhadas intencionalmente** (públicas de dev) | — | — | — |
| Dados da seed | I-13 | Isolados pelo banco; seed idempotente | — | A cada subida | Contagem = 3 usuários |
| "Fila" de triagem | I-14 | Isolada pelo banco | — | — | Chamado de A triado, B não vê |
| Worker | I-15 | Um processo por cópia, ligado ao banco da cópia | PID em `run/worker.pid` | Iniciado/encerrado pela cópia | Triagem em A e B (CA-V3.1, CA-V3.4) |
| Pasta de anexos | I-16 | Exclusiva, dentro da cópia: `<raiz>/.balcao/uploads` (caminho absoluto, visível no host, Q-21) | `UPLOAD_DIR` | Criada na subida; mantida no `down`; removida com `--purge` | Anexo só na pasta de A (CA-V3.2) |
| Segredo JWT | I-17 | **Compartilhado intencionalmente** (`dev-secret`); token de A não serve em B porque o `sub` não existe no banco de B (comportamento atual preservado) | — | — | — |
| Sessão no navegador | I-18 | Isolada pela origem (portas diferentes) | — | — | Login simultâneo nas duas abas |
| `.env` da API | I-19 | Por cópia, gerado | arquivo ignorado | Regerado a cada subida (merge) | Clone novo sem `.env` |
| `node_modules` | I-20 | Por cópia e por pacote | — | `npm ci` com carimbo | — |
| Processos | I-21 | Grupo de processos por serviço; PID + linha de comando registrados | `run/*.pid` | [05 §3/§6](05-operational-architecture.md) | Nenhum órfão após `down` (CA-V9.4) |
| Procedimento de encerramento | I-22 | Por ID; nunca por porta | — | — | `down` em B com A ativo (CA-V9.1) |
| Hooks Git | I-23 | **Compartilhado intencionalmente**: `core.hooksPath=.githooks` (relativo) vale para todas as worktrees e cada uma executa o seu próprio arquivo versionado | config comum | Ativado pela subida | Commit inválido na `copia-b` bloqueado (CA-V7.4) |
| Logs do kit | I-24 | Já isolados (`mktemp`) | — | — | — |
| Caches npm/Prisma/Docker | I-25 | **Compartilhados intencionalmente** (somente leitura de pacotes por conteúdo) | — | — | — |
| OpenAI | I-26 | Compartilhado intencionalmente; desligado por padrão | — | — | — |
| Estado do harness | H-01 | Exclusivo (`.balcao/`) | — | — | `git status` limpo |
| Relatórios temporários dos gates | H-02 | Exclusivos por execução (`mkdtemp` em `os.tmpdir()`) | — | Removidos ao fim | Duas cópias rodando gates ao mesmo tempo |
| Caches das ferramentas de gate | H-03 | Por cópia, em `node_modules/.cache` (ou desligados) | — | — | — |
| Artefatos de build | H-04 | Não gerados pelo harness (`--noEmit`, Vite dev); `dist/` já ignorado | — | — | — |

Totais: **30 recursos** com estratégia (26 do diagnóstico + 4 do harness); **compartilhados intencionalmente: 5** (I-12, I-17, I-23, I-25, I-26); **exclusivos por cópia ou por execução: 25** (inclui I-24, já isolado por `mktemp`); **exigem identificação dinâmica: 4** (ID da instância e portas da API, do front e do banco).

## 3. Regras transversais

| Pergunta | Resposta de projeto |
|---|---|
| Quais recursos são exclusivos? | Portas, projeto Compose (container, rede, volume), banco, banco de teste, pasta de anexos, processos, `.env`, `node_modules`, `.balcao/` |
| Quais podem ser compartilhados? | Credenciais públicas de dev, segredo JWT de dev, configuração `core.hooksPath`, caches globais, imagem `postgres:16`, OpenAI (desligado) |
| Quais exigem identificação dinâmica? | ID da instância e as três portas |
| Como conflitos são detectados? | Teste de porta livre antes de alocar; `--strictPort`/`EADDRINUSE` na inicialização; Compose falha ao publicar porta ocupada; conflito vira realocação única + mensagem |
| Como uma cópia acha seus recursos? | `instance.json` (fonte primária) e, na falta dele, recálculo do ID pelo caminho |
| Como o encerramento evita afetar outra cópia? | Só PIDs da própria cópia, validados por linha de comando; Compose sempre com `-p balcao-<id>` |
| Recursos parcialmente inicializados? | A subida reconcilia serviço a serviço; a falha encerra os processos iniciados naquela execução; `down` funciona com estado parcial |
| Como os gates acham seu diretório? | Raiz calculada a partir do caminho do próprio script (`import.meta.url`) e conferida com `git rev-parse --show-toplevel`; nenhuma referência a caminho absoluto |

## 4. Diagrama de isolamento

```mermaid
flowchart LR
    subgraph A[copia-a - id copia-a-1a2b3c4d]
      aW[Front :51234] -->|VITE_API_URL| aA[API :40123]
      aA --> aU[(.balcao/uploads de A)]
      aWk[Worker A]
    end
    subgraph B[copia-b - id copia-b-9f8e7d6c]
      bW[Front :51877] -->|VITE_API_URL| bA[API :40456]
      bA --> bU[(.balcao/uploads de B)]
      bWk[Worker B]
    end
    subgraph D[Docker]
      aP[(balcao-copia-a-1a2b3c4d<br/>127.0.0.1:55123<br/>balcao_copia_a_1a2b3c4d)]
      bP[(balcao-copia-b-9f8e7d6c<br/>127.0.0.1:55456<br/>balcao_copia_b_9f8e7d6c)]
    end
    aA & aWk --> aP
    bA & bWk --> bP
    G[(.git comum<br/>core.hooksPath=.githooks)] -.-> A & B
```

## 5. Cenários de validação (executados no Passo 16)

| ID | Cenário | Esperado |
|---|---|---|
| ISO-01 | Subir A e B (worktree) | Saídas com portas, banco, container e pasta diferentes |
| ISO-02 | Duas pastas `copia-a` em caminhos diferentes | IDs e recursos diferentes |
| ISO-03 | Chamado criado em A | Ausente em B; triado pelo worker de A |
| ISO-04 | Anexo em A | Só em `copia-a/.balcao/uploads` |
| ISO-05 | Login pelo front em A e B ao mesmo tempo | Ambos funcionam (CORS por cópia) |
| ISO-06 | `down` em B | A responde em `/api/health`; nenhum processo/container de B |
| ISO-07 | `up` em B depois do `down` | Sobe sem erro, mesmas portas se livres |
| ISO-08 | `up` simultâneo de A e B (corrida de portas) | Ambos sobem ou um realoca e informa |
| ISO-09 | Porta preferida ocupada por processo externo | Realoca e informa |
| ISO-10 | `kill -9` manual do worker de A e `up` | Só o worker de A é reiniciado |
| ISO-11 | PID reciclado (arquivo de PID aponta para processo alheio) | `down` não o sinaliza |
| ISO-12 | Gates rodando em A e B ao mesmo tempo | Sem interferência; `git status` limpo nas duas |
| ISO-13 | Caixa-preta do repositório base contra A e depois B | 51/51 nas duas |
| ISO-14 | Clone independente (não worktree) ao lado | Mesmo comportamento (Q-26) |

## 6. Limitações e riscos

- Mover/renomear a pasta com a cópia no ar cria uma instância nova; a antiga precisa ser derrubada pelo ID antigo (R-33).
- Um Postgres por cópia consome mais memória (~dezenas de MB por cópia) — aceito (T-02).
- Corrida de alocação de portas entre duas subidas simultâneas é tratada por detecção e realocação, não por trava global (R-34).
- O Vite é acessado por `localhost`; abrir o front por `127.0.0.1` falha no CORS, como hoje (comportamento preservado; documentado).

## Atualização do Passo 6 (2026-12-02)

Implementado e validado. Diferenças em relação a este projeto: portas por sequência determinística na faixa 20000–32767 (não porta 0); `JWT_SECRET` deixou de ser compartilhado (I-17); realocação até 3 vezes (não 1); registro de PID em `run/<svc>.json` (não `.pid`). Os cenários ISO-01..ISO-14 deste documento foram cobertos e ampliados pelos cenários ISO-001..ISO-024 de [isolation/07](../isolation/07-isolation-validation.md) (a homologação integrada continua no Passo 16). Inventário definitivo: [isolation/03](../isolation/03-resource-isolation-matrix.md).
