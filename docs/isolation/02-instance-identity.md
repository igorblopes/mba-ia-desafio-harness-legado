# 02 — Identidade da Instância

> Implementação: `harness/env/lib/instance.mjs`. Decisão: [ADR-002](../architecture/adr/ADR-002-identificacao-das-instancias.md). Cenários: ISO-001, ISO-002, ISO-019 ([07](07-isolation-validation.md)).

## 1. Mecanismo

```
raiz      = realpath(harness/env/lib/../../..)      (conferida com git rev-parse --show-toplevel)
chave     = raiz                                     (Windows nativo: minúsculas e "/" — sistema de arquivos sem caixa)
slug      = nome da pasta, sem acentos, [a-z0-9-], até 20 caracteres (vazio -> "copia")
hash      = sha256(chave)[0..8]
id        = <slug>-<hash>                            ex.: copia-a-be2faf5d
projeto   = balcao-<id>                              ex.: balcao-copia-a-be2faf5d
banco     = balcao_<slug com _>_<hash> (≤ 58)        ex.: balcao_copia_a_be2faf5d  (+ _test)
anexos    = <raiz>/.balcao/uploads
```

| Pergunta | Resposta |
|---|---|
| Origem do identificador | Caminho canônico da raiz da cópia; o nome da pasta só entra para leitura humana |
| Por que não branch/commit | Duas worktrees na mesma revisão precisam de IDs diferentes (ISO-001: A e B no mesmo commit) |
| Por que não aleatório | Um UUID por subida impediria achar e derrubar os recursos; um UUID persistido seria copiado junto com `.balcao/` num `cp -r` |
| Normalização | `realpath` (resolve links simbólicos e `..`); acentos removidos; caracteres fora de `[a-z0-9]` viram `-`; tamanho limitado |
| Limites | id ≤ 29 caracteres; projeto ≤ 36; banco ≤ 58 (o sufixo `_test` cabe nos 63 do Postgres) |
| Sobrescrita | `BALCAO_INSTANCE=<[a-z0-9-], até 40>` substitui o id (uso avançado); inválido = código 2 |
| Centralização | `resolveIdentity()` é o único cálculo: `resolveConfig()` (up/down/status) e os testes o chamam; o executor de gates do Passo 7 deve chamar o mesmo |
| Diretórios autorizados | Raiz e qualquer subpasta (`api/`, `web/src/`…): a raiz vem do caminho do script, não do diretório corrente (ISO-002) |

## 2. Colisões

| Situação | Tratamento |
|---|---|
| Duas pastas `copia-a` em lugares diferentes | Hashes diferentes → ids, projetos, bancos e portas diferentes (ISO-002, ISO-022) |
| Colisão de hash (32 bits) ou dois `BALCAO_INSTANCE` iguais | Detectada antes de criar recursos: se o projeto `balcao-<id>` já tem containers com `com.docker.compose.project.working_dir` de outra raiz, a subida termina com código 2 e pede outro `BALCAO_INSTANCE`; a derrubada recusa tocar no projeto ("pertence a outra cópia") |
| Mesma cópia aberta por um link simbólico | Mesma identidade (realpath) — ISO-002 |

A probabilidade de colisão do hash entre *n* cópias na mesma máquina é ≈ n²/2³³ (10 cópias: ~1 em 170 milhões); a detecção acima cobre o caso residual.

## 3. Estado gravado e cópia/movimentação de diretório

`.balcao/instance.json` (schema 2) grava `id`, `slug`, `hash`, `root`, `rootKey`, `composeProject`, `dbName`, `ports`, `portSource`, `uploadDir`, `createdAt`, `updatedAt`. Ele **nunca é a fonte da identidade** (a identidade é recalculada a cada comando); é a fonte das **portas** e é conferido contra a raiz atual:

| Classificação | Quando | Subida | Derrubada / status |
|---|---|---|---|
| `none` | cópia nova, clone, worktree | aloca portas | usa a identidade calculada |
| `current` | mesma raiz, mesmo id | reaproveita as portas (se livres ou da própria cópia) | usa as portas gravadas |
| `corrupt` | JSON ilegível | guarda o arquivo como `instance.json.corrompido-<ts>`, avisa, regenera (portas voltam a ser as da sequência da cópia) | status avisa |
| `foreign` | gravado por outra raiz: diretório **copiado** (`cp -r` com `.balcao/`, `.env`, `node_modules`) ou **movido/renomeado** | avisa e descarta: nada da outra cópia é reutilizado nem encerrado (registros de PID dela são "não pertence a esta cópia"); gera identidade, portas e `.env` próprios | status avisa e mostra DEGRADED/STOPPED |
| `legacy` | formato do Passo 5 (sem `id`), mesma raiz | encerra o container do projeto antigo desta raiz (`<pasta>`), mantém o volume, informa como apagá-lo | status avisa |
| `renamed` | mesma raiz, id diferente (`BALCAO_INSTANCE` mudou) | idem `legacy` | idem |

**Movimentação/renomeação com a cópia no ar**: a nova localização é outra instância. Os processos antigos continuam com a linha de comando do caminho antigo (não são sinalizados — a propriedade não pode ser provada pelo novo caminho) e o container antigo fica com `working_dir` do caminho antigo. A subida e o status listam **instâncias órfãs** (containers com rótulo `dev.balcao.instance` cuja pasta de origem não existe mais) com o comando para removê-las. **Recomendação documentada**: rode `npm run down` antes de mover ou apagar uma cópia (R-33).

**Remoção da pasta** sem `down`: processos continuam até serem encerrados à mão; container e volume ficam como órfãos listados pelas outras cópias. Nada é apagado automaticamente (propriedade não comprovável).

## 4. Limitações

- O id muda se a pasta for movida (decisão do ADR-002, aceita).
- Em Windows nativo a chave ignora maiúsculas; no WSL/Linux não (`/home/x/Copia` e `/home/x/copia` são cópias diferentes, como no sistema de arquivos).
- `BALCAO_COMPOSE_PROJECT` e `BALCAO_DB_NAME` do Passo 5 continuam aceitas como sobrescritas avançadas; quem as usa assume a responsabilidade pela unicidade (a checagem de `working_dir` continua valendo para o projeto).
