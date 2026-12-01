# 07 — Registro de Riscos

> Referências: [02](02-requirements-catalog.md) · [03](03-mandatory-gates.md) · [04](04-acceptance-criteria.md) · [06](06-open-questions.md)
>
> Probabilidade e impacto são **preliminares** (antes do diagnóstico do Passo 2). Escala: Baixa/Média/Alta. Exposição = combinação qualitativa. As mitigações são estratégias, não decisões de ferramenta.

| ID | Risco | Prob. | Impacto | Exposição | Requisitos afetados | Gatilho / sinal | Estratégia preliminar de mitigação |
|---|---|---|---|---|---|---|---|
| R-01 | **Isolamento insuficiente entre cópias**: sobra algum endereço fixo (porta, CORS, URL da API no front, pasta de anexos, nome de container/volume/rede, nome do banco). | Alta | Alto | **Crítica** | RO-01..RO-05, RF-17, RF-18 | Erro de porta, CORS, chamado vazando entre cópias. | Inventariar todos os endereços fixos no Passo 2 (pista 1: "dos dois lados"); testar sempre com duas worktrees simultâneas (CA-V2.*, CA-V3.*). |
| R-02 | **Dependência de configuração local não versionada** (`.env`, `node_modules`, Postgres local, ferramentas globais). | Média | Alto | Alta | RF-01, RO-07, RNF-01, RT-08 | "Funciona na minha máquina". | Validar sempre em clone novo em pasta nova (REC-01, CA-V1.1); nenhuma ferramenta fora de Docker/Git/Node no host. |
| R-03 | **Gates que só detectam as violações conhecidas do kit**. | Alta | Alto | **Crítica** | RT-07, RF-12 | Kit 100% verde, mas variações passam. | Bateria adversarial própria (REC-05, CA-V5.4), com variações de nome, sintaxe e local (ver [03](03-mandatory-gates.md)). |
| R-04 | **Regra silenciosamente desabilitada** (opção errada, warning não tratado como falha, `include`/`exclude` incompleto, padrão de arquivo que não cobre `.tsx`/subpastas). | Média | Alto | Alta | RT-01..RT-04, RA-01..RA-06, RT-06 | Gates continuam verdes após mudança de configuração. | Rodar o kit a cada mudança de configuração (REC-03); tratar warning como falha em G2; revisar cobertura de arquivos (CA-V8.2). |
| R-05 | **Falsos positivos** (principalmente G10: entradas, configs, tipos ambientes) levando à tentação de excluir arquivos. | Média | Médio | Média | RT-04, RT-06 | Gate acusa arquivo legítimo. | Definir entradas a partir do diagnóstico ([Q-06](06-open-questions.md#q-06)); corrigir a configuração de entradas, nunca excluir arquivos de `api/src`/`web/src`. |
| R-06 | **Falsos negativos em imports só de tipo** (G6, G8; e possivelmente G4, G7, G9). | Alta | Alto | **Crítica** | RA-01, RA-03..RA-06 | `import type` passa despercebido. | Testar explicitamente `import type` e `import { type X }` por regra (T9, REC-10). |
| R-07 | **Ciclos e arquivos órfãos não analisados**: ferramenta que parte só das entradas não vê arquivos não importados (as violações do kit são órfãs). | Média | Alto | Alta | RA-06, RT-01, RT-02 | Kit `G09`/`G01` não barrados. | Garantir que cada verificação cubra todos os arquivos das pastas, não só os alcançáveis. |
| R-08 | **Regressão funcional** durante a refatoração (G4/G6 mexem em boa parte da API). | Alta | Alto | **Crítica** | RN-01, RN-04, RE-08 | Suíte caixa-preta falha; status/corpos diferentes. | Suíte caixa-preta **do repositório base** como cinto de segurança após cada refatoração; mudanças pequenas e verificadas. |
| R-09 | **Interpretação incorreta do brief** (escopos de G1/G2/G10, 9 × 11 passos, imports de tipo). | Média | Alto | Alta | Vários | Divergência com o avaliador. | Registro em [06](06-open-questions.md); escolher a interpretação mais estrita quando a dúvida afetar a avaliação. |
| R-10 | **Instruções insuficientes ou desatualizadas para agentes** (`AGENTS.md` > 60 linhas, comando citado que não existe, sessão aberta com a versão antiga). | Média | Médio | Média | RG-01..RG-05 | Agente executa comando inexistente. | Verificação mecânica de comandos/caminhos (CA-V10.3); nova sessão após trocar instruções (REC-02). |
| R-11 | **Hashes de incidentes inválidos** (history rewrite, squash, commit que não mexe no harness). | Média | Alto | Alta | RG-07, RG-08 | `git show` falha ou mostra mudança fora do harness. | REC-07; registrar o incidente no mesmo fluxo em que o commit é feito (REC-08); verificar com `git show --stat` antes da entrega. |
| R-12 | **Ausência de evidências de conformidade** (configuração tratada como prova). | Média | Médio | Média | Todos os CA | Critério marcado sem log/saída. | Exigir evidência por critério ([04 §1](04-acceptance-criteria.md#1-princípios-de-verificação)). |
| R-13 | **Incompatibilidade com os critérios oficiais** (suíte base diferente da local; fluxo executado de forma diferente). | Baixa | Alto | Média | RN-01, todos os CA-V | Suíte base falha e a local passa. | Executar o fluxo do avaliador **literalmente**, com a suíte clonada do repositório base (PR-01). |
| R-14 | **Seed não idempotente** quebrando a re-subida. | Alta (confirmado no README atual) | Alto | **Crítica** | RF-03, RO-06 | "Unique constraint failed". | Rodar a subida duas vezes seguidas em todo teste (pista 3, REC-09). |
| R-15 | **Fim de linha CRLF / desenvolvimento no Windows**: scripts com CRLF falham no Bash; `git status` aparece sujo em Git sem `autocrlf`. | Alta (observado) | Alto | **Crítica** | RT-08, RO-11 | `$'\r': command not found`; kit recusa rodar. | REC-01 (WSL/Linux), DP-09 (política de fim de linha), validação num clone Linux. |
| R-16 | **Derrubada afeta a outra cópia** (Postgres compartilhado, nome de projeto Docker igual entre worktrees, volume comum). | Média | Alto | Alta | RF-04, RF-05 | `copia-a` para de responder ao derrubar `copia-b`. | Resolver [Q-02](06-open-questions.md#q-02) em DP-01; testar CA-V9.1. |
| R-17 | **Lockfile reescrito** pela instalação (versão do npm). | Alta | Médio | Alta | RO-08, RO-11 | `git status` mostra `package-lock.json` modificado. | Instalação que respeita o lockfile (`§DICAS`); CA-X-05. |
| R-18 | **Artefatos gerados não ignorados** (logs, PIDs, `.env` por cópia, uploads, caches) sujando o `git status`. | Média | Médio | Média | RO-11 | Kit recusa rodar; commits acidentais. | CA-X-04 após subida e gates. |
| R-19 | **Hook inativo** num clone novo ou numa worktree. | Média | Alto | Alta | RF-14, RF-15 | Commit inválido aceito. | Ativação feita pela subida; testar em clone novo e em worktree (CA-V7.1, CA-V7.4). |
| R-20 | **Esforço acima do previsto** (5–8 h de referência) pela extensão da refatoração. | Média | Médio | Média | RE-08 | Gates com centenas de violações. | Deixar os gates guiarem a correção (pista 4); priorizar critérios eliminatórios (passos 1–9). |
| R-21 | **Processos órfãos ou duplicados** (worker/front que sobrevivem à derrubada ou duplicam na re-subida). | Média | Alto | Alta | RF-03, RF-04, RO-04 | Dois workers no mesmo banco; porta ocupada após derrubar. | Registro dos processos iniciados por cópia; CA-V9.4 e CA-V1.3. |
| R-22 | **Conflito com serviços existentes na máquina do avaliador** (ex.: Postgres local, porta comum ocupada). | Média | Médio | Média | RO-01, RF-01 | Subida falha por porta ocupada. | Não depender de portas fixas; informar falhas com mensagem clara. |
| R-23 | **Triagem acima de 15 s** (intervalo do worker, arranque lento). | Baixa | Médio | Baixa | RNF-02, RN-05 | Chamado continua "Em triagem". | Medir no CA-V3.1; não alterar comportamento da classificação. |

## Resumo

| Exposição | Quantidade | Riscos |
|---|---|---|
| Crítica | 6 | R-01, R-03, R-06, R-08, R-14, R-15 |
| Alta | 9 | R-02, R-04, R-07, R-09, R-11, R-16, R-17, R-19, R-21 |
| Média | 7 | R-05, R-10, R-12, R-13, R-18, R-20, R-22 |
| Baixa | 1 | R-23 |
| **Total** | **23** | |
