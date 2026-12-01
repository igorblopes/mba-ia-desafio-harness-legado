# 04 — Estratégia de Evidências

> Decisão: [ADR-014](../architecture/adr/ADR-014-incidentes-e-evidencias.md). Princípio: **configuração não é evidência**; evidência é resultado de execução reproduzível, com comando, código de saída e trecho relevante da saída.

## 1. Onde e como

| Item | Decisão |
|---|---|
| Local | `docs/evidence/P<n>-<assunto>.md` (um arquivo por passo/assunto) |
| Conteúdo | Data, commit (`git rev-parse HEAD`), ambiente (SO, Node, npm, Docker), comando exato, código de saída, trecho da saída (resumo/últimas linhas), conclusão |
| Não versionar | Logs brutos de `.balcao/logs`, tokens JWT, `.env`, dumps de banco, saídas com caminhos pessoais desnecessários |
| Reprodutibilidade | Toda evidência traz o comando que a gera de novo |

## 2. Estados de uma evidência

| Estado | Significado |
|---|---|
| Planejada | Definida neste plano; nada executado |
| Coletada | Executada e registrada |
| Validada | Coletada e revisada contra o critério (por quem não a produziu, quando possível, ou reexecutada em clone limpo) |
| Inválida/insuficiente | Falha por motivo diferente do esperado, sem comando reproduzível, ou baseada só em configuração |

Nesta etapa **todas** estão como **Planejada**.

## 3. Tipos de evidência

| Tipo | Exemplo | Onde |
|---|---|---|
| Resultado de comando | `npm run up; echo $?` | `docs/evidence/` |
| Kit | Resumo do `verificar.sh` (contagens por resultado) | idem |
| Violação detectada | Linha `G<n> arquivo` + código 1 | idem |
| Restauração após teste | `git status --porcelain` vazio + gates verdes | idem |
| Isolamento | Saídas de A e B; `docker ps`; `curl` de health | idem |
| Commits | Hash da mudança | incidentes, evidências |
| Decisões | ADRs com status atualizado | `docs/architecture/adr/` |
| Incidentes | Entradas reais | `docs/incidentes.md` |
| Homologação | Roteiro completo | `docs/evidence/P19-homologacao.md` |

## 4. Rastreabilidade requisito → evidência

| Requisito | Gate ou mecanismo | Cenário | Evidência esperada | Entrega | Status |
|---|---|---|---|---|---|
| RF-01, RF-02 | `npm run up` | REP-01, OP-01 | Saída + código 0 + relatório | P5, P19 | Planejada |
| RF-03, RO-06 | `up` 2× + seed idempotente | REP-02, OP-02 | Saída + contagem de usuários | P5, P19 | Planejada |
| RF-04, RF-05 | `npm run down` | ISO-06, OP-04, CA-V9.* | Saídas; `ps`; `docker ps` | P6, P16 | Planejada |
| RF-06 | `up` após `down` | ISO-07 | Saída | P16 | Planejada |
| RF-07, RF-08 | `npm run gates` | OP-08, ADV-MULTI | Saída + código | P9, P15 | Planejada |
| RF-09..RF-12, RT-01..RT-04, RA-01..RA-06 | G1–G10 | Kit + bateria | Saída do kit (19/19) e do runner | P8, P9, P15 | Planejada |
| RT-05, RT-06 | Configs + `noInlineConfig` | CFG-01..CFG-03 | `git grep` vazio; revisão de configs | P9, P15 | Planejada |
| RT-07 | Bateria adversarial | ADV-G* | Runner 100% `barrada` | P15 | Planejada |
| RF-13, RG-09, RG-10 | B* | CA-V6.1/6.2 | Runner + `git status` | P11 | Planejada |
| RF-14..RF-16 | Hook | OP-09, OP-10 | Saída do `git commit` recusado; conteúdo do hook | P9, P19 | Planejada |
| RF-17, RO-05 | CORS/URL por cópia | ISO-05 | Login nas duas cópias | P6, P16 | Planejada |
| RO-01..RO-04 | Isolamento | ISO-01..04 | Saídas | P6, P16 | Planejada |
| RO-08*, RO-11* | `npm ci`, `.gitignore` | REP-13, REP-14 | `git status`/`git diff` | P5, P19 | Planejada |
| RN-01..RN-06 | Caixa-preta do repositório base | REG-01, REG-02 | 51/51 em A e B | P9, P17, P19 | Planejada |
| RNF-02 | Worker | REG-06 | Tempo até triagem | P17 | Planejada |
| RG-01..RG-05 | `AGENTS.md`/`CLAUDE.md` | GOV-01..08 | Saídas + resumo das sessões | P12, P14 | Planejada |
| RG-06..RG-08 | Registro de incidentes | CA-V10.4 | `git show --stat` de cada hash | P13, P20 | Planejada |
| RE-01..RE-07 | README e fork | CA-V10.5, CA-X-09 | Checklist; acesso anônimo | P18, P20 | Planejada |
| RA-07 | Pastas fixas | CA-V11.1 | `ls -d` | P19 | Planejada |
| RT-08 | Pré-requisitos e fim de linha | REP-01 em Linux/macOS | Saída | P19 | Planejada |
