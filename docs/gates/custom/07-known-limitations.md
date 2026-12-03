# 07 — Limitações conhecidas dos gates próprios

> Passo 11. Formas que as regras **não** detectam por desenho (análise estática, sem execução), e riscos residuais. Nenhuma delas apareceu no código atual. A bateria adversarial foi feita no **Passo 15** (não no 16): L-B1-01, L-B1-02 e L-B3-01 foram corrigidas; as demais foram confirmadas. Estado atual em [adversarial-validation/08](../../adversarial-validation/08-limites-e-riscos-residuais.md).

| ID | Regra | Limitação | Exemplo não detectado | Mitigação atual | Próximo passo |
|---|---|---|---|---|---|
| L-B1-01 | B1 | Valor montado por concatenação com `+` ou por funções | `'http://localhost:' + 4000`; `['localhost', 4000].join(':')` | Revisão; instrução ao agente (P12); ISO detecta o efeito nos fluxos atuais | Avaliar `BinaryExpression` com literais no P16 |
| L-B1-02 | B1 | Porta numa variável intermediária | `const p = 4000; app.listen(p)` | idem | idem |
| L-B1-03 | B1 | Host sem porta e sem esquema de banco não é acusado (por desenho, para não acusar textos comuns) | `'http://api/x'` | — | Aceito |
| L-B1-04 | B1 | Arquivos fora de `api/src` e `web/src` (seed, `vite.config.ts`, `harness/`) | `vite.config.ts` com `port: 5173` | São ferramentas; a subida passa as portas por ambiente | Aceito |
| L-B2-01 | B2 | Especificador dinâmico | `require(nomeDoModulo)` | Revisão; instrução ao agente (P12) | P16 |
| L-B2-02 | B2 | Cliente do banco recebido por parâmetro, sem import | serviço que recebe `prisma` de quem chama | Só a raiz de composição importa o cliente; isso a B2 vê | Aceito |
| L-B2-03 | B2 | `api/src/http/` não é origem da B2 | — | A G4 já barra Prisma e `repositories/` em `http/` (mesma propriedade, sem linha duplicada) | Aceito |
| L-B3-01 | B3 | Objeto global por apelido | `const w = window; w.fetch('/x')` | Revisão; instrução (P12) | P16 |
| L-B3-02 | B3 | Outros canais de rede do navegador | `navigator.sendBeacon`, `new Image().src`, `document.cookie` | Não usados no Balcão | Ampliar a lista se aparecerem |
| L-B3-03 | B3 | Pacote cliente HTTP fora da lista | `graphql-request` | Instalar pacote novo exige mudança de lockfile (visível; `npm ci` na subida) | Ampliar a lista |
| L-INT-01 | todas | Editar ao mesmo tempo a regra **e** o canário de integridade | — | Exige editar `harness/` (visível em diff); o kit e a bateria adversarial continuam independentes | P16 |
| L-HOOK-01 | hook | `git commit --no-verify` pula o hook | — | `npm run gates` integral continua sendo a validação que vale | Instrução (P12) |
| L-HOOK-02 | hook | O hook analisa a árvore de trabalho, não só o que foi adicionado | arquivo não adicionado com erro bloqueia o commit | Mensagem clara; é o comportamento mais seguro | Aceito |

Riscos residuais: R-78 (falsa sensação de proteção pelas formas acima) continua aberto até o Passo 16. Pendências de decisão: Q-P10-01 (aprovar B1–B3), Q-P10-02 (`skip`/`todo` na G3, **não implementado**), Q-P10-03 (`'specify'`, implementado conforme a recomendação).

## Atualização do Passo 15 (2026-12-03)

| ID | Situação |
|---|---|
| L-B1-01, L-B1-02 | **Corrigidas** (DEF-ADV-06): concatenação, constante, template e `join` são avaliados (ADV-B1-SEM-001..005) |
| L-B3-01 | **Corrigida** (DEF-ADV-07): apelido do objeto global e `Reflect.get` (ADV-B3-SEM-001..003) |
| L-B2-01 | Confirmada (ADV-B2-LIM-001) |
| L-B3-02 | Confirmada e fora do contrato (ADV-B3-LIM-001) → GAP-032, Q-P15-02 |
| L-INT-01 | Mantida como fronteira de confiança TB-02 |
| Novas | L-B1-05 (valor vindo de função); B1/B3 em JS passaram a ser analisados (DEF-ADV-01) |

R-78: mitigado parcialmente.
