# 02 — Atributos de Qualidade (Quality Attributes)

> Forças: [01](01-architecture-drivers.md). Cenários usados como critérios nos testes de [14](14-test-and-validation-strategy.md).
> **Metas numéricas**: o brief só fixa uma (triagem em até 15 s, RNF-02). Toda outra meta abaixo é **decisão arquitetural proposta (DAP)**, revisável, e não requisito.

## 1. Priorização

| Prioridade | Atributo | Por quê |
|---|---|---|
| 1 | Isolamento | Critério eliminatório (`§FLX-2/3/9`) e a "trava" principal do brief |
| 1 | Reprodutibilidade | Clone limpo, sem passos extras (`§FLX-1`) |
| 1 | Confiabilidade dos gates (sem falso negativo) | Kit do corretor com outras violações (`§FLX-5`) |
| 2 | Testabilidade / verificabilidade | "Configuração não é evidência" |
| 2 | Agent Experience | `AGENTS.md` enxuto, falhas acionáveis |
| 2 | Segurança operacional | Derrubada não pode afetar outra cópia; fork público |
| 3 | Manutenibilidade / extensibilidade | Regras próprias e evolução das regras |
| 3 | Performance das verificações | Hook e gates usados a cada commit |
| 3 | Observabilidade | Saber o estado da cópia e onde está o log |
| 3 | Usabilidade / Developer Experience | Humanos também operam |

## 2. Cenários mensuráveis

| ID | Atributo | Fonte | Estímulo | Ambiente | Artefato | Resposta | Medida |
|---|---|---|---|---|---|---|---|
| QA-01 | Isolamento | Agente | Sobe a 2ª cópia (`git worktree add` + subida) | 1ª cópia no ar | Infra operacional | As duas ficam no ar e independentes | Portas, banco, pasta de anexos, container, worker e projeto Compose diferentes nas duas saídas; chamado criado em A ausente em B; anexo só na pasta de A (CA-V2.2, CA-V3.2, CA-V3.3) |
| QA-02 | Isolamento | Agente | Derruba a cópia B | A e B no ar | Comando de derrubada | Só B para | `GET <A>/api/health` = 200 depois; nenhum PID/container/porta de B restante (CA-V9.1, CA-V9.4) |
| QA-03 | Isolamento | Agente | Sobe duas cópias em pastas **com o mesmo nome** em caminhos diferentes | Uma no ar | Identificação da instância | IDs distintos | IDs, projetos Compose e bancos diferentes |
| QA-04 | Reprodutibilidade | Avaliador | Clona em pasta vazia e roda a subida | Máquina com só Docker, Git e Node LTS | Subida | Tudo no ar sem outro passo | Código 0; health 200; front 200; worker vivo; 3 contas fazem login; `git status --porcelain` vazio; lockfiles sem diff (CA-V1.1, CA-X-04, CA-X-05) |
| QA-05 | Reprodutibilidade | Agente | Roda a subida de novo sem derrubar | Cópia no ar | Subida, seed | Termina sem erro, sem duplicar | Código 0; contagem de usuários da seed = 3; sem processo duplicado (mesmos PIDs ou substituição controlada) (CA-V1.3) |
| QA-06 | Confiabilidade | Avaliador | Planta violação nova (outro nome/sintaxe) de Gn | `main` verde | Comando de gates | Falha citando Gn e o arquivo | Linha `Gn <arquivo>` na lista final; código ≠ 0 (CA-V5.2, CA-V5.4) |
| QA-07 | Confiabilidade | Agente | Altera configuração de ferramenta e desliga regra sem querer | `main` verde | Configuração dos gates | Defeito detectado antes de chegar à `main` | Kit + bateria adversarial própria acusam `NÃO BARRADA`; teste de configuração falha |
| QA-08 | Confiabilidade | Ferramenta | Ferramenta ausente, quebra ou escopo vazio | Qualquer | Executor | Não vira sucesso | Status `ERRO` distinto de violação; código 2; mensagem com a ação |
| QA-09 | Testabilidade | Mantenedor | Quer provar que uma regra funciona | Qualquer | Regra/gate | Prova reproduzível | Exemplo versionado no formato do kit, aplicável e reversível, com resultado `barrada` |
| QA-10 | Agent Experience | Agente novo | Recebe uma tarefa | Sessão nova | `AGENTS.md` | Sabe subir, rodar gates e as regras de camada sem ler mais nada | `AGENTS.md` ≤ 60 linhas; 100% dos comandos/caminhos citados existem (CA-V10.3) |
| QA-11 | Agent Experience | Agente | Introduz violação | Desenvolvimento | Saída dos gates | Entende e corrige | Cada linha de violação tem ID + arquivo; bloco de diagnóstico tem linha/coluna e referência ao documento da regra (DAP) |
| QA-12 | Segurança operacional | Agente | Executa a derrubada | Outra cópia ativa | Derrubada | Não mata processos alheios | Derrubada só sinaliza PIDs registrados pela própria cópia e cuja linha de comando confere; nunca mata por porta |
| QA-13 | Segurança | Agente | Faz commit | Fork público | Repositório | Nada sensível versionado | `.balcao/`, `.env`, logs fora do Git; nenhum segredo real no repositório |
| QA-14 | Performance | Agente | `git commit` | Cópia instalada | Hook | Feedback rápido | DAP: perfil do hook ≤ 60 s numa máquina de desenvolvimento comum; medido no Passo 8 e registrado, não garantido |
| QA-15 | Performance | Agente | `npm run gates` | Cópia instalada | Executor | Feedback útil | DAP: ≤ 3 min; sem meta obrigatória (Q-23) |
| QA-16 | Observabilidade | Agente | Quer saber o estado da cópia | Qualquer | Comando de status | Estado real, não presumido | Status deriva de sondagem (PID vivo, health HTTP, container saudável), não só de arquivo |
| QA-17 | Manutenibilidade | Mantenedor | Adiciona regra própria `B<n>` | `main` verde | Registro de gates | Sem reescrever o executor | Alteração restrita a: configuração da ferramenta, 1 entrada no registro, 1 exemplo de violação, 1 documento |
| QA-18 | Preservação funcional | Avaliador | Roda a caixa-preta do repositório base | A e B no ar | API | Mesmo contrato | 51/51 casos passam nas duas cópias, sem chave de IA (CA-V4.1, CA-V4.2) |
| QA-19 | Preservação funcional | Avaliador | Cria "Fatura em dobro, urgente" | Front de A | Worker | Triagem | "Financeiro / prioridade Urgente" em ≤ 15 s (RNF-02, CA-V3.1) |
| QA-20 | Determinismo | Avaliador | Roda gates 2× no mesmo código | `main` | Executor | Mesmo resultado | Lista final idêntica (ordenada) e mesmo código de saída (RNF-03*) |

## 3. Atributos sem cenário próprio

- **Usabilidade/DX**: coberta por QA-10, QA-11 e pela saída da subida ([06 §2](06-operational-contracts.md)).
- **Extensibilidade**: QA-17 e [09 §9](09-gates-architecture.md).
- **Segurança**: proporcional ao escopo (ambiente local), ver [05 §8](05-operational-architecture.md).
