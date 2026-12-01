# 16 — Trade-offs Arquiteturais

> Cada trade-off liga uma decisão (ADR) ao que se ganha e ao que se perde. Decisões continuam **Propostas** até a validação técnica indicada.

## 1. Trade-offs

| ID | Decisão (ADR) | Ganho | Custo / desvantagem | Alternativa rejeitada e por quê | Reversibilidade |
|---|---|---|---|---|---|
| T-01 | Harness em Node (`.mjs`) sem dependências de runtime ([ADR-001](adr/ADR-001-arquitetura-geral-do-harness.md)) | Portável Linux/macOS, indiferente a CRLF, mesmo runtime do projeto | Mais código que um script Bash curto | Bash/Make: frágil com CRLF; `make` não é pré-requisito garantido | Alta |
| T-02 | Um Postgres por cópia ([ADR-004](adr/ADR-004-persistencia-e-recursos-por-copia.md)) | Derrubar uma cópia encerra tudo dela sem afetar a outra; sem orquestrador de bancos | Mais memória e uma porta a mais por cópia; download/arranque do container por cópia | Postgres compartilhado com banco por cópia: "derrubar tudo que a subida iniciou" conflita com "não afetar a outra" (Q-02) | Média |
| T-03 | API, worker e front no host, não em containers ([ADR-005](adr/ADR-005-gestao-de-processos.md)) | Sem Dockerfiles; anexos visíveis no host; hook e gates usam o mesmo `node_modules` | Gestão de processos própria (PID, grupos) | Containers: `node_modules` em volume, bind mounts, build lento | Média |
| T-04 | Portas dinâmicas persistidas ([ADR-003](adr/ADR-003-gerenciamento-de-portas.md)) | Zero configuração; estáveis entre subidas | Endereços diferentes por cópia (o relatório da subida é obrigatório para saber onde está) | Faixas fixas por hash: colidem; porta configurada manualmente: exige passo extra | Alta |
| T-05 | API sem `watch` na subida ([05 §3](05-operational-architecture.md)) | PID estável; encerramento confiável | Sem recarga automática pela subida (`npm run dev` continua disponível) | `tsx watch`: processo pai/filho, PID instável | Alta |
| T-06 | `npm ci` com carimbos ([ADR-007](adr/ADR-007-instalacao-reproduzivel-e-lockfiles.md)) | Lockfiles nunca reescritos; instalação pulada quando nada mudou | Reinstalação apaga `node_modules` (processos da cópia precisam parar antes) | `npm install`: reescreve lock (R-17) | Alta |
| T-07 | Import só de tipo conta como violação em **todas** as regras de import (G4, G6, G7, G8, G9) ([ADR-010](adr/ADR-010-selecao-de-ferramentas-de-gate.md)) | Atende à leitura mais estrita (Q-07, Q-08); nenhum caminho de fuga por `import type` | Pode exigir refatoração extra (ex.: ciclos só por tipo); risco de discordar do avaliador se ele considerar tipo permitido em G4/G9 | Contar tipo só em G6/G8 (texto literal): permite "fugas" que o avaliador pode plantar | Alta (uma opção de config por regra) |
| T-08 | Ferramentas especializadas + adaptadores finos ([ADR-009](adr/ADR-009-executor-de-gates.md), [ADR-010](adr/ADR-010-selecao-de-ferramentas-de-gate.md)) | Menos código próprio; ferramentas maduras | Mais devDependencies; cada ferramenta tem seus casos-limite (TV-01..TV-08) | Script próprio de análise de imports: mais manutenção e risco de falso negativo | Média |
| T-09 | Hook com G1, G2, G4–G9, sem G3/G10 ([ADR-011](adr/ADR-011-hook-pre-commit.md)) | Commit mais rápido; cobre o exigido (G1, G2) e as fronteiras | Teste quebrado ou código morto só aparece no `npm run gates` | Hook com tudo: lento (QA-14); só G1/G2: menos proteção | Alta |
| T-10 | Sem comando `doctor` separado ([06](06-operational-contracts.md)) | Menos superfície; pré-requisitos são a 1ª etapa de `up` | Diagnóstico sem subir exige `status` | Comando extra: mais documentação e testes | Alta |
| T-11 | Identificação por nome + hash do caminho ([ADR-002](adr/ADR-002-identificacao-das-instancias.md)) | Legível e sem colisão | Mover a pasta gera nova instância (R-33) | UUID persistido: colide quando a pasta é copiada com `.balcao/` | Média (afeta nomes de volumes) |
| T-12 | Fim de linha via `.gitattributes` ([ADR-008](adr/ADR-008-politica-de-fim-de-linha.md), **aguarda Q-27**) | Checkout LF em qualquer SO | No Windows, o `git status` local pode mostrar arquivos a renormalizar uma vez | Exigir WSL: depende de disciplina | Alta |
| T-13 | Um arquivo de incidentes (`docs/incidentes.md`) ([ADR-014](adr/ADR-014-incidentes-e-evidencias.md)) | Segue o exemplo do brief; fácil de achar | Conflitos de merge em trabalho paralelo | Um arquivo por incidente: diverge de "um arquivo" (RG-06) | Alta |
| T-14 | Exemplos e bateria no formato do kit, executados com cópia temporária do `verificar.sh` ([ADR-012](adr/ADR-012-validacao-dos-gates.md)) | Mesmo juiz do avaliador; kit intocado | O kit só lê `violacoes/` da própria pasta, daí o passo de cópia | Testes Vitest próprios para os gates: não reproduzem o critério de "barrada" do kit | Alta |

## 2. Decisões de maior custo de alteração

1. **Postgres por cópia e nomes derivados do ID** (T-02, T-11): mudar depois implica migrar volumes.
2. **Formato da lista final** dos gates (`G<n> arquivo`): o kit e o avaliador dependem dele.
3. **Localização das pastas novas de código** (`composition/`, `web/src/config/`): refatorações do Passo 9 dependem delas.

## 3. Decisões facilmente reversíveis

Portas (T-04), hook (T-09), watch (T-05), doctor (T-10), rigor de tipo por regra (T-07), fim de linha (T-12).

## 4. Hipóteses a verificar

| Hipótese | Onde se verifica |
|---|---|
| dependency-cruiser cobre todas as formas de import de tipo exigidas | TV-01..TV-03, Passo 8 |
| knip acusa dependência adicionada sem instalar | TV-04, Passo 8 |
| Tempos dos gates e do hook cabem nas metas propostas | TV-08, Passos 8 e 15 |
| `core.hooksPath` relativo vale para a worktree `copia-b` | CA-V7.4, Passo 9/16 |
| G1 e G3 passam hoje sobre o código original (não verificado no Passo 2) | Baseline, Passo 4 |
| A máquina do avaliador tem rede para npm, Docker Hub e engines do Prisma | PR-04, Passo 19 |

## 5. Limitações conhecidas

- `git commit --no-verify` não pode ser impedido localmente (documentado como proibido; o comando de gates continua sendo o juiz).
- Mover a pasta com a cópia no ar deixa a instância antiga órfã até ser derrubada pelo ID antigo.
- O comportamento em Windows nativo (sem WSL) não é suportado pelo brief; depende de Q-27.
- RG-06 depende de ocorrerem três erros reais de agentes; não há como planejá-los sem fabricá-los (R-36).
