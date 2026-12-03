# ADR-019 — Regressão funcional integrada fora dos gates, com oráculo independente

## Status

Proposto (2026-12-03, Passo 17). Implementado e executado na cópia de trabalho; entregue sem commit. Aceite depende da revisão do Igor (Q-P17-02).

## Contexto

Até o Passo 16 a preservação do comportamento do Balcão dependia de três coisas: a caixa-preta (`blackbox/`, 51 testes de contrato), os unitários e as ferramentas descartáveis que os Passos 4 e 9 usaram para comparar o antes e o depois (não versionadas: não dava para repetir). Os gates provam estrutura, não correção funcional. Não havia teste versionado de front no navegador, da tabela de triagem do worker, dos dados da seed, da matriz de autorização completa nem do conteúdo dos anexos em disco, e nada exercitava duas cópias com fluxos de negócio reais ao mesmo tempo. O Passo 9 moveu regras de autorização, tradução de erro e o worker entre camadas; uma regressão ali passaria pela compilação e pelos gates.

## Decisão

1. **Suítes versionadas em `harness/regression/`**, sem dependência nova no repositório:
   - `functional.mjs`: 22 cenários HTTP (REG-API/AUTH/FUNC/WORKER/DATA) contra uma cópia no ar ou contra **qualquer URL** (inclusive a revisão original sem harness);
   - `frontend.mjs`: 5 fluxos pela interface real (Chromium/Playwright **da máquina**; sem Playwright a camada sai `NOT RUN`, código 2, nunca aprovada);
   - `two-copies.mjs`: duas cópias descartáveis com fluxos de negócio simultâneos, violação localizada e derrubada de uma com a outra em operação (REG-ISO-001..009);
   - `run.mjs` (`npm run test:regression`): orquestra tipos, build, unitários, integração, funcional, caixa-preta, front e `npm run gates` numa execução rastreável à revisão; `--full` inclui as suítes longas e o kit (este só com `git status` limpo).
2. **Oráculo independente do código atual.** Resultados esperados vêm de requisitos, contratos e fluxos da engenharia reversa (`discovery/05`), baseline do Passo 4 e decisões aprovadas. A mesma suíte roda contra a revisão original `e515681`: diferença só é regressão se o original cumpre o oráculo e a candidata não.
3. **Falha preexistente fica visível, não escondida.** Cenário de defeito comprovado na revisão original é marcado como conhecido (`knownDefect`) e mantém o oráculo correto: sai `XFAIL` enquanto o defeito existir e `XPASS` (reprova) quando for corrigido, para obrigar a atualização do registro. Asserção nunca é relaxada para passar.
4. **Não é gate.** `npm run gates` continua sendo o comando oficial e não muda de significado; a regressão precisa de ambiente no ar e de minutos, o que não cabe no hook nem na resposta rápida dos gates. Entra como validação proporcional (`docs/context/governanca.md §5`) para mudança de comportamento na API, no worker ou no front.
5. **Dados próprios e identificáveis.** Cada execução cria registros `reg-<execução>`/`e2e-<execução>` no banco da cópia, só lê os chamados da seed e não apaga nada; as cópias de `two-copies.mjs` são descartáveis e removidas ao fim (`down --purge` só nelas).

## Alternativas consideradas

| Alternativa | Por que não |
|---|---|
| Tornar a regressão um gate obrigatório (G/B) | Exige ambiente no ar e minutos; mudaria o contrato de `npm run gates` e do hook (brief do Passo 17: não transformar a regressão em gate sem justificativa) |
| Playwright como `devDependency` | Altera manifests e lockfiles e baixa navegador no `npm ci` do avaliador; a camada fica opcional e explícita (`NOT RUN`) |
| Estender `blackbox/` | Proibido (`AGENTS.md`, contrato do avaliador) |
| Gerar o esperado a partir de uma execução da candidata (snapshot) | Transformaria comportamento atual em oráculo; um defeito viraria "esperado" |
| Marcar o defeito preexistente com `skip` | Esconderia o defeito e não avisaria quando fosse corrigido |

## Consequências

- Positivas: a preservação do comportamento passa a ser repetível por agente, desenvolvedor e avaliador; a comparação com o original deixa de depender de ferramenta descartável; o front passa a ter teste real.
- Negativas: a camada de navegador depende de Playwright instalado fora do repositório (R-111); a suíte acumula dados de teste no banco de desenvolvimento da cópia (R-112, aceito: são dados de dev identificáveis); não roda automaticamente (R-110).
- Evidência: [docs/regression/](../../regression/README.md).
