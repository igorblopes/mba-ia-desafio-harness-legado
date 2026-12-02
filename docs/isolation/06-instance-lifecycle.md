# 06 — Ciclo de Vida da Instância

> Contratos públicos preservados: `npm run up`, `npm run down [-- --purge]`, `npm run status [-- --json]` (códigos de saída do Passo 5 inalterados; o código 2 passa a cobrir também "outra operação em andamento nesta cópia"). Base: [infrastructure/03](../infrastructure/03-operational-lifecycle.md).

## 1. Subida (`npm run up`)

| # | Etapa | Isolamento |
|---|---|---|
| 1 | Raiz | Caminho do script → `realpath`; conferida com `git rev-parse --show-toplevel` (preflight) |
| 2 | Identidade | `resolveIdentity()`; imprime `[INSTÂNCIA] <id> (projeto, banco)` |
| 3 | Pré-requisitos | Node ≥ 22.12, npm, Git, ps, Docker, Compose v2, daemon |
| — | Trava | `.balcao/lock` (só esta cópia) |
| 4 | Recursos existentes | Processos sem registro desta raiz bloqueiam; `instance.json` classificado ([02 §3](02-instance-identity.md)) |
| 5 | Colisões | Projeto `balcao-<id>` de outra raiz → código 2; órfãos listados |
| 6 | Configuração | `api/.env` planejado e validado antes de escrever |
| 7 | Alocação | Portas: variável > gravada > sequência da cópia; gravadas em `instance.json` |
| 8 | Dependências | `npm ci` por pacote com carimbo (processos da cópia parados antes de reinstalar) |
| — | Projetos anteriores | Containers de projetos antigos **desta raiz** (Passo 5, outro `BALCAO_INSTANCE`) encerrados; volumes mantidos |
| 9 | Infraestrutura | `docker compose -p balcao-<id> up -d --wait db`; porta tomada → realoca (≤ 3) |
| 10 | Migrations | Banco da cópia e `<banco>_test` |
| 11 | Seed | Idempotente |
| 12–13 | API, worker, front | Reconciliação: mantém o que está no ar com a mesma configuração; porta tomada → realoca e refaz a passada (≤ 3 por serviço) |
| 14 | Readiness | `/api/health` (`db: ok`), front HTTP 200, worker com 2 ciclos sem erro, **CORS do front confere na API** |
| 15 | Resumo | Instância, raiz, URLs, banco (+ teste), anexos, worker, projeto/container/rede/volume, PIDs, logs, comando de derrubada |

Exemplo real (cópia A da rodada final, segunda subida; [09](09-isolation-evidence.md), `005-A-up.log`):

```text
[INSTÂNCIA] copia-a-77367b2f (origem: caminho; projeto balcao-copia-a-77367b2f; banco balcao_copia_a_77367b2f)
[PORTAS] API 30124 (gravada) · front 20438 (gravada) · Postgres 28374 (gravada)
...
Instância ... copia-a-77367b2f
Cópia ....... /tmp/balcao-isotest-PdF2zH/copia-a
  Front ...... http://localhost:20438
  API ........ http://localhost:30124        (health: http://localhost:30124/api/health)
  Banco ...... balcao_copia_a_77367b2f em 127.0.0.1:28374   (testes: balcao_copia_a_77367b2f_test)
  Anexos ..... /tmp/balcao-isotest-PdF2zH/copia-a/.balcao/uploads
  Worker ..... PID 10618 (triagem a cada 2000 ms, só no banco balcao_copia_a_77367b2f)
  Recursos Docker:
    projeto balcao-copia-a-77367b2f · container balcao-copia-a-77367b2f-db-1 · rede balcao-copia-a-77367b2f_default · volume balcao-copia-a-77367b2f_pgdata
  Processos .. API 10587 · Worker 10618 · Front 10712
  Derrubar ... npm run down (só esta cópia)        Estado ... npm run status
Status: READY (13.7 s)
```

Falha em qualquer etapa: código 1 (ou 2/130), os processos **iniciados nesta execução** são encerrados (rollback), container e dados mantidos, `state.json = failed`. Nenhuma limpeza abrangente.

## 2. Derrubada (`npm run down`)

| # | Etapa | Segurança |
|---|---|---|
| 1 | Identidade | Mesma resolução; `BALCAO_*` de porta inválidas só geram aviso (derrubar não depende de portas) |
| 2 | Trava | Recusa (código 2) se uma subida desta cópia está em andamento |
| 3 | Workers e aplicações | Front → worker → API: SIGTERM ao grupo, espera, SIGKILL; só registros **validados**; registro alheio é descartado sem sinal |
| 4 | Infraestrutura | Para cada projeto desta raiz (atual + anteriores): confere `working_dir`; de outra raiz → **não toca**, código 1 |
| 5 | Dados | Volume mantido; `--purge` apaga o volume (só com rótulo desta instância) e `.balcao/uploads` |
| 6 | Estado final | `state.json = stopped`; `instance.json` mantido (portas reaproveitadas na próxima subida) |

Seguro quando: a outra cópia está no ar (ISO-015/016), a cópia já está parada (ISO-021), há estado desatualizado ou PID reciclado (ISO-019, OP-23), a subida falhou no meio (ISO-020), um processo foi morto por fora (ISO-010), o `.env` está incompleto (a derrubada não lê o `.env`), há recursos com nomes parecidos (só projeto exato + `working_dir`).

## 3. Reinicialização e persistência

`down` + `up`: mesmas portas (se livres), mesmo banco e volume, dados preservados (ISO-017). Subida repetida sem derrubar: nada é reiniciado se a configuração não mudou (ISO-003/OP-04). Mudança de porta, `.env` ou comando → só o serviço afetado é reiniciado.

## 4. Estado por instância (`.balcao/`, ignorado pelo Git)

| Arquivo | Conteúdo | Escrita | Recuperação |
|---|---|---|---|
| `instance.json` | identidade, raiz, projeto, banco, portas, origem das portas | atômica (`tmp` + `rename`) sob a trava | corrompido → guardado e regenerado; de outra raiz → descartado |
| `state.json` | `initializing`/`ready`/`failed`/`stopped` + última subida | atômica | informativo; o `status` mostra o estado **observado** |
| `run/<svc>.json` | PID, linha de comando, porta, hash do `.env`, log | ao iniciar | PID morto ou alheio → descartado sem sinal |
| `lock` | PID, comando, início | `O_EXCL` | dono morto ou PID reutilizado por outro programa → abandonada e substituída (≤ 2 tentativas) |
| `install/<pkg>.json` | carimbo da instalação | após `npm ci` | divergente → reinstala |
| `logs/*.log`, `uploads/` | logs e anexos da cópia | append | — |

Nenhum segredo é gravado em `.balcao/` (o `JWT_SECRET` fica só em `api/.env`, como antes).

## 5. Como criar e usar várias cópias

```bash
cd copia-a && npm run up                  # 1ª cópia (clone)
git worktree add ../copia-b && cd ../copia-b
npm run up                                # 2ª cópia: portas, banco, anexos e worker próprios
npm run status                            # identidade, URLs, recursos, avisos
npm run down                              # derruba só esta cópia (dados mantidos)
npm run down -- --purge                   # ... e apaga banco e anexos desta cópia
```

Antes de mover ou apagar a pasta de uma cópia, rode `npm run down` nela (senão o container fica órfão e é listado pelas outras cópias com o comando de remoção).
