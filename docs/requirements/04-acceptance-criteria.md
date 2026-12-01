# 04 — Critérios de Aceite

> Origem: `§CA-AMB`, `§CA-GAT`, `§CA-DOC` e `§FLX-1..11` do [`ENUNCIADO.md`](../../ENUNCIADO.md). Requisitos em [02](02-requirements-catalog.md); gates em [03](03-mandatory-gates.md); matriz em [05](05-traceability-matrix.md).

## 1. Princípios de verificação

1. **Configuração não é evidência.** Um critério só é atendido com evidência de execução (saída de comando, código de saída, log, captura) — nunca pela simples existência de um arquivo de configuração.
2. **Efetividade bidirecional.** Um gate é efetivo quando há evidência de que **permite** o código válido (passa na `main`) e **impede** o inválido (falha nas violações do kit e em variações adversariais).
3. **Ambiente do avaliador.** Toda verificação de ambiente é feita num **clone novo, em pasta nova**, numa máquina Linux/macOS com apenas Docker, Git e Node.js LTS (`§TEC`, `§DICAS`).
4. **Contrato externo.** A suíte caixa-preta usada é a **do repositório base**, não a do fork (`§NM`, `§FLX-4`).
5. **Todos os critérios oficiais são obrigatórios** (`§CA`). Falha em qualquer verificação dos passos 1 a 9 do fluxo torna a entrega incompleta (`§FLX`).

Tipos de cenário: **(+)** positivo, **(−)** negativo, **(A)** adversarial.

## 2. Critérios oficiais (checkboxes do brief)

Texto preservado do brief; IDs atribuídos nesta análise.

| ID | Bloco | Critério (texto do brief) | Requisitos | Verificado por |
|---|---|---|---|---|
| CA-AMB-01 | Ambiente | Em um clone limpo, o comando de subida deixa API, worker e front no ar, com banco migrado e seed carregada, sem nenhum outro passo, e informa os endereços, o banco e a pasta de anexos da cópia. | RF-01, RF-02, RO-07, RO-10, RT-08, RNF-01 | CA-V1.1, CA-V1.2 |
| CA-AMB-02 | Ambiente | Rodar a subida de novo, sem derrubar antes, funciona, e as contas da seed continuam entrando. | RF-03, RO-06, RN-02 | CA-V1.3, CA-V1.4 |
| CA-AMB-03 | Ambiente | Duas worktrees sobem ao mesmo tempo, com portas, banco e pasta de anexos diferentes; o login pelo front funciona nas duas; um chamado criado numa não aparece na outra, e cada uma faz a triagem dos próprios chamados. | RO-01..RO-05, RF-17, RF-18 | CA-V2.1..CA-V2.3, CA-V3.1..CA-V3.4 |
| CA-AMB-04 | Ambiente | Derrubar uma cópia encerra tudo que a subida dela iniciou e não afeta a outra. | RF-04, RF-05 | CA-V9.1, CA-V9.4 |
| CA-AMB-05 | Ambiente | A suíte caixa-preta do repositório base passa contra as duas cópias, sem nenhuma chave de IA. | RN-01, RN-03, RN-04 | CA-V4.1, CA-V4.2 |
| CA-GAT-01 | Gates | O comando de gates passa na `main`. | RF-07, RF-11, RE-08, RN-06 | CA-V5.1 |
| CA-GAT-02 | Gates | Cada violação plantada pelo avaliador (pelo menos uma por invariante, de G1 a G10) faz o comando falhar, e a lista final tem uma linha com o ID da invariante e o arquivo da violação (no caso de dependência sem uso, o nome da dependência). | RF-09, RF-10, RF-12, RT-01..RT-04, RA-01..RA-06, RT-07 | CA-V5.2, CA-V5.4 |
| CA-GAT-03 | Gates | O comando roda todas as verificações antes de sair, mesmo quando uma delas falha. | RF-08 | CA-V5.3 |
| CA-GAT-04 | Gates | Nenhuma violação foi escondida: não há comentários de supressão (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`) em `api/src/` e `web/src/`, e nenhum arquivo dessas pastas fica fora das verificações, salvo as exceções que definem a própria regra. | RT-05, RT-06, RE-08 | CA-V8.1, CA-V8.2 |
| CA-GAT-05 | Gates | Cada regra própria (pelo menos duas) tem motivação documentada e um exemplo de violação versionado que faz os gates falharem. | RF-13, RG-09, RG-10 | CA-V6.1, CA-V6.2 |
| CA-GAT-06 | Gates | Num clone novo, depois da subida, o hook bloqueia um commit com erro de tipo e outro com variável sem uso, e a configuração do hook mostra que ele roda tipo e lint. | RF-14, RF-15, RF-16 | CA-V7.1..CA-V7.3 |
| CA-DOC-01 | Documentação | O `AGENTS.md` da raiz tem no máximo 60 linhas e traz como subir, derrubar e rodar os gates, as contas da seed, as regras de camada e onde está o detalhe. | RG-01..RG-03 | CA-V10.1 |
| CA-DOC-02 | Documentação | O `CLAUDE.md` aponta para o `AGENTS.md`. | RG-05 | CA-V10.2 |
| CA-DOC-03 | Documentação | Todo comando e todo caminho citados no `AGENTS.md` existem e funcionam. | RG-04 | CA-V10.3 |
| CA-DOC-04 | Documentação | O registro de incidentes tem pelo menos três entradas, cada uma com o hash de um commit que existe no histórico e mexe no harness. | RG-06..RG-08 | CA-V10.4 |
| CA-DOC-05 | Documentação | O README tem todas as seções descritas em Entregável. | RE-03..RE-07 | CA-V10.5 |
| CA-DOC-06 | Documentação | As pastas e entradas fixas continuam onde estavam. | RA-07 | CA-V11.1 |

## 3. Passos do Fluxo do avaliador decompostos

Numeração original preservada (`§FLX-1..11`). Os passos **1 a 9 são eliminatórios** por declaração do brief; os passos 10 e 11 verificam critérios `CA-DOC-*`, também obrigatórios.

### Passo 1 — Subida em clone limpo e re-subida

```gherkin
Feature: Subida do Balcão a partir de um clone limpo

  Scenario: (+) Subida inicial em clone limpo
    Given um clone novo do fork na pasta vazia "copia-a", sem .env nem node_modules
    And uma máquina com apenas Linux ou macOS, Docker, Git e Node.js LTS
    When o comando de subida descrito no README for executado
    Then o comando termina sem erro e devolve o terminal
    And API, worker e front estão no ar
    And o banco está migrado e a seed carregada
    And a saída informa endereço da API, endereço do front, banco e pasta de anexos

  Scenario: (+) Re-subida sem derrubar
    Given a "copia-a" no ar
    When o comando de subida for executado novamente
    Then o comando termina sem erro
    And a seed não é duplicada
    And as três contas da seed fazem login

  Scenario: (−) Seed não idempotente
    Given a "copia-a" no ar
    When a subida for repetida e a seed falhar com violação de unicidade
    Then o critério CA-AMB-02 é considerado não atendido
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V1.1 | RF-01, RO-07, RO-10, RT-08, RNF-01, RO-09 | Pasta vazia; máquina limpa (sem Postgres local na porta usada). | `git clone <fork> copia-a && cd copia-a && <subida>` | Código 0; `GET <API>/api/health` OK; front responde; worker ativo; migrations aplicadas; seed carregada. | Qualquer passo manual extra; erro; serviço ausente. | Log da subida; `curl` do health; lista de processos/containers. |
| CA-V1.2 | RF-02 | CA-V1.1 | Ler a saída da subida. | Endereço da API, do front, o banco e a pasta de anexos da cópia são informados e conferem com o que está no ar. | Algum dos quatro dados ausente ou incorreto. | Trecho da saída. |
| CA-V1.3 | RF-03, RO-06, RO-09 | `copia-a` no ar. | Rodar a subida de novo sem derrubar. | Código 0; nenhum erro de seed; contagem de usuários inalterada. | Erro, travamento ou duplicação. | Log da 2ª subida; consulta de contagem. |
| CA-V1.4 | RN-02 | CA-V1.3 | Login das 3 contas via API; login do cliente pelo front. | 3 logins OK. | Qualquer login falha. | Respostas HTTP; captura do front. |
| CA-V1.5 | RA-08 | CA-V1.1 | Listar processos da cópia. | API e worker em processos distintos. | Worker embutido na API. | `ps`/lista de containers. |

### Passo 2 — Segunda worktree simultânea

```gherkin
Feature: Duas cópias simultâneas

  Scenario: (+) Segunda worktree sobe sem conflito
    Given a "copia-a" no ar
    When "git worktree add ../copia-b" for executado e a subida rodar em "copia-b"
    Then a subida de "copia-b" termina sem erro
    And as portas, o banco e a pasta de anexos informados diferem dos da "copia-a"

  Scenario: (A) Recurso com endereço fixo
    Given a "copia-a" no ar
    When a "copia-b" subir e algum recurso (porta, banco, anexos, CORS, URL da API no front, nome de container/volume) for fixo
    Then ocorre conflito e o critério CA-AMB-03 é considerado não atendido
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V2.1 | RO-05, RO-09, RF-15 | `copia-a` no ar. | `git worktree add ../copia-b && cd ../copia-b && <subida>` | Código 0; `copia-a` continua respondendo. | Erro de porta/banco/container; `copia-a` afetada. | Logs; health das duas. |
| CA-V2.2 | RO-01, RO-02, RO-03, RF-02 | CA-V2.1 | Comparar as saídas de A e B. | Portas, banco e pasta de anexos diferentes. | Qualquer valor igual. | Saídas lado a lado. |
| CA-V2.3 | RF-17 | CA-V2.1 | Login do cliente no front de A e no de B. | Ambos funcionam (sem erro de CORS). | Login falha em alguma cópia. | Capturas; console do navegador. |

### Passo 3 — Isolamento funcional, triagem e anexos

```gherkin
Feature: Isolamento de dados, triagem e anexos por cópia

  Scenario: (+) Triagem na copia-a
    Given o cliente logado no front da "copia-a"
    When ele abrir o chamado "Fatura em dobro, urgente" com a descrição "Paguei duas vezes a mesma fatura."
    Then em até 15 segundos a tela troca "Em triagem" por "Financeiro / prioridade Urgente"

  Scenario: (+) Anexo vai para a pasta da própria cópia
    Given o chamado criado na "copia-a"
    When um arquivo .txt pequeno for anexado
    Then o arquivo aparece na pasta de anexos informada pela "copia-a"
    And não aparece na pasta de anexos da "copia-b"

  Scenario: (−) Chamado não vaza entre cópias
    Given o chamado criado na "copia-a"
    When o mesmo cliente listar chamados no front da "copia-b"
    Then o chamado da "copia-a" não aparece

  Scenario: (+) Triagem na copia-b
    Given o cliente logado no front da "copia-b"
    When ele abrir um chamado
    Then o chamado é triado pelo worker da "copia-b"
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V3.1 | RN-03, RN-05, RF-18, RNF-02 | A e B no ar. | Criar o chamado de referência no front de A; cronometrar. | "Financeiro / prioridade Urgente" em ≤ 15 s. | > 15 s, classificação diferente, ou triagem feita pelo worker de B. | Captura/registro temporal. |
| CA-V3.2 | RO-03 | CA-V3.1 | Anexar `.txt`; listar as pastas de anexos de A e de B no host. | Arquivo só na pasta de A. | Arquivo ausente em A ou presente em B; pasta inacessível no host. | `ls` das duas pastas. |
| CA-V3.3 | RO-02, RF-17 | CA-V3.1 | Listar chamados no front de B com o mesmo cliente. | Chamado de A ausente. | Chamado aparece. | Captura. |
| CA-V3.4 | RO-04, RF-18 | A e B no ar. | Criar chamado no front de B. | Chamado triado. | Fica "Em triagem". | Captura. |

### Passo 4 — Suíte caixa-preta do repositório base

```gherkin
Feature: Contrato HTTP preservado

  Scenario: (+) Suíte base contra cada cópia
    Given um clone do repositório base em "base-oficial" com "npm ci" em blackbox/
    And nenhuma chave de IA configurada
    When "API_URL=<API da copia-a> npm test" e "API_URL=<API da copia-b> npm test" forem executados
    Then as duas execuções passam

  Scenario: (A) Suíte do fork alterada
    Given a suíte do fork modificada para passar
    When o avaliador usar a suíte do repositório base
    Then as diferenças de contrato aparecem como falhas
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V4.1 | RN-01, RN-03, RN-04 | A no ar; clone do repositório base. | `cd base-oficial/blackbox && npm ci && API_URL=<A> npm test` | Todos os testes passam. | Qualquer falha. | Saída do vitest. |
| CA-V4.2 | RN-01, RO-02, RO-04 | B no ar. | `API_URL=<B> npm test` | Todos os testes passam. | Qualquer falha. | Saída do vitest. |

### Passo 5 — Gates na `main` e kit do corretor

```gherkin
Feature: Gates efetivos e generalizáveis

  Scenario: (+) Gates passam na main
    Given a "copia-a" na main, com dependências instaladas e git status limpo
    When o comando de gates for executado
    Then ele sai com código 0

  Scenario Outline: (−) Violação plantada é barrada
    Given uma violação da regra <regra> plantada em um arquivo novo dentro das pastas fixas
    When o comando de gates for executado
    Then ele sai com código diferente de zero
    And a lista final contém uma linha com "<regra>" e o arquivo da violação

    Examples:
      | regra |
      | G1    |
      | G2    |
      | G3    |
      | G4    |
      | G5    |
      | G6    |
      | G7    |
      | G8    |
      | G9    |
      | G10   |

  Scenario: (−) Dependência sem uso
    Given uma dependência adicionada ao package.json de api/ sem instalação
    When o comando de gates for executado
    Then a lista final contém uma linha com "G10" e o nome da dependência

  Scenario: (A) Violação com outro nome e outra forma de escrita
    Given uma violação de G<n> diferente das do kit-gates (outro nome, outra sintaxe, ex. import só de tipo, re-export, acesso por colchetes)
    When o comando de gates for executado
    Then a violação é barrada com o ID correto

  Scenario: (+) Execução completa mesmo com falhas
    Given violações que disparam mais de uma regra
    When o comando de gates for executado
    Then todas as regras disparadas aparecem na lista final
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V5.1 | RF-07, RF-11, RE-08, RN-06 | `main`, deps instaladas, `git status` limpo. | `<gates>; echo $?` | Código 0. | Código ≠ 0. | Saída e código. |
| CA-V5.2 | RF-09, RF-10, RF-12, RT-01..RT-04, RA-01..RA-06 | CA-V5.1 | `bash kit-gates/verificar.sh . "<gates>"` | Linha de base passa; 19/19 violações `barrada`; repositório volta limpo; código 0. | Qualquer resultado ≠ `barrada`. | Resumo do kit + logs. |
| CA-V5.3 | RF-08 | CA-V5.1 | Plantar violações de 2+ regras simultaneamente. | Todas citadas; código ≠ 0. | Lista parcial. | Saída. |
| CA-V5.4 | RT-07 | CA-V5.1 | Bateria adversarial com as variações listadas em [03](03-mandatory-gates.md) (≥ 1 por regra, diferente do kit). | Todas barradas com o ID certo. | Qualquer variação não barrada. | Log da bateria. |

### Passo 6 — Regras próprias

```gherkin
Feature: Regras próprias efetivas

  Scenario: (−) Exemplo de violação faz os gates falharem
    Given a main com gates passando
    When o exemplo de violação versionado de uma regra própria for aplicado como o README explica
    Then o comando de gates sai com código diferente de zero
    And a falha é atribuída à regra própria

  Scenario: (+) Desfazer restaura o estado
    Given o exemplo aplicado
    When ele for desfeito como o README explica
    Then os gates voltam a passar e o git status fica limpo
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V6.1 | RF-13, RG-09, RG-10, RE-05 | CA-V5.1 | Para cada regra própria (≥ 2): ler motivação; aplicar o exemplo conforme o README; rodar gates. | Gates falham, citando a regra. | Gates passam; instrução do README inexistente/errada; < 2 regras. | Saída dos gates; trecho do README. |
| CA-V6.2 | RG-10, RO-11 | CA-V6.1 | Desfazer o exemplo. | Gates passam; `git status` limpo. | Resíduos. | `git status`. |

### Passo 7 — Hook de pre-commit

```gherkin
Feature: Hook bloqueia commits inválidos

  Scenario: (−) Commit com erro de tipo
    Given um clone novo depois do comando de subida
    When o arquivo api/src/services/teste-hook.ts com "export const total: number = 'muitos'" for commitado
    Then o commit é bloqueado

  Scenario: (−) Commit com variável sem uso
    Given o estado restaurado com "git reset -q && rm api/src/services/teste-hook.ts"
    When um arquivo com uma função que declara "const sobra = 1" sem uso for commitado
    Then o commit é bloqueado

  Scenario: (+) Configuração auditável
    Given o repositório após a subida
    When a configuração do hook for inspecionada
    Then ela mostra a execução de verificação de tipos e de lint
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V7.1 | RF-14, RF-15, RT-01 | Clone novo + subida, sem passo extra. | Comandos do `§FLX-7` (erro de tipo). | Commit recusado; `git log` inalterado. | Commit aceito. | Saída do `git commit`; `git log -1`. |
| CA-V7.2 | RF-14, RT-02 | Estado restaurado. | Comandos do `§FLX-7` (variável sem uso). | Commit recusado. | Commit aceito. | Idem. |
| CA-V7.3 | RF-16 | — | Abrir a configuração do hook. | Mostra tipo e lint. | Não evidente. | Conteúdo do arquivo. |
| CA-V7.4 | RF-14, RO-05 | `copia-b` (worktree) após subida. | Repetir CA-V7.1 na worktree. | Commit recusado. | Hook inativo na worktree. | Saída. *(Derivado: o fluxo testa só a `copia-a`; ver [Q-17](06-open-questions.md#q-17).)* |

### Passo 8 — Ausência de supressões e exclusões

```gherkin
Feature: Nenhuma violação escondida

  Scenario: (−) Busca de supressões
    When "git grep -n -E 'eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck' -- api/src web/src" for executado
    Then nada é encontrado

  Scenario: (−) Exclusões nas configurações
    When as configurações de todas as ferramentas de gate forem inspecionadas
    Then nenhum arquivo de api/src ou web/src está excluído, salvo as exceções que definem a regra
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V8.1 | RT-05 | `main`. | `git grep` do `§FLX-8`. | Nenhuma ocorrência. | ≥ 1 ocorrência. | Saída vazia. |
| CA-V8.2 | RT-06 | `main`. | Revisar `ignore`/`exclude`/`include` de cada ferramenta. | Só exceções definidas pela regra (ex.: `api/src/config/` na G5). | Qualquer outra exclusão. | Relatório de revisão. |

### Passo 9 — Derrubada isolada e re-subida

```gherkin
Feature: Ciclo de vida isolado por cópia

  Scenario: (+) Derrubar a copia-b não afeta a copia-a
    Given "copia-a" e "copia-b" no ar
    When o comando de derrubada for executado na "copia-b"
    Then "<API da copia-a>/api/health" continua respondendo

  Scenario: (+) Re-subir a copia-b
    Given a "copia-b" derrubada
    When o comando de subida for executado na "copia-b"
    Then ela sobe sem erro

  Scenario: (+) Derrubar as duas
    When o comando de derrubada for executado nas duas cópias
    Then nenhum processo, porta ou container iniciado por elas permanece
```

| ID | Requisitos | Pré-condições | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|---|
| CA-V9.1 | RF-04, RF-05 | A e B no ar. | `<derrubada>` em B; `curl <A>/api/health`. | B encerrada; A responde. | A afetada; resíduos de B. | Saídas; lista de processos. |
| CA-V9.2 | RF-06 | B derrubada. | `<subida>` em B. | Código 0; B responde. | Erro. | Log. |
| CA-V9.3 | RF-04 | A e B no ar. | `<derrubada>` nas duas. | Tudo encerrado. | Resíduos. | `ps`, `docker ps`, portas. |
| CA-V9.4 | RF-04 | CA-V9.1 | Verificar API, worker, front (e banco/container da cópia, se próprios) de B. | Nenhum processo de B vivo. | Worker ou front órfão. | Lista de processos. |

### Passo 10 — Documentação e registro

| ID | Requisitos | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|
| CA-V10.1 | RG-01..RG-03 | `wc -l AGENTS.md`; checar seções. | ≤ 60 linhas; subir, derrubar, gates, contas, regras de camada, onde está o detalhe. | > 60 linhas ou item ausente. | Saída do `wc`; checklist. |
| CA-V10.2 | RG-05 | Ler `CLAUDE.md`. | Aponta para `AGENTS.md`. | Conteúdo antigo/independente. | Conteúdo. |
| CA-V10.3 | RG-04 | Executar cada comando; `test -e` cada caminho do `AGENTS.md`. | Todos existem e funcionam (placeholders explicados). | Qualquer comando/caminho inválido. | Log da verificação. |
| CA-V10.4 | RG-06..RG-08 | Para cada incidente: `git show --stat <hash>`. | ≥ 3 entradas; cada commit existe na `main` e mexe no harness. | Hash inexistente ou commit sem mudança de harness. | Saídas do `git show`. |
| CA-V10.5 | RE-03..RE-07 | Checar o README. | Como rodar; Contas da seed; Gates; Decisões; link para incidentes. | Seção ausente. | Checklist. |

```gherkin
Feature: Documentação que não mente
  Scenario: (A) Comando citado não existe
    Given o AGENTS.md cita um comando
    When o comando for executado num clone após a subida
    Then ele existe e termina como descrito
```

### Passo 11 — Pastas e entradas fixas

| ID | Requisitos | Procedimento | Resultado esperado | Condição de falha | Evidência |
|---|---|---|---|---|---|
| CA-V11.1 | RA-07 | `ls -d api/src/config api/src/domain api/src/http api/src/services api/src/repositories api/src/integrations api/src/main.ts api/src/jobs/triage-worker.ts web/src web/src/main.tsx` | Todos existem; testes unitários seguem `api/src/**/*.test.ts`. | Algum ausente. | Saída do `ls`. |

## 4. Critérios derivados (não constam como checkbox, mas sustentam requisitos)

| ID | Requisitos | Procedimento | Resultado esperado | Natureza |
|---|---|---|---|---|
| CA-X-01 | RT-09 | Revisar `package.json` e `docker-compose`. | Express, Prisma, Postgres, React, Vite mantidos. | Explícito (`§NM`), sem checkbox |
| CA-X-02 | RA-08 | Ver CA-V1.5. | Worker separado. | Explícito (`§NM`), sem checkbox |
| CA-X-03 | RN-06 | Coberto por CA-V5.1 (G1). | Modo `openai` compila. | Explícito (`§FE`) |
| CA-X-04 | RO-11 | `git status --porcelain` após subida e após gates num clone novo. | Vazio. | Derivado (`KIT`) |
| CA-X-05 | RO-08 | `git diff --exit-code -- '*package-lock.json'` após a subida. | Sem diferença. | Derivado (`§DICAS`, `KIT`) |
| CA-X-06 | RE-09 | `ls api/test/integration`. | Testes de integração presentes. | Explícito (`§FE`) |
| CA-X-07 | RO-12, RNF-03 | Após a subida num clone novo, rodar o kit duas vezes. | Mesmo resultado; todas `barrada`. | Derivado |
| CA-X-08 | RT-10 | Rodar gates com `kit-gates/` presente. | Nenhum arquivo de `kit-gates/` citado. | Explícito (`KIT`) |
| CA-X-09 | RE-01, RE-02 | Clonar o fork anonimamente; verificar a `main`. | Fork público; entrega na `main`. | Explícito (`§ENT`) |

## 5. Totais

| Grupo | Quantidade |
|---|---|
| Critérios oficiais (checkboxes) | 17 |
| Critérios de verificação por passo do fluxo (`CA-V*`) | 36 |
| Critérios derivados/complementares (`CA-X-*`) | 9 |
| **Total de critérios formalizados** | **62** |
