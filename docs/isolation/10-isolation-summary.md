# 10 — Resumo do Isolamento entre Cópias

> Passo 6 · 2026-12-02. Implementação: [01](01-isolation-implementation.md). Validação: [07](07-isolation-validation.md). Evidências: [09](09-isolation-evidence.md).

## 1. Resumo

Cada cópia do repositório (clone, worktree ou pasta copiada) passa a ter uma **identidade própria derivada do caminho real da pasta** e, a partir dela, os seus próprios recursos: portas, projeto Compose (container, rede e volume), banco e banco de testes, `api/.env`, origem CORS, segredo JWT de desenvolvimento, pasta de anexos, processos (API, worker e front), logs e estado em `.balcao/`. Os comandos continuam os mesmos (`npm run up`, `npm run down`, `npm run status`) e não exigem nenhuma configuração manual para a segunda cópia.

Não existe coordenador global: cópias diferentes nunca esperam umas pelas outras. A única trava é local a cada cópia. A única colisão possível entre cópias (portas) é evitada por sequências de portas diferentes por cópia e tratada no uso, com realocação limitada a 3 tentativas.

A validação usou até quatro cópias reais no mesmo host (A clone, B worktree de A, C com o mesmo nome de pasta de A em outro diretório com espaço no caminho, D cópia de A com `cp -a`), com até três no ar ao mesmo tempo. Resultado: **26 cenários, 25 aprovados, 1 não aplicável (mensageria inexistente), 0 reprovados**; regressão do Passo 5 sem regressões ([07](07-isolation-validation.md)).

## 2. Decisões

| ADR | Situação no Passo 6 |
|---|---|
| [ADR-002](../architecture/adr/ADR-002-identificacao-das-instancias.md) Identidade por caminho | Implementada como decidida (`slug-hash8`, `BALCAO_INSTANCE` como sobrescrita) |
| [ADR-003](../architecture/adr/ADR-003-gerenciamento-de-portas.md) Portas | **Ajustada**: sequência determinística por cópia na faixa 20000–32767 no lugar da porta 0 do SO (fora das faixas efêmeras do Linux e do Windows) |
| [ADR-004](../architecture/adr/ADR-004-persistencia-e-recursos-por-copia.md) Um Postgres por cópia | Implementada; rótulo `dev.balcao.instance` no container e no volume |
| [ADR-005](../architecture/adr/ADR-005-gestao-de-processos.md) Processos | Implementada; propriedade endurecida (binário dentro de `<raiz>/`) |
| [ADR-006](../architecture/adr/ADR-006-configuracao-gerada-e-ligacao-front-api.md) Configuração gerada | Implementada; **nova decisão**: `JWT_SECRET` por cópia (`dev-secret-<id>`), preservando o valor definido pelo usuário |

Decisões tomadas sem determinação direta no brief: faixa de portas (Q-45), segredo JWT por cópia (Q-44), um Postgres por cópia em vez de bancos no mesmo servidor (ADR-004, já no Passo 3).

## 3. Definition of Done — respostas

| # | Pergunta | Resposta | Prova |
|---|---|---|---|
| 1 | Como cada cópia é identificada? | `id = slug(nome da pasta)-sha256(realpath da raiz)[0..8]`, calculado só em `lib/instance.mjs` (`resolveIdentity`); sobrescrita por `BALCAO_INSTANCE` | [02 §1](02-instance-identity.md), ISO-001 |
| 2 | Como colisões de identidade são evitadas ou tratadas? | O hash do caminho separa pastas de mesmo nome; um projeto Compose `balcao-<id>` de outra raiz (rótulo `working_dir`) faz a subida parar com código 2 | [02 §2](02-instance-identity.md), ISO-002, ISO-022 |
| 3 | Como as configurações são associadas às instâncias? | `api/.env` da cópia com chaves gerenciadas (banco, porta, CORS, anexos, JWT) geradas de `instance.json`; `.env` de outra cópia é regravado | [01 §4](01-isolation-implementation.md), ISO-005, ISO-019 |
| 4 | Como as portas são atribuídas? | Variável `BALCAO_*_PORT` > porta gravada da cópia > primeira livre da sequência da cópia | [04 §2](04-network-and-port-management.md), ISO-005 |
| 5 | Como conflitos de portas são tratados? | Gravada ocupada → próxima livre; ocupada entre verificar e usar → detectada no uso (`EADDRINUSE`, Vite, Compose) e realocada (≤ 3); explícita ocupada → código 1; nada é encerrado | ISO-018 (a, b, c) |
| 6 | Como os recursos de infraestrutura são identificados? | Projeto `balcao-<id>` com `-p` em todo comando; rótulos `com.docker.compose.project.working_dir` e `dev.balcao.instance` | ISO-006 |
| 7 | Como as redes são isoladas? | Rede `balcao-<id>_default` por projeto; nenhuma rede externa; o Postgres só publica em `127.0.0.1` | ISO-006, ISO-005 |
| 8 | Como a persistência é isolada? | Um container Postgres e um volume por cópia, banco `balcao_<slug>_<hash>` e `_test` | ISO-006, ISO-008 |
| 9 | Como migrations e seeds usam o destino correto? | `DATABASE_URL` da cópia aplicada explicitamente ao processo; `assertTarget` confere host e porta antes de migrar | ISO-008 |
| 10 | Como a independência dos dados foi comprovada? | Chamados criados em A e em B pela API; cada um ausente na outra cópia (lista, id e consulta direta ao banco); alteração em A sem efeito em B | ISO-007 |
| 11 | Como a mensageria é isolada? | Não existe mensageria (nenhum broker); a "fila" é a tabela `Ticket` do banco da cópia | ISO-009 (N/A com evidência) |
| 12 | Como os workers identificam seus recursos? | Iniciados com `cwd` e `.env` da cópia; só conhecem o banco de `DATABASE_URL`; log em `.balcao/logs/worker.log` | [05 §3](05-data-and-worker-isolation.md) |
| 13 | Como se comprovou que tarefas não são processadas pela instância errada? | Com o worker de B parado, um chamado de B ficou pendente por 4 ciclos enquanto o worker de A estava no ar; voltou a ser triado só quando o worker de B foi reiniciado | ISO-010 |
| 14 | Como cada frontend encontra seu backend? | `VITE_API_URL` injetada no processo do Vite; CORS da API só aceita o front da cópia; a subida confere o CORS antes de READY | ISO-011 |
| 15 | Como interferências entre sessões são prevenidas? | `localStorage` é por origem (porta); nenhum cookie; segredo JWT por cópia (token de A recusado em B) | ISO-012 |
| 16 | Como os processos locais são identificados? | Registro em `.balcao/run/<svc>.json`; propriedade = PID vivo + líder do grupo + linha de comando registrada + binário dentro de `<raiz>/` | [05 §3](05-data-and-worker-isolation.md), ISO-019 |
| 17 | Como os arquivos de estado são gerenciados? | `.balcao/` por cópia, ignorado pelo Git, escrita atômica sob a trava; estado corrompido é guardado e regenerado; estado de outra raiz é descartado | [06 §4](06-instance-lifecycle.md), ISO-019 |
| 18 | Como inicializações concorrentes são tratadas? | Cópias diferentes: sem disputa (nomes por id, portas por sequência). Mesma cópia: trava `.balcao/lock`, a segunda sai com código 2 | ISO-004, ISO-004b, ISO-004c |
| 19 | Como falhas parciais são recuperadas? | Rollback dos processos iniciados na execução, `state=failed`; a próxima subida reconcilia | ISO-020, ISO-019 |
| 20 | Como uma cópia é encerrada sem afetar outra? | `down` só sinaliza processos validados da cópia e só derruba projetos Compose cujo `working_dir` é a raiz da cópia | ISO-015, ISO-016, ISO-021, ISO-022 |
| 21 | Como os recursos persistentes são preservados? | `down` mantém o volume e `.balcao/uploads`; `--purge` apaga só o volume com o rótulo da instância | ISO-015, ISO-017 |
| 22 | Como a criação de novas cópias é suportada? | Clonar, criar worktree ou copiar a pasta e rodar `npm run up`; nenhum passo manual | ISO-022, ISO-019 (cópia D) |
| 23 | Quais recursos são compartilhados intencionalmente? | Docker Engine, imagem `postgres:16`, caches npm/Prisma, objetos Git das worktrees, credencial pública `balcao/balcao`, configuração da OpenAI (desligada) | [03 §3](03-resource-isolation-matrix.md) |
| 24 | Quais evidências demonstram a independência operacional? | Os 26 cenários com logs, capturas e `resultados.json` | [09](09-isolation-evidence.md) |
| 25 | Como o isolamento será usado pelos gates futuros? | Contrato da §5 abaixo | §5 |
| 26 | Quais riscos e limitações permanecem? | §6 abaixo | §6 |

## 4. Ocorrências e aprendizados

| ID | Contexto | Observado | Causa | Detecção | Correção | Evidência | Prevenção |
|---|---|---|---|---|---|---|---|
| OC-P6-01 | ISO-018 (b) seguido de (c), rodada 1 | A porta definida por `BALCAO_WEB_PORT` em (b) ficou gravada e voltou a ser usada sem a variável | `instance.json` não guardava a origem da porta | Leitura do log de (c) na rodada 1 | `portSource` gravado em `instance.json`; porta de origem "variável" não é reaproveitada (R-58) | Rodada 1 (`evidencias/rodada-1/`) | Teste da sequência (b)→(c) |
| OC-P6-02 | Revisão do código de propriedade | `/x/copia` aceitaria um processo de `/x/copia-2` | Comparação por prefixo de texto | Revisão técnica | Exigido `<raiz>` + separador | Código (`processes.mjs`) | Regra para o Passo 7: comparar caminhos sempre com separador |
| OC-P6-03 | ISO-007, rodada 1 | `fetch failed` (`UND_ERR_SOCKET`) e falha em cascata de 6 cenários | Corrida de keep-alive do cliente HTTP do Node no teste (não do produto) | Rodada 1 com 19/26 | Uma nova tentativa só para erro de transporte, registrada no resultado | `resultados.json` → `transportRetries` (1 na rodada final) | Executor de gates deve distinguir erro de transporte de falha de verificação |
| OC-P6-04 | ISO-018 (c), rodada 2 | O cenário passou sem que a corrida acontecesse | Depois do OC-P6-01, o teste lia a porta antes da subida (porta antiga de (b)) e conferia a palavra "corrida", que também aparece na linha `[TESTE]` | Revisão dos logs da rodada 2 | Porta lida dentro da janela de corrida; asserção pela mensagem exata da realocação | Rodada final, `028-A-up-async.log`: `[PORTAS] web: 20438 -> 21643 (tomada entre a alocação e o uso (corrida))` | Asserções de teste devem conferir a mensagem específica e o efeito, nunca uma palavra genérica |
| OC-P6-05 | Análise de sessões (preparação do ISO-012) | Um token de admin emitido pela API de A era aceito pela API de B | `JWT_SECRET` comum + `requireAuth` não confere se o usuário existe | Teste manual antes da implementação | `JWT_SECRET` por cópia (R-56, Q-44) | ISO-012 (`tokenAEmBRecusado`) | Checar segredos compartilhados no inventário de recursos |

## 5. Contrato para o Passo 7 (executor central de gates)

O executor **não foi implementado** (nem G1–G10, nem gates próprios). O que ele deve respeitar:

| Tema | Contrato |
|---|---|
| Raiz e identidade | Resolver a raiz pelo caminho do próprio script (`realpath`) e conferir com `git rev-parse --show-toplevel`; obter a identidade só por `resolveIdentity()` de `harness/env/lib/instance.mjs`, nunca recalcular |
| Execução por cópia | Todo comando roda com `cwd` dentro da raiz da cópia; nada usa caminho absoluto fixo nem porta fixa |
| Dependências | `node_modules` da própria cópia (instalados por `npm run up` com `npm ci`); ferramentas de verificação existentes: `tsc --noEmit` (api, web), `vitest` (api), `prisma validate`, `vite build` |
| Configuração | Ler `api/.env` e `.balcao/instance.json` da cópia; nunca gravar chaves gerenciadas |
| Banco | Testes de integração usam `DATABASE_URL_TEST` (`<banco>_test` no Postgres da cópia) |
| Artefatos | Gerar em diretório por execução (`mkdtemp`) ou em pasta ignorada da própria cópia; nunca em `/tmp/<nome fixo>` |
| Caches | Caches de ferramentas dentro da cópia (ex.: `tsbuildinfo` em pasta ignorada); caches globais só os endereçados por conteúdo (npm) |
| Estado e trava | Não usar `.balcao/lock` (é da subida e da derrubada); se precisar de trava, uma própria, local e com detecção de dono morto |
| Códigos de saída | 0 sucesso, 1 falha de verificação, 2 pré-condição (como `up`/`down`/`status`); propagar o código de cada ferramenta sem mascarar |
| Diagnóstico | Mensagens com o prefixo da cópia/instância; logs da execução por cópia |
| Limitação conhecida | O kit (`kit-gates/verificar.sh`) exige `git status` limpo e um comando de gates; ainda não há comando (kit roda com `true`, 0/19 barradas, igual ao Passo 5) |
| Independência | Prova de que verificações de uma cópia não afetam a outra: ISO-014 (erro de tipo temporário só em A). A independência dos gates em si fica para os Passos 8, 11 e 15 |

## 6. Limitações e riscos que permanecem

- **Windows/WSL do Igor não validado** (Q-27, Q-41): tudo foi executado em Linux (container de desenvolvimento). R-59: com Docker Desktop, portas publicadas no Windows não aparecem no teste de porta do Linux; a colisão é tratada no `compose up`, mas isso não foi observado no ambiente real.
- Mover a pasta de uma cópia sem `npm run down` deixa o container antigo órfão; ele é **listado** (com o comando de remoção) e nunca removido automaticamente.
- A primeira subida do Passo 6 muda o `JWT_SECRET` padrão: tokens emitidos antes deixam de valer (basta entrar de novo).
- As portas deixaram de ser 4000/5173/5432 (Q-45); quem precisar delas usa `BALCAO_*_PORT`.
- Questões para a validação adversarial do Passo 16: cópia criada por link simbólico de diretório inteiro, raiz em sistema de arquivos sem distinção de caixa, `BALCAO_INSTANCE` igual em duas pastas (barrado pelo rótulo `working_dir`, código 2), muitas cópias simultâneas (R-57).

## 7. Validação adversarial (Passo 16, 2026-12-03)

As questões deixadas acima para o Passo 16 foram exercitadas em [isolation-validation](../isolation-validation/README.md): link simbólico de diretório (IDN-001), `BALCAO_INSTANCE` igual em duas pastas (IDN-002, recusa com código 2), três cópias ao mesmo tempo (CON-001). Duas deficiências reais foram encontradas e corrigidas: readiness aceitando a resposta de outro processo na porta (INC-013) e trava atribuída a comando de outra cópia com caminho prefixo (INC-014). A raiz sem distinção de caixa e o Windows/WSL continuam sem execução real (ENV-001/002).
