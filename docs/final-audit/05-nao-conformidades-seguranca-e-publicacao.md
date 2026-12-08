# 05 — Não conformidades, segurança, revisão candidata, Go/No-Go e publicação

> Passo 20, 2026-12-08.

## 1. Não conformidades

| ID | Categoria | Requisito afetado | Evidência | Severidade | Status |
|---|---|---|---|---|---|
| NC-P20-01 | DOCUMENTATION_DEFECT | CA-DOC-4 (hash de cada incidente) | `docs/incidentes.md` INC-016: "Commit: pendente (revisão simulada `81aa9f8`)"; `git cat-file -t 81aa9f8` falha no fork; a correção está em `ee01c50` | Relevante não impeditivo (o critério de ≥ 3 entradas com hash já estava atendido por 14) | Corrigido neste passo |
| NC-P20-02 | DOCUMENTATION_DEFECT | README atualizado (Entregável) | Topo do README e §13 diziam que a auditoria final não tinha sido feita | Relevante não impeditivo | Corrigido neste passo |
| NC-P20-03 | DOCUMENTATION_DEFECT | — (ADRs não são exigidos) | Índice de ADRs com todos os estados "Proposto" | Melhoria complementar | Aberto (decisão do mantenedor) |
| NC-P20-04 | PUBLICATION_DEFECT | Artefatos publicados | `commit-2.patch` (1.167 linhas) versionado na raiz por engano em `ee01c50`; duplica o diff do próprio commit, sem segredo | Relevante não impeditivo | Removido (`git rm`) neste passo |
| NC-P20-05 | EVIDENCE_GAP | — (fora dos critérios) | Teste de integração herdado intermitente (P19: 1/6; P20: 0/30) | Limitação conhecida | Registrado como R-120 |

Nenhuma não conformidade impeditiva foi encontrada. Nenhuma correção mexeu em código, configuração de gate, testes ou `kit-gates/`; por isso não houve nova rodada obrigatória do kit por mudança de configuração.

Causa raiz comum de NC-P20-01, 02 e 04: o Passo 19 foi entregue em dois commits feitos depois da validação, a partir de pacotes preparados antes de se saber o hash final; os textos escritos "para o commit seguinte" não foram revistos depois do commit, e o patch usado para transferir os arquivos foi incluído junto. Prevenção aplicada aqui: a revisão publicada é conferida por um clone público novo antes do relatório final ([§6](#6-verificação-pós-publicação)).

## 2. Segurança e licença

| Verificação | Escopo | Resultado |
|---|---|---|
| Varredura de segredos (gitleaks, `--log-opts=--all`, saída mascarada) | Todo o histórico do fork (21 commits, ~3,6 MB, espelho com todas as referências) | 2 achados, ambos falsos positivos: uma lista de nomes de cenários em `harness/env/tests/isolation-adversarial.mjs` e a senha de teste da caixa-preta original em `blackbox/tests/helpers.ts` (commit inicial do repositório base) |
| Padrões de token (`ghp_`, `github_pat_`, `sk-…`, `AKIA…`, `xox?-`, chave privada) | Todas as revisões | Nenhum |
| `.env`, `.pem`, `id_rsa`, `.key` versionados | Árvore atual e arquivos já adicionados no histórico | Nenhum |
| Credenciais publicadas | Árvore atual | Só as públicas de desenvolvimento: contas da seed do enunciado e `balcao`/`balcao` do Postgres local do `docker-compose.yml`. `JWT_SECRET` é gerado por cópia, nunca versionado |
| Credencial em URL Git | `git remote -v` | URLs HTTPS sem usuário/senha |
| Informação interna | Árvore atual | Documentos históricos (baseline, discovery, requisitos) citam o caminho da pasta local de desenvolvimento no Windows e o nome da máquina. Baixa sensibilidade, já pública desde o Passo 4; não é credencial. Não exige reescrita de histórico |
| Licença | Repositório base e fork | O repositório base (`e515681`) não tem arquivo de licença; nenhum foi criado ou removido. Dependências entram pelo npm, nada de terceiros foi copiado para dentro do repositório |

Resultado: **sem bloqueio de segurança para a publicação.**

## 3. Limitações e riscos residuais

| Limitação ou risco | Impacto | Mitigação | Impeditivo? |
|---|---|---|---|
| L-01 Só Linux foi executado; macOS e Windows/WSL não | O avaliador pode usar macOS | Scripts com caminho macOS (`lsof`) documentado; ISO-ADV-ENV-001/002 NOT RUN | Não (critérios executados em Linux, que o enunciado admite) |
| L-02 Kit do corretor não é público | Violações com formas não previstas | 20 violações novas desta auditoria + 72 adversariais, todas barradas | Não |
| L-03 Gates estruturais | Não veem semântica; `it.fails` (G3) e especificador calculado (B2) escapam | Documentado em README §13 e Q-P15-01..04 | Não |
| L-04 `blackbox/` sem proteção mecânica (GAP-030) | Agente pode editar o contrato | O avaliador usa a cópia do repositório base | Não |
| L-05 Avaliação com agentes limitada | Não prova melhora geral | Escopo declarado | Não |
| R-120 Teste de integração herdado intermitente | Ruído no `test:regression` | Fora dos critérios; não muda contrato | Não |
| R-113 `UND_ERR_SOCKET` ocasional em suítes longas | Uma nova tentativa automática | Aceito | Não |
| INC-006 e ACT-018 abertos | Prevenções pendentes | Registrados, não encerrados artificialmente | Não |

## 4. Revisão candidata e revisão publicada

| Item | Valor |
|---|---|
| Revisão homologada (Passo 19) | `ee01c5025f8f9de7da16a428f04ac45f8bd5c86b` |
| Revisão auditada (Passo 20) | `ee01c5025f8f9de7da16a428f04ac45f8bd5c86b` (clone novo do fork; idêntica à pasta local do mantenedor, árvore limpa) |
| Alterações do Passo 20 | Só documentação e limpeza: `docs/final-audit/` (incluindo as 20 violações `.modelo`, fora de qualquer análise), `docs/incidentes.md`, `docs/incidentes/INC-016.md`, `docs/incidentes/acoes.md`, `docs/requirements/07-risk-register.md`, `docs/README.md`, `README.md`; remoção de `commit-2.patch` |
| Classificação | Documentação e evidências; nenhuma alteração funcional, operacional, de enforcement ou de configuração |
| Revisão publicada | O commit que contém este arquivo (o hash não é escrito aqui para não criar uma declaração circular; fica no relatório pós-publicação) |
| Equivalência | Conferida no clone público: `git diff --stat ee01c50 <publicada>` só com os arquivos acima; gates, kit, exemplos, violações novas, hook e subida reexecutados na revisão publicada ([§6](#6-verificação-pós-publicação)) |

### Go/No-Go (antes da publicação)

| Condição | Evidência | Resultado |
|---|---|---|
| Nove passos oficiais aprovados | [01 §3](01-requisitos-e-fluxo-oficial.md#3-os-nove-passos-eliminatórios-e-os-dois-documentais) | 9/9 PASS |
| Requisitos obrigatórios atendidos | [01 §2](01-requisitos-e-fluxo-oficial.md#2-inventário-dos-requisitos-obrigatórios) | 17/17 critérios |
| G1–G10 aprovados | [02 §2](02-gates-executor-e-kit.md#2-g1g10) | 10/10 |
| Gates próprios aprovados | [02 §3](02-gates-executor-e-kit.md#3-regras-próprias-b1b3) | 3/3 |
| Kit oficial aprovado | [02 §4](02-gates-executor-e-kit.md#4-kit-gates) | 19/19, íntegro |
| Isolamento comprovado | [03 §3](03-operacao-isolamento-e-funcional.md#3-isolamento-entre-cópias) | PASS |
| Regressões aprovadas | [03 §4](03-operacao-isolamento-e-funcional.md#4-regressões-e-suítes-do-harness) | PASS |
| Clone limpo homologado | Este passo (clone novo) e o Passo 19 | PASS |
| README completo | [04 §1](04-documentacao-governanca-e-roteiro.md#1-readme-contra-o-entregável) | PASS |
| Registro de incidentes acessível | README §10 | PASS |
| Revisão final identificada | §4 | PASS |
| Segurança avaliada | §2 | Sem bloqueio |
| Fork correto identificado | `origin` = `https://github.com/igorblopes/mba-ia-desafio-harness-legado`; `upstream` = `https://github.com/devfullcycle/mba-ia-desafio-harness-legado`; a `main` do fork contém o commit inicial `e515681` do base; leitura anônima por HTTPS funciona | PASS |

**Decisão: GO.**

## 5. Publicação

Política: commit normal na `main` local do mantenedor e `git push origin main`, sem `--force`, `--all`, `--mirror` ou tags; nada é publicado no repositório original. O commit e o push são feitos pelo mantenedor.

## 6. Verificação pós-publicação

Feita a partir de `git clone https://github.com/igorblopes/mba-ia-desafio-harness-legado` numa pasta nova, sem credenciais: SHA do clone = SHA da `main` local = `git ls-remote origin refs/heads/main`; `npm run up`, login com a seed, operação funcional, `npm run gates`, `kit-gates`, exemplos B1–B3, violações novas desta pasta, Fluxo 7 do hook e `npm run down`. Os resultados ficam no relatório de encerramento do Passo 20, fora do repositório, para não exigir um commit novo que mudaria o SHA verificado.
