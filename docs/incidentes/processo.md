# Processo de gerenciamento de incidentes

> Fonte canônica do processo (Passo 13; decisão em [ADR-014](../architecture/adr/ADR-014-incidentes-e-evidencias.md)). O registro fica em [docs/incidentes.md](../incidentes.md); o modelo, em [modelo.md](modelo.md); as ações, em [acoes.md](acoes.md). Tudo é Markdown versionado no Git: sem banco, sem serviço externo, sem automação nova.

O objetivo não é guardar uma lista de erros. É fazer cada falha real deixar o harness melhor: uma instrução que faltava, um teste, uma regra, um procedimento. O processo é **sem culpados**: a pergunta é que condição deixou o erro acontecer e passar, nunca quem errou. "O agente errou" não encerra análise nenhuma.

## 1. O que é incidente

**Incidente** é uma ocorrência real, não planejada, que fez pelo menos uma destas coisas:

- comprometeu uma propriedade relevante do sistema ou do harness (contrato da API, isolamento entre cópias, um gate, o hook, a reprodutibilidade, dados de uma cópia);
- revelou que uma proteção não protegia o que dizia proteger;
- produziu regressão ou resultado falso (aprovação que não devia, falha que não existia);
- exigiu correção relevante ou intervenção humana;
- expôs uma condição com chance real de se repetir.

| Tipo | Definição | Vai para |
|---|---|---|
| **Incidente** | Ocorrência real com impacto ou relevância sistêmica | [docs/incidentes.md](../incidentes.md) |
| **Near miss** | Ocorrência real barrada antes de chegar ao estado entregue | `docs/incidentes.md` se atender a §2; senão, inventário do passo |
| Falha de enforcement | Proteção que não verificou a propriedade (falso negativo, falso positivo, aprovação artificial) | `docs/incidentes.md` (categoria ENFORCEMENT ou TESTING) |
| Falha esperada de desenvolvimento | Erro pego na hora por uma proteção que funcionou (ex.: G10 acusa um export que o agente acabou de criar) | Fluxo normal; no máximo uma linha no relato da tarefa |
| Violação preexistente | Comportamento proibido herdado do repositório original | [discovery/11](../discovery/11-existing-violations.md) (`VIO-*`) |
| Teste negativo | Violação plantada de propósito (kit, cenários `*-NEG`/`*-ERR`, `harness/violacoes/`, simulação deste processo) | Resultado do teste; **nunca** é incidente |
| Cenário hipotético | Possibilidade ainda não observada | [gap-analysis/07](../gap-analysis/07-agent-failure-scenarios.md) ou risco |
| Débito técnico | Algo que pode pedir trabalho futuro, sem ocorrência | Backlog do passo responsável |
| Gap | Propriedade relevante sem proteção suficiente | [gap-analysis/05](../gap-analysis/05-gap-catalog.md) (`GAP-*`) |

Uma violação herdada pode motivar uma investigação, mas não é apresentada como erro cometido por agente durante o trabalho. Um teste negativo que revela algo **inesperado** (a proteção não barrou) é uma ocorrência real: registre a falha da proteção, não a violação plantada.

## 2. Quando registrar

Registre quando houver evidência de pelo menos um destes casos:

1. Uma violação relevante não foi detectada pelo harness, ou foi detectada só por revisão manual.
2. Um gate obrigatório ou próprio deixou de funcionar, foi desligado por configuração ou deu aprovação artificial.
3. Um teste aprovou sem exercitar a propriedade (ou reprovou sem defeito real) e isso só foi notado depois.
4. Uma alteração comprometeu o isolamento entre cópias ou apagou dados de uma cópia.
5. Uma regressão passou pelos testes existentes.
6. Uma instrução incorreta ou ausente levou a uma ação errada.
7. Um erro já tratado voltou a acontecer (reincidência).
8. Uma configuração comprometia a reprodutibilidade (lockfile, modo de arquivo, ambiente).
9. A falha exigiu intervenção humana significativa ou ameaçou um critério eliminatório do brief.

**Não registre:** erro de sintaxe; tentativa intermediária; falha esperada de teste; violação plantada; correção trivial pega na hora pelo fluxo normal (gate, teste, revisão do próprio diff); problema de ambiente externo sem relação com o harness (ex.: limite de download do Docker Hub). Se uma dessas falhas **se repetir** ou mostrar uma condição sistêmica, reavalie: a reincidência é critério 7.

Na dúvida, registre como `OPEN` com a dúvida escrita; a triagem decide. Um registro curto e verdadeiro vale mais que um completo e inventado.

## 3. Taxonomia

Uma categoria principal e, se preciso, secundárias. As categorias são amplas de propósito, para que padrões apareçam.

| Categoria | Descrição | Exemplo no Balcão |
|---|---|---|
| ARCHITECTURE | Violação ou comprometimento de fronteira ou responsabilidade | Rota falando com o banco |
| ENFORCEMENT | Gate, hook ou controle de integridade que não protegeu | Opção de configuração que cega uma regra ([INC-003](INC-003.md)) |
| CONTEXT | Conhecimento ausente, errado ou não carregado pelo agente | Instrução que não seria carregada ([INC-009](INC-009.md)) |
| DOCUMENTATION | Documento incorreto, contraditório ou obsoleto | Comando do README sem o endereço da cópia |
| FUNCTIONAL | Regressão de comportamento de negócio | Rota mudando status |
| INFRASTRUCTURE | Ambiente, subida, processos, Docker | Subida que derruba outra cópia |
| ISOLATION | Interferência entre cópias | Segredo comum às cópias ([INC-001](INC-001.md)) |
| DEPENDENCY | Dependências e lockfiles | Lock reescrito ([INC-005](INC-005.md)) |
| TESTING | Teste incorreto, frágil ou que aprova sem testar | Cenário inócuo ([INC-004](INC-004.md)) |
| SECURITY | Segredo, autenticação, exposição de dados | Token aceito por outra cópia |
| GOVERNANCE | Processo de trabalho ou de entrega | Hook versionado sem bit de execução ([INC-010](INC-010.md)) |
| TOOLING | Limitação ou defeito de ferramenta (inclusive do executor) | Resumo enganoso do executor ([INC-007](INC-007.md)) |

## 4. Severidade

A severidade mede o **impacto observado**, considerando abrangência, reversibilidade, requisito afetado, como foi detectado e esforço de recuperação. O impacto **potencial** fica escrito à parte e só sobe a severidade quando já se materializou no estado entregue (commit na `main`). Ligação com regra obrigatória não torna nada crítico por si só. Toda severidade tem uma justificativa de uma ou duas frases no registro.

| Severidade | Quando | Profundidade da análise |
|---|---|---|
| **SEV-1 — Crítica** | Critério obrigatório/eliminatório do brief falhando no estado entregue, perda de dados fora da cópia, segurança comprometida | Registro completo (todas as seções do modelo); ação corretiva imediata; bloqueia declarar "concluído" para o critério afetado |
| **SEV-2 — Alta** | Proteção relevante falhando ou ausente no estado entregue, ou falso negativo total de um gate durante o trabalho | Registro completo; análise de barreiras obrigatória |
| **SEV-3 — Média** | Problema localizado, recuperável, com chance real de se repetir | Seções 1–13, 16, 17 e 19 do modelo; o resto pode ser "não aplicável" |
| **SEV-4 — Baixa** | Impacto pequeno, aprendizado útil | Seções 1–7, 10, 12, 13 e 16 do modelo |

## 5. Identificadores

- Incidente: `INC-NNN`, sequencial, na ordem de registro. O número não muda quando a categoria, a severidade ou o estado mudam, e nunca é reaproveitado (incidente descartado fica com estado `DESCARTADO` e o motivo).
- Ação: `ACT-NNN`, sequencial, em [acoes.md](acoes.md).
- Simulação deste processo: `SIM-NNN`, só em [incident-management/04](../incident-management/04-validacao-do-processo.md); nunca aparece no registro nem nos indicadores.
- Os identificadores existentes são citados, não recriados: `OC-P<passo>-NN` (ocorrência registrada no relatório de um passo), `VIO-*`, `GAP-*`, `R-*`, `Q-*`, `G1..G10`, `B1..B3`, `ADR-*`, `AP-*`/`P-*`, `CTX-*`.
- Trabalho em paralelo (duas worktrees criando o mesmo número): no merge, o registro mais novo é renumerado; o incidente mais antigo mantém o seu.

## 6. Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> OPEN: registrado
    OPEN --> TRIAGED: triagem (§7)
    TRIAGED --> INVESTIGATING
    INVESTIGATING --> MITIGATED: impacto contido
    INVESTIGATING --> ACTIONS_DEFINED: causas e ações escritas
    MITIGATED --> ACTIONS_DEFINED
    ACTIONS_DEFINED --> VALIDATING: correção e prevenção aplicadas
    VALIDATING --> INVESTIGATING: validação insuficiente
    VALIDATING --> RESOLVED: correção comprovada
    RESOLVED --> CLOSED: prevenção validada ou encaminhada com risco aceito
    CLOSED --> REOPENED: reincidência ou nova evidência
    RESOLVED --> REOPENED
    REOPENED --> INVESTIGATING
```

| Estado | Entra quando | Sai quando |
|---|---|---|
| OPEN | A ocorrência atende a §2 e foi escrita com o que se sabe | Triagem feita |
| TRIAGED | Categoria, severidade, propriedade afetada e urgência definidas | A investigação começa |
| INVESTIGATING | Causas e barreiras em análise | Impacto contido (MITIGATED) ou causas e ações escritas (ACTIONS DEFINED) |
| MITIGATED | O dano parou de crescer, mas a correção definitiva não existe | Ações definidas |
| ACTIONS DEFINED | Correção e prevenção têm `ACT-*` com critério de aceite | A correção e a prevenção estão no repositório |
| VALIDATING | Mudanças aplicadas; falta a evidência | Evidência suficiente (RESOLVED) ou insuficiente (volta a INVESTIGATING) |
| RESOLVED | A correção está comprovada e a prevenção está no repositório com o hash do commit | §11 atendido |
| CLOSED | Todos os critérios de §11 atendidos | Só por reabertura |
| REOPENED | §12 | Nova investigação |

Estados intermediários podem ser pulados quando não acrescentam nada (um SEV-4 vai de OPEN a ACTIONS DEFINED num só registro). Cada mudança de estado é uma linha no histórico do incidente (data, de → para, motivo). **Documentar não encerra.**

## 7. Triagem

Feita no registro, em poucos minutos. Responde:

1. A ocorrência é real? Qual a evidência? (Simulação ou violação plantada → não é incidente.)
2. Qual propriedade foi comprometida e qual requisito, regra ou critério do brief ela sustenta?
3. Há impacto ativo agora (outra cópia afetada, dado sumindo, critério eliminatório falhando)? Se sim: **mitigar primeiro**, investigar depois.
4. Já existe registro igual ou parecido? Procure no índice por categoria, regra e componente. Igual → atualize o existente; parecido → registre e ligue os dois (§13).
5. Severidade (§4), componentes envolvidos e profundidade da investigação.

A triagem separa a urgência de parar o impacto da necessidade de entender a causa. Não é preciso terminar a investigação para registrar.

## 8. Evidências

Guarde o suficiente para outra pessoa entender e, se possível, reproduzir:

| Item | Exemplo |
|---|---|
| Revisão e estado do Git | `git rev-parse HEAD`, `git status --short`, `git ls-files -s <arquivo>` |
| Comando, diretório e código de saída | `npx vitest run` na raiz da cópia; código 1 |
| Ferramenta e versão | Node 22.23.5, npm 10.9.9 |
| Resultado esperado × observado | "51/51" × "27 falhas, login 401" |
| Trecho do log (só o necessário) | as linhas da falha, não o log inteiro |
| Arquivos e configuração envolvidos | `.dependency-cruiser.cjs` com `options.exclude` |
| Condições de reprodução | cópia descartável, comando, restauração |

Regras: (a) referência rastreável (commit, arquivo:linha, ID de evidência do passo) vale mais que log colado; (b) logs completos ficam fora do repositório, no pacote de evidências do passo, e o registro cita o ID (`EVD-P<passo>-NNN`); (c) antes de versionar, remova segredos, tokens, chaves, `.env`, caminhos pessoais e dados pessoais (o fork é público; as contas da seed são públicas e podem aparecer); (d) evidência que se perdeu é dita como perdida, nunca reconstruída; (e) conteúdo privado de sessões de agente não entra sem autorização.

## 9. Análise de causa e de barreiras

Use a técnica que couber: comparação esperado × observado (sempre), cinco porquês (cadeia única), fatores contribuintes (várias condições juntas), análise de barreiras (sempre a partir de SEV-3). Responda:

1. O que aconteceu, em fatos verificáveis?
2. Qual condição técnica permitiu? Por que ela existia?
3. O agente tinha o conhecimento necessário? A instrução existia, estava acessível e foi carregada?
4. Existia proteção automatizada? Foi executada? Estava de fato habilitada e com o escopo certo?
5. Por que não foi prevenido e por que não foi detectado antes?
6. O que reduz a recorrência, e em qual camada?

Separe **causa confirmada** (com evidência) de **hipótese** (escrita como hipótese, com o que a confirmaria). Várias causas podem coexistir; não force uma única.

**Barreiras.** Para cada camada, registre a proteção esperada, a que existia e o resultado:

| Camada | Exemplo de proteção |
|---|---|
| Contexto | `docs/context/`, especificações |
| Instruções | `AGENTS.md`, `CLAUDE.md` |
| Arquitetura | Fronteira, contrato, composição |
| Sistema de tipos | `tsc` (G1) |
| Gates | G1–G10, B1–B3, controles `config-*` |
| Testes | Unitários, caixa-preta, suítes do harness |
| Operação | `npm run up/status`, `npm ci`, hook |
| Revisão | Revisão do diff, revisão de logs, kit |

Resultado: **FUNCIONOU**, **FUNCIONOU PARCIALMENTE**, **NÃO FUNCIONOU**, **NÃO FOI EXECUTADA**, **INEXISTENTE**, **NÃO APLICÁVEL** ou **INDETERMINADA**.

## 10. Ações: mitigação, correção e prevenção

| Tipo | Faz | Exemplo |
|---|---|---|
| Mitigação | Contém o impacto imediato | Refazer a seed da cópia |
| Corretiva | Elimina o problema existente | Tirar `exclude` da configuração |
| Preventiva | Reduz a chance de repetir ou melhora a detecção | Controle de integridade que recusa `exclude` |

Cada ação tem uma linha em [acoes.md](acoes.md) com: ID, incidente, tipo, objetivo, prioridade, responsável, dependências, entrega responsável, critério de aceite, evidência exigida e estado (`PROPOSED`, `PLANNED`, `IN PROGRESS`, `IMPLEMENTED`, `VALIDATED`, `BLOCKED`, `REJECTED`, `DEFERRED`). Implementar não é validar. Ação que muda gate, teste, infraestrutura ou arquitetura vai para a entrega responsável por aquilo (não se resolve "de passagem" no registro). Requisito obrigatório não vira `DEFERRED` para melhorar um número.

**Escolha da prevenção** (proporcional; nem todo incidente pede gate):

| Deficiência comprovada | Prevenção candidata |
|---|---|
| Conhecimento ausente | Instrução ou exemplo na fonte canônica da área |
| Documentação desatualizada | Corrigir a fonte canônica (não acrescentar um aviso por cima) |
| Propriedade objetiva sem proteção | Avaliar gate novo ([gap-analysis/08](../gap-analysis/08-custom-gate-candidates.md)) |
| Gate com defeito | Corrigir o gate + cenários positivo, negativo e de generalização |
| Comportamento sem cobertura | Teste que falha sem a correção e passa com ela |
| Operação frágil | Procedimento ou verificação no harness (`up`, `status`, testes de ambiente) |
| Responsabilidade arquitetural errada | ADR e contrato |
| Erro de interpretação recorrente | Refinar contexto e mensagem de diagnóstico |
| Decisão contextual complexa | Revisão humana explícita |

O `AGENTS.md` não vira lista de proibições derivadas de cada erro: ele recebe só regra de alcance geral; o detalhe vai para o contexto da área ou para `padroes.md` (antipadrão `AP-*` com a ocorrência de origem).

## 11. Validação e encerramento

| Medida | Evidência de efetividade |
|---|---|
| Correção de código | Testes de regressão + `npm run gates` |
| Correção de gate | Cenários positivo, negativo e de generalização + kit (`bash kit-gates/verificar.sh . "npm run gates"`) se mexeu em configuração de ferramenta |
| Melhoria de contexto | Estrutural: `node harness/validation/check-docs.mjs`; comportamental: sessão nova e independente (Passo 14) |
| Correção operacional | Reproduzir o cenário numa cópia descartável e mostrar a recuperação |
| Isolamento | Execução em duas cópias (`npm run test:isolation`) |
| Teste novo | Falha com o defeito, passa com a correção |
| Documentação | Conferida contra código e configuração |

Comprovar a correção imediata não comprova a prevenção futura. Instrução nova escrita pelo agente que a escreveu não é prova de que outro agente a segue.

**RESOLVED** exige: existência comprovada; impacto descrito; causa investigada na profundidade da severidade; impacto contido; ações corretivas concluídas; prevenção no repositório com o **hash do commit** registrado.

**CLOSED** exige, além disso: prevenção validada **ou** encaminhada formalmente (ação com entrega responsável) com o risco residual escrito e aceito; requisitos obrigatórios relacionados atendidos; documentação atualizada. SEV-1 e SEV-2 não fecham com prevenção só "no backlog". Prevenção que depende só de instrução fica em RESOLVED até a validação comportamental (Passo 14) ou até uma proteção automatizada existir. Aceite de risco precisa de justificativa e não pode contrariar o brief.

## 12. Reabertura e recorrência

Reabra (mesmo ID, estado REOPENED, histórico preservado) quando: o comportamento voltou; a correção era incompleta; a prevenção não funcionou; surgiu evidência nova; a causa estava errada; uma proteção relacionada regrediu; uma mudança invalidou a resolução. Ocorrência **independente** com a mesma causa ganha ID novo, ligado ao anterior por "Relacionados", e conta como reincidência do padrão. O índice guarda os encerrados; nada se apaga.

## 13. Padrões recorrentes

A cada incidente novo, compare categoria, componente, regra e causa com os existentes. Dois ou mais incidentes com a mesma causa formam um **indício**; só chame de padrão confirmado quando a causa comum estiver demonstrada. A tabela viva de padrões fica em [docs/incidentes.md §5](../incidentes.md#5-padrões-e-aprendizados).

## 14. Retroalimentação: contexto, enforcement e arquitetura

```mermaid
flowchart TD
    A[Incidente real] --> B[Causa e barreiras]
    B --> C{Deficiência comprovada}
    C -->|Conhecimento| D[Fonte canônica da área<br/>docs/context/*, padroes.md AP-*]
    C -->|Proteção com defeito| E[Corrigir gate ou teste<br/>na entrega responsável]
    C -->|Propriedade sem proteção| F[GAP-* + avaliação de gate<br/>gap-analysis/08]
    C -->|Fronteira ou contrato| G[ADR]
    C -->|Operação| H[harness/env, procedimento]
    D --> I[check-docs + sessão nova]
    E --> J[Cenários positivo, negativo, generalização + kit]
    F --> J
    G --> K[arquitetura.md + gates]
    H --> L[test:env / test:isolation]
    I & J & K & L --> M[Hash do commit no incidente]
    M --> N[Validar efetividade<br/>Passo 14 para comportamento]
```

**Contexto.** Para cada melhoria de contexto, o incidente registra: instrução anterior, deficiência, instrução resultante, fonte canônica alterada, comportamento esperado e como validar. O aprendizado entra como orientação curta e reutilizável, nunca como cópia do relatório. Antes de culpar o contexto, verifique se a instrução existia e estava acessível; se existia e não foi seguida, o problema pede outra medida (gate, teste ou revisão), não mais texto.

**Enforcement.** Para cada incidente com proteção envolvida: identificar a propriedade; existe proteção automatizada? Se existe, investigar o defeito (configuração, escopo, exclusão, severidade, falso negativo, falha mascarada); se não existe, registrar ou atualizar o `GAP-*` e avaliar viabilidade. Defeito de G1–G10 é correção obrigatória; defeito de B1–B3 é correção da regra própria; limitação legítima da ferramenta vira risco residual. Nada disso cria gate novo automaticamente. Qualquer mudança de configuração de ferramenta de gate exige rodar o kit de novo.

**Sessões.** Quando a prevenção muda `AGENTS.md`, `CLAUDE.md` ou `docs/context/`: registre o commit; liste as instruções alteradas; não presuma que a sessão aberta ou os subagentes dela viram a mudança; abra uma sessão nova e confirme o carregamento ([governanca.md §7](../context/governanca.md#7-sessões-novas-e-subagentes)); a validação comportamental é feita por uma sessão independente, não pelo agente que escreveu a instrução.

## 15. Manutenção do registro

Atualize o incidente (e a linha do índice) quando: for descoberto; mudar a severidade; terminar a investigação; uma causa for confirmada ou descartada; uma ação for definida, implementada ou validada; o incidente for resolvido, encerrado ou reaberto; aparecer reincidência; o risco residual mudar. Cada atualização acrescenta uma linha ao histórico do incidente. O Git é o histórico complementar; conversas com agentes não são fonte.

**Hash do commit (brief).** O registro cita o hash do commit que introduziu a prevenção. Como um commit não pode conter o próprio hash, a prevenção vai num commit e o hash entra no registro num commit seguinte de documentação. Depois de registrar hashes, não reescreva o histórico da `main` (sem squash, rebase ou force push), senão `git show --stat <hash>` deixa de funcionar ([R-11](../requirements/07-risk-register.md)).

## 16. Indicadores

População: incidentes de `docs/incidentes.md` (simulações e testes negativos excluídos). Período: desde o primeiro passo com agentes (Passo 5) até a data de corte escrita no índice.

| Indicador | Definição |
|---|---|
| Registrados, por categoria, por severidade, por estado | Contagem no índice |
| Abertos | Estado diferente de RESOLVED e CLOSED |
| Reabertos / recorrentes | Estado REOPENED alguma vez / com "Relacionados" de mesma causa |
| Detectados por gate, teste, revisão | Campo "Forma de detecção" |
| Ligados a contexto / a enforcement | Deficiência de contexto ou de proteção comprovada no registro |
| Ações corretivas e preventivas: pendentes, implementadas, validadas | [acoes.md](acoes.md) |
| Taxa de encerramento | CLOSED / registrados × 100 |
| Taxa de validação das ações preventivas | preventivas VALIDATED / preventivas definidas × 100 |
| Taxa de reabertura | encerrados que reabriram / incidentes que já estiveram CLOSED × 100 (denominador zero → não aplicável) |

Sem tempo médio de resolução: as horas das ocorrências históricas não são confiáveis. Sem metas nem SLAs. Mais incidentes registrados pode significar processo mais transparente, não pior qualidade.
