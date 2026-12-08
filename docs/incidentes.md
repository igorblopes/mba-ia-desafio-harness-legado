# Registro de incidentes

> Registro central do Balcão (pedido no `ENUNCIADO.md`, seção "4. Registro de incidentes"). Cada entrada abaixo diz **o que aconteceu**, **qual mudança no harness impede a repetição** e o **hash do commit** dessa mudança (`git show --stat <hash>`). O detalhe de cada incidente (causa, barreiras, evidências, validação) está em `docs/incidentes/INC-NNN.md`. Corte original: 2026-12-02, sobre `7e65e4c`; tabela e entradas atualizadas até o Passo 18 (2026-12-03, sobre `11c9c48`); INC-010 e INC-016 revistos na auditoria final (Passo 20, 2026-12-08, sobre `ee01c50`).

## 1. Para que serve

Agentes erram. Este registro guarda os erros **reais** que importaram e, principalmente, o que mudou no harness (gate, hook, script, teste ou documento para agentes) para que não se repitam. Violações herdadas do repositório original estão em [discovery/11](discovery/11-existing-violations.md); violações plantadas de propósito (kit, cenários negativos, `harness/violacoes/`) **não** são incidentes.

## 2. Como registrar

1. Veja se a ocorrência é incidente: [processo §1–§2](incidentes/processo.md#1-o-que-é-incidente). Falha esperada pega na hora por um gate não entra.
2. Guarde a evidência (comando, revisão, saída mínima, sem segredos): [processo §8](incidentes/processo.md#8-evidências).
3. Copie o [modelo](incidentes/modelo.md) para `docs/incidentes/INC-NNN.md` (próximo número da tabela abaixo) e acrescente a linha na tabela.
4. Triagem, causa e barreiras: [processo §7, §9](incidentes/processo.md#7-triagem).
5. Ações em [incidentes/acoes.md](incidentes/acoes.md); a prevenção vai num commit e o hash entra aqui num commit seguinte.
6. Só encerre com evidência: [processo §11](incidentes/processo.md#11-validação-e-encerramento).

## 3. Incidentes registrados

Todos os registros de INC-001 a INC-009 são **retrospectivos** (formalizados no Passo 13 a partir das ocorrências `OC-P*` anotadas nos relatórios da época). Datas de ocorrência são janelas entre commits; as horas não foram registradas.

| ID | Título | Categoria | Severidade | Status | Prevenção (commit) |
|---|---|---|---|---|---|
| [INC-001](incidentes/INC-001.md) | Segredo de sessão igual em todas as cópias | ISOLATION | SEV-3 | CLOSED | `d4a5205` |
| [INC-002](incidentes/INC-002.md) | Teste de corrida de portas aprovado sem corrida | TESTING | SEV-3 | CLOSED | `d4a5205` |
| [INC-003](incidentes/INC-003.md) | `exclude` do dependency-cruiser cegou a G4 | ENFORCEMENT | SEV-2 | CLOSED | `282a4bf` |
| [INC-004](incidentes/INC-004.md) | Cenário de validação de gate inócuo | TESTING | SEV-4 | CLOSED | `282a4bf` |
| [INC-005](incidentes/INC-005.md) | `npm uninstall` reescreveu o lockfile | DEPENDENCY | SEV-4 | RESOLVED | `7e65e4c` |
| [INC-006](incidentes/INC-006.md) | Testes do harness acoplados ao texto do código (reincidente) | TESTING | SEV-3 | ACTIONS DEFINED | pendente (ACT-011) |
| [INC-007](incidentes/INC-007.md) | Resumo do executor com `FAIL` sem violação (reincidente) | TOOLING | SEV-4 | CLOSED | `9966cfd` |
| [INC-008](incidentes/INC-008.md) | `npx vitest` na raiz apagou a seed da cópia | TESTING | SEV-3 | RESOLVED | `7e65e4c` |
| [INC-009](incidentes/INC-009.md) | `CLAUDE.md` "só aponta" não carregaria o `AGENTS.md` | CONTEXT | SEV-3 | CLOSED | `7e65e4c` |
| [INC-010](incidentes/INC-010.md) | Hook versionado sem bit de execução: ignorado no Linux/macOS | ENFORCEMENT | **SEV-1** | RESOLVED | `98bd64f` |
| [INC-011](incidentes/INC-011.md) | Gates cegos a JS, `.d.ts` próprios, pastas novas e tags do knip | ENFORCEMENT | SEV-2 | CLOSED | `c9387aa` |
| [INC-012](incidentes/INC-012.md) | Catálogo aceitava remover unidade obrigatória (G1 sem o front) | ENFORCEMENT | SEV-2 | CLOSED | `c9387aa` |
| [INC-013](incidentes/INC-013.md) | Subida anunciava READY com o front (ou a API) de outro processo na porta | ISOLATION | SEV-3 | CLOSED | `c77b700` |
| [INC-014](incidentes/INC-014.md) | Trava da cópia atribuída a um comando de outra cópia (prefixo de caminho) | ISOLATION | SEV-4 | CLOSED | `c77b700` |
| [INC-015](incidentes/INC-015.md) | Cenário de artefatos do isolamento reprovava por pasta deixada pela subida manual documentada | TESTING | SEV-4 | CLOSED | `11c9c48` |
| [INC-016](incidentes/INC-016.md) | Cenário de estatísticas da regressão reprovava com chamado pendente de triagem | TESTING | SEV-4 | RESOLVED | `ee01c50` |

## 4. Entradas (o que aconteceu → o que impede a repetição → commit)

**INC-001 — Segredo de sessão igual em todas as cópias.** A subida gravava o `JWT_SECRET` do modelo em toda cópia; um token de admin da cópia A era aceito pela API da cópia B. **Mudança no harness:** a subida passou a gerar o segredo por cópia (`harness/env/lib/envfile.mjs`) e o teste de isolamento ISO-012 prova que o token de A é recusado em B (`harness/env/tests/isolation.mjs`). **Commit:** `d4a5205`.

**INC-002 — Teste de corrida aprovado sem corrida.** O cenário ISO-018 (c) aprovou porque lia a porta antes da subida e procurava uma palavra que o próprio teste imprimia. **Mudança no harness:** o cenário lê a porta dentro da janela de corrida e confere a mensagem exata da realocação (`harness/env/tests/isolation.mjs`). **Commit:** `d4a5205`.

**INC-003 — `exclude` cegou a G4.** A opção `options.exclude` de `node_modules` no dependency-cruiser apagava as arestas para `@prisma/client`: a G4 aprovava qualquer rota que importasse o Prisma. **Mudança no harness:** o controle de integridade `config-depcruise` devolve `ERROR` para `exclude` e opções parecidas, há um canário por regra e o cenário G4-ERR-002 planta a opção (`harness/gates/checks/config-integrity.mjs`, `harness/gates/tests/mandatory/scenarios.mjs`). **Commit:** `282a4bf`.

**INC-004 — Cenário de validação inócuo.** A edição do cenário G4-ERR-001 caiu num comentário e não alterou a configuração; o cenário testava outra coisa. **Mudança no harness:** todo cenário falha se a edição planejada não muda o arquivo (`harness/gates/tests/mandatory.test.mjs`). A guarda pegou uma edição inócua real no Passo 11. **Commit:** `282a4bf`.

**INC-005 — Lockfile reescrito.** `npm uninstall lodash` acrescentou 35 `"peer": true` sem relação ao `package-lock.json`; a revisão do diff pegou antes do commit. **Mudança no harness:** documentação para agentes — `AGENTS.md` proíbe `npm install`/`update` sem pedido e manda instalar com `npm ci`; `docs/context/operacao.md §4` e o antipadrão AP-13. **Commit:** `7e65e4c`.

**INC-006 — Testes do harness acoplados ao texto do código.** Refatorações corretas quebraram 4 testes no Passo 9 e, de novo, o ISO-009 no Passo 11, porque eles conferiam texto e caminho em vez de comportamento. Testes corrigidos em `b4a85c6` e `9966cfd`. **Mudança preventiva:** ainda não feita (ACT-011, Passo 15/17); por isso o incidente segue aberto.

**INC-007 — Resumo com `FAIL` sem violação.** Uma regra sem achados aparecia `FAIL` quando outra regra da mesma ferramenta reprovava; notado no Passo 9, adiado, e quebrou cenários no Passo 11. **Mudança no harness:** estado calculado por regra (`harness/gates/lib/results.mjs`, DEC-P11-01) com o teste EXEC-032. **Commit:** `9966cfd`.

**INC-008 — `npx vitest` na raiz apagou a seed.** Para rodar a caixa-preta, um agente executou `npx vitest run` na raiz da cópia; os testes de integração da API rodaram contra o banco principal e apagaram os usuários da seed (27 falhas falsas depois). **Mudança no harness:** documentação para agentes — `AGENTS.md` traz o comando exato (`cd blackbox && npm ci && API_URL=<API> npm test`), antipadrão AP-16 e `docs/context/operacao.md §3`. **Commit:** `7e65e4c`. Guarda técnica nos testes de integração proposta (ACT-015).

**INC-009 — `CLAUDE.md` que só aponta não carregaria o `AGENTS.md`.** O plano do Passo 3 previa um `CLAUDE.md` com um link para o `AGENTS.md`; o Claude Code não carrega arquivos só por link. **Mudança no harness:** `CLAUDE.md` com `@AGENTS.md` e procedimento de confirmar o carregamento em sessão nova (`docs/context/governanca.md §7`). **Commit:** `7e65e4c`.

**INC-010 — Hook ignorado por falta de bit de execução.** `.githooks/pre-commit` foi versionado a partir do Windows como `100644`; no Linux e no macOS o Git ignora o hook e o commit com erro de tipo passa (reproduzido sobre `7e65e4c`). **Mudança no harness:** hook versionado com modo `100755` (`git update-index --chmod=+x .githooks/pre-commit`, ACT-017); Fluxo 7 bloqueado num clone novo (HOM-HOOK-003) e de novo na auditoria final (Passo 20, AUD-F7). Verificação automática do modo ainda pendente (ACT-018). **Commit:** `98bd64f`. Passo 14: reconfirmado por três sessões novas de agente sobre `8863be3`; comentário falso de `harness/env/lib/hooks.mjs` corrigido (ACT-021).

**INC-011 — Gates cegos a JS, `.d.ts` próprios, pastas novas e tags do knip.** A validação adversarial do Passo 15 plantou `.js`/`.jsx`/`.mjs`/`.cjs`, um `.d.ts` próprio, arquivos em pastas novas e exports com `/** @public */`: G1, G2, G5, G10, B1 e B3 davam código 0. Nenhum código real usava essas classes. **Mudança no harness:** escopos iguais à regra (`eslint.config.mjs`, `api/knip.json`, `web/knip.json`), unidade `knip-tags`, `harness/gates/checks/tsc.mjs`, sondas e canários novos em `config-integrity.mjs` e a suíte `npm run test:adversarial`. **Commit:** `c9387aa` (CLOSED no Passo 16). A mutação plantada não é o incidente; o incidente é o escopo errado que ela revelou.

**INC-012 — Catálogo aceitava remover unidade obrigatória.** Sem a unidade `tsc-web` no catálogo, a G1 aprovava um erro de tipo no front; sem `config-eslint`, a integridade do ESLint sumia com código 0. **Mudança no harness:** `REQUIRED_UNITS` em `harness/gates/lib/catalog.mjs` e o teste EXEC-033. **Commit:** `c9387aa` (CLOSED no Passo 16).

**INC-013 — READY com o front de outro processo.** A validação adversarial do Passo 16 ocupou a porta do front de B (e, noutro cenário, a da API) com um servidor que responde HTTP no instante entre a verificação de porta livre e o início do serviço. O Vite de B morria com "Port … is already in use", mas a subida aceitava a resposta do impostor e terminava com `Status: READY` (na API, `api: READY` seguido de um erro de CORS enganoso). **Mudança no harness:** `portListener` em `harness/env/lib/processes.mjs` (dono do socket em escuta), readiness e `npm run status` só aceitam a porta escutada pelo grupo do serviço; senão, encerra o processo desta execução e realoca. Cenários ISO-ADV-PRT-001/002 na suíte `npm run test:isolation:adversarial`. **Commit:** `c77b700` (CLOSED no Passo 17).

**INC-014 — Trava atribuída a outra cópia.** `harness/env/lib/lock.mjs` considerava a trava viva se o comando do PID registrado **contivesse** a raiz da cópia; com A em `/w/balcao` e C em `/w/balcao-2`, um comando de C bloqueava A com a orientação de interrompê-lo. Reincidência da classe OC-P6-02 (comparar caminho sem separador), já corrigida em `processes.mjs` no Passo 6. **Mudança no harness:** comparação com `<raiz>/`; cópia C com caminho prefixo e ISO-ADV-PRC-002 na suíte. **Commit:** `c77b700` (CLOSED no Passo 17).

**INC-015 — Falso FAIL do ISO-ADV-ART-001.** O cenário exigia que `/tmp/balcao` não existisse no fim da suíte; essa é a pasta padrão de anexos da subida manual documentada no README. Depois de uma subida manual legítima (vazia), a suíte reprovou sem defeito. Mesma classe de INC-002/INC-004 (oráculo que não isola a propriedade). **Mudança no harness:** comparação com o estado de antes da suíte, validada com controle positivo e negativo. **Commit:** `11c9c48` (CLOSED no Passo 18: suíte completa com `/tmp/balcao` preexistente, ISO-ADV-ART-001 PASS).

**INC-016 — Falso FAIL do REG-FUNC-008.** Na homologação em clone novo (Passo 19), a regressão funcional reprovou "sem triagem +2" porque um chamado de outro cenário, pendente na leitura da linha de base, foi triado no meio do teste. Reproduzido 3/3 com chamados pendentes plantados. Mesma classe de INC-002/004/015. **Mudança no harness:** linha de base lida só depois de estabilizar por mais de um ciclo do worker. **Commit:** `ee01c50` (`harness/regression/functional.mjs`; antes validado em clone novo de uma revisão simulada local, nunca publicada).

## 5. Padrões e aprendizados

| Padrão | Incidentes | Causa compartilhada | Proteção | Situação |
|---|---|---|---|---|
| Escopo do gate derivado do código existente, não da regra | INC-003, INC-011, INC-012 | Conferência compara a configuração com ela mesma | Sondas em extensão e pasta novas; `REQUIRED_UNITS`; suíte adversarial | **Confirmado** (3 casos) |
| Teste ou gate que "passa" sem exercitar a propriedade | INC-002, INC-003, INC-004 | Nada exigia prova de que a condição planejada aconteceu | Canário por regra; guarda no `apply()`; asserção pelo efeito | **Confirmado** (3 ocorrências, mesma causa); prevenção validada |
| Teste acoplado ao texto do código | INC-006 (2×), OC-P11-02 | Asserções estruturais | ACT-011 | Confirmado (reincidente); prevenção pendente |
| Defeito conhecido adiado volta a custar | INC-007, INC-010 | Achado registrado sem dono nem verificação que falhe | Ações com entrega responsável neste backlog | Indício (2 casos) |
| Afirmar sem conferir o mecanismo | INC-009; OC-P12-02 e OC-P12-04 (não registrados) | Documento escrito por inferência | `governanca.md §8 (e)`; `check-docs` | Indício |
| Comando de rotina que destrói estado da cópia | INC-008, INC-005 | Ferramenta regrava/apaga sem perguntar | Instrução (AP-13, AP-16); guarda técnica (ACT-015) | Indício |

Aprendizados incorporados às instruções dos agentes (fontes canônicas): AP-13 (INC-005), AP-16 (INC-008), AP-18 (INC-003) em [padroes.md](context/padroes.md); comando da caixa-preta e `npm ci` no [AGENTS.md](../AGENTS.md); sessão nova em [governanca.md §7](context/governanca.md#7-sessões-novas-e-subagentes) (INC-009).

## 6. Ações pendentes

Backlog completo: [incidentes/acoes.md](incidentes/acoes.md). Em aberto: ACT-027/028 (Passo 16, implementadas sem commit), ACT-018 (verificar o modo por máquina), ACT-011 (testes sem acoplamento ao texto), ACT-015 (guarda nos testes de integração), ACT-019 e ACT-020 (validação em sessão nova, Passo 14).

## 7. Indicadores (corte 2026-12-02; atualização do Passo 15 abaixo)

População: os 10 incidentes acima; simulações excluídas. Ocorrências investigadas: 41 (`OC-P5-01` a `OC-P12-06`); inventário em [incident-management/02](incident-management/02-inventario-de-ocorrencias.md).

| Indicador | Valor |
|---|---|
| Registrados | 10 (9 retrospectivos) |
| Por severidade | SEV-1: 1 · SEV-2: 1 · SEV-3: 5 · SEV-4: 3 |
| Por categoria principal | TESTING 4 · ENFORCEMENT 2 · ISOLATION 1 · DEPENDENCY 1 · TOOLING 1 · CONTEXT 1 |
| Por estado | CLOSED 6 · RESOLVED 2 · ACTIONS DEFINED 2 |
| Abertos (nem RESOLVED nem CLOSED) | 2 (INC-006, INC-010) |
| Reabertos | 0 |
| Reincidentes | 3 (INC-006, INC-007, INC-010) |
| Detecção (primeira) | revisão 5 (INC-001, 002, 005, 009, 010) · suíte do harness 3 (INC-004, 006, 007) · sondagem planejada 1 (INC-003) · caixa-preta 1 (INC-008) — nenhum detectado pelo próprio gate de produto |
| Ligados a deficiência de contexto | 3 (INC-005, INC-008, INC-009) |
| Ligados a deficiência de enforcement/teste | 6 (INC-002, 003, 004, 006, 007, 010) |
| Taxa de encerramento | 6 / 10 = 60% |
| Taxa de validação das ações preventivas | 5 / 11 = 45% |
| Taxa de reabertura | 0 / 6 = 0% (sem reaberturas desde o registro, que é de hoje) |

Atualização do Passo 15 (2026-12-03): **12 registrados** (SEV-1: 1 · SEV-2: 3 · SEV-3: 5 · SEV-4: 3); ENFORCEMENT 4; estados CLOSED 6 · RESOLVED 2 · ACTIONS DEFINED 2 · VALIDATING 2; abertos 4 (INC-006, 010, 011, 012); detecção de INC-011/012: validação adversarial planejada. As 49 mutações plantadas no Passo 15 **não** são contadas como incidentes ([adversarial-validation/05](adversarial-validation/05-mutacao-e-precisao.md)).

## 8. Processo

[Processo de gerenciamento](incidentes/processo.md) (definição, critérios, taxonomia, severidade, ciclo de vida, causa, ações, encerramento, reabertura, retroalimentação) · [modelo](incidentes/modelo.md) · [ações](incidentes/acoes.md) · decisão: [ADR-014](architecture/adr/ADR-014-incidentes-e-evidencias.md) · registro do Passo 13: [incident-management/](incident-management/01-requisitos-e-fontes.md).

Atualização do Passo 16 (2026-12-03): **14 registrados** (SEV-1: 1 · SEV-2: 3 · SEV-3: 6 · SEV-4: 4); ISOLATION 3; INC-011/012 → CLOSED (prevenção em `c9387aa`, revalidada no Passo 16); estados CLOSED 8 · RESOLVED 2 · ACTIONS DEFINED 2 · VALIDATING 2 (INC-013/014); abertos 4 (INC-006, 010, 013, 014); INC-013/014 detectados por validação adversarial planejada (T-ISO-04, T-ISO-08). INC-014 é reincidência de classe (OC-P6-02). As colisões, falhas e impostores provocados pela suíte do Passo 16 **não** são contados como incidentes; só os dois defeitos que eles revelaram ([isolation-validation/05](isolation-validation/05-deficiencias-e-correcoes.md)).

Atualização do Passo 17 (2026-12-03): **15 registrados** (SEV-1: 1 · SEV-2: 3 · SEV-3: 6 · SEV-4: 5); TESTING 5; INC-013/014 → **CLOSED** (prevenção commitada em `c77b700` e revalidada na regressão do Passo 17: ISO-ADV-PRT-001/002 e PRC-002 PASS); INC-015 novo, VALIDATING; estados CLOSED 10 · RESOLVED 2 · ACTIONS DEFINED 2 · VALIDATING 1; abertos 3 (INC-006, 010, 015). A regressão funcional do Passo 17 **não** encontrou regressão de produto; a falha de nome de anexo com acento (PRE-REG-001) é preexistente desde `e515681`, comprovada por execução, e por isso não é incidente (processo §1: comportamento herdado vai para o catálogo do passo, não para cá). Os defeitos das suítes novas corrigidos antes da R1 (TDD-REG-01..03) são tentativas intermediárias, também fora daqui.

Atualização do Passo 18 (2026-12-03): **15 registrados**, nenhum novo; INC-015 → **CLOSED** (prevenção commitada em `11c9c48`; `npm run test:isolation:adversarial` completo nessa revisão, com `/tmp/balcao` criada antes da suíte como controle: 35 PASS, 2 NOT RUN, ISO-ADV-ART-001 PASS, evidência EVD-P18-082). Estados CLOSED 11 · RESOLVED 2 · ACTIONS DEFINED 2; abertos 2 (INC-006, INC-010); 14 com prevenção commitada. A falha de `--only ISO-ADV-ART-001` isolado é pré-condição do teste (o cenário depende das cópias que os anteriores sobem), registrada em [isolation-validation/03](isolation-validation/03-catalogo-de-cenarios.md#4-como-rodar) e não contada como incidente. INC-010 continua aberto: o hook segue `100644` em `11c9c48` (ACT-017 PLANNED).

Atualização do Passo 19 (2026-12-08): **16 registrados**; novo INC-016 (TESTING, SEV-4, VALIDATING, ACT-030). INC-010 reproduzido de novo num clone novo de `dae63f3` (o hook é ignorado e os dois commits do Fluxo 7 passam); com o bit `+x` numa revisão simulada, os dois foram bloqueados (`G1`, `G2`): a correção do ACT-017 está validada, falta o commit. As duas lacunas de documentação achadas na homologação (rota de login e Playwright) não são incidentes: nenhuma ação errada nem resultado falso foi entregue ([homologation/07](homologation/07-deficiencias-tentativas-e-baseline.md)).

Atualização de 2026-12-08 (depois do commit `98bd64f`): **INC-010 → RESOLVED**. ACT-017 commitada em `98bd64f` (`git ls-files -s .githooks/pre-commit` → `100755`); num clone novo dessa revisão, depois de `npm run up`, os dois commits do Fluxo 7 foram bloqueados com `G1` e `G2` (HOM-HOOK-003). Para CLOSED falta a ACT-018 (verificação automática do modo).
