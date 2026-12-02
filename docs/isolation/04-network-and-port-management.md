# 04 — Rede e Gerenciamento de Portas

> Implementação: `harness/env/lib/ports.mjs`, `up.mjs` (`ensureDb`, `reconcile`, `reallocate`). Decisão: [ADR-003](../architecture/adr/ADR-003-gerenciamento-de-portas.md) (ajustada no Passo 6). Cenários: ISO-004, ISO-005, ISO-011, ISO-018.

## 1. Portas que podem colidir

| Serviço | Publica no host? | Por quê | Endereço |
|---|---|---|---|
| API (Express) | Sim | O navegador e a caixa-preta chamam a API | `localhost:<Pa>` (escuta em todas as interfaces, como antes) |
| Front (Vite dev) | Sim | O navegador abre o front | `localhost:<Pw>` |
| Postgres | Sim, **só em 127.0.0.1** | API, worker, migrations e seed rodam no host (não em containers) e precisam alcançar o banco | `127.0.0.1:<Pd>` |
| HMR do Vite | Não (mesma porta do front) | — | — |
| Debugger, interfaces administrativas, mensageria | Inexistentes | — | — |

Nenhuma outra porta é publicada.

## 2. Estratégia de atribuição

Precedência, por serviço (`allocatePorts`):

1. **`BALCAO_<SVC>_PORT`** (explícita) — usada como está. Ocupada por terceiros = código 1 com a porta, a variável e "o harness não encerra processos pela porta" (ISO-018b).
2. **Porta gravada** em `.balcao/instance.json` da própria cópia, se estiver livre ou com o próprio serviço da cópia (processo registrado e validado, ou container do projeto). Garante a **mesma URL entre subidas** (ISO-003, ISO-017).
3. **Sequência determinística da cópia**: `candidata(i) = 20000 + (sha256("<id>:<serviço>:<i>") mod 12768)`, i = 0..63; a primeira livre e diferente das outras portas da cópia é escolhida e gravada.

**Ajuste em relação ao ADR-003 original** (porta 0 do SO): a porta 0 devolve uma porta da faixa **efêmera** (Linux 32768–60999; Windows 49152–65535). Gravar uma porta efêmera para reuso significa competir depois com conexões de saída do próprio sistema e, no Windows/WSL, com as faixas reservadas pelo Hyper-V/Docker Desktop. A faixa 20000–32767 fica fora das duas faixas efêmeras. A sequência por id torna a escolha **determinística** (a mesma cópia tende às mesmas portas mesmo se `.balcao/` for apagado) e **diferente entre cópias** (duas cópias não começam pela mesma candidata), sem lista fixa nem pares pré-definidos (ISO-022: três cópias, nove portas distintas).

"Livre" (`isPortFree`) = ninguém aceita conexão em `127.0.0.1`/`::1` **e** é possível fazer `bind` em `127.0.0.1` e em `::` (cobre quem escuta só em IPv6, só em loopback ou em todas as interfaces).

## 3. Corrida entre verificar e usar

A verificação não reserva a porta. A proteção real é no uso:

| Serviço | Como a colisão aparece | Tratamento |
|---|---|---|
| Postgres | `docker compose up` falha com "port is already allocated" / "address already in use" / "Ports are not available" | `err.portConflict='db'` → próxima porta livre da sequência, regrava `instance.json` e `api/.env`, tenta de novo |
| API | processo sai com `EADDRINUSE` | `waitReady` lê o log e devolve `portConflict` → realoca e refaz a passada de serviços |
| Front | Vite `--strictPort` sai com "Port N is already in use" | idem; `CORS_ORIGIN` muda → a passada reinicia a API (configuração nova) |

Limite: **3 tentativas por serviço** (`MAX_PORT_ATTEMPTS`); depois, código 1 com a mensagem. Nenhum retry é ilimitado; nenhum processo externo é encerrado. A corrida foi reproduzida com a injeção `BALCAO_TEST_RACE=web:4000` (só para testes: alarga a janela entre a verificação e o uso) — ISO-018c.

## 4. Comunicação entre componentes

| De → para | Endereço | Origem do valor |
|---|---|---|
| Navegador → front | `http://localhost:<Pw>` | saída da subida / `status` |
| Front (navegador) → API | `http://localhost:<Pa>` | `VITE_API_URL` injetada no processo do Vite (ISO-011: o `client.ts` servido por A contém a porta de A e não a de B) |
| API → navegador (CORS) | `Access-Control-Allow-Origin: http://localhost:<Pw>` | `CORS_ORIGIN` em `api/.env`; a subida confere o cabeçalho antes de declarar READY |
| API, worker, migrations, seed → Postgres | `postgresql://balcao:balcao@127.0.0.1:<Pd>/<banco>` | chaves gerenciadas de `api/.env`, aplicadas explicitamente ao processo (vencem variáveis do shell) |
| Entre containers | não há (um único container por cópia, na rede `balcao-<id>_default`) | — |
| Caixa-preta → API | `API_URL=http://localhost:<Pa>` | saída da subida |

Proteções contra conexão acidental com outra cópia: (1) `assertTarget` recusa migrar se `DATABASE_URL` não aponta para `127.0.0.1:<Pd>` da cópia; (2) `api/.env` copiado de outra cópia é regravado; (3) o CORS de A recusa a origem do front de B (ISO-011); (4) o token de A é recusado pela API de B (ISO-012).

## 5. Divulgação e liberação

A subida imprime `[PORTAS] API … (gravada|alocada|variável|realocada)` e o resumo final com as URLs efetivas; `npm run status [-- --json]` mostra as portas gravadas. A derrubada libera as portas (processos e container encerrados) e **mantém o registro** em `instance.json` para a próxima subida reutilizá-las.

## 6. Limitações

- Em WSL 2 com Docker Desktop, a porta do Postgres é publicada também do lado do Windows; o teste de porta feito no Linux não vê processos que só escutam no Windows. Nesse caso a colisão aparece no `docker compose up` e é tratada pela realocação (mensagem "Ports are not available"). **Não validado no ambiente do Igor (Q-27/Q-41).**
- O front precisa ser aberto por `localhost` (o CORS autoriza `http://localhost:<Pw>`), como antes.
- Portas abaixo de 20000 só são usadas por variável explícita.
