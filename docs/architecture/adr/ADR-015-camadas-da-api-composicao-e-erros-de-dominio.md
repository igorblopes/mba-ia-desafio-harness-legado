# ADR-015 — Camadas da API: raiz de composição, erros de domínio e configuração

## Status

Proposto (2026-12-02), implementado no Passo 9 e validado em Linux (gates 10/10, caixa-preta 51/51, comparação de contrato sem diferença). Complementa [ADR-001](ADR-001-arquitetura-geral-do-harness.md) quanto ao código do Balcão; não substitui nenhum ADR.

## Contexto

As violações de G4, G5, G6 e G7 vinham de três decisões ausentes no código original: quem liga serviços a repositórios (cada rota fazia isso), como um serviço sinaliza erro de negócio sem conhecer HTTP (os serviços lançavam `HttpError`) e onde se lê o ambiente (cada módulo lia `process.env`). Ver [remediation/03](../../remediation/03-root-cause-analysis.md).

## Requisitos relacionados

RA-01 (G4), RA-02 (G5), RA-03 (G6), RA-04 (G7), RT-02 (G2); contrato HTTP inalterado (CA-X-01, caixa-preta).

## Forças arquiteturais

Respeitar as fronteiras pela intenção, não só pela letra; não mudar nenhuma resposta da API; menor mudança; testes unitários sem banco; nada de wrappers que reexportem o proibido.

## Alternativas consideradas

| Tema | Alternativa | Avaliação |
|---|---|---|
| Composição | Container importado pelas rotas | http continuaria escolhendo implementações (indireção que esconde a G4) |
| Composição | **`main.ts` → `composition.ts` → serviços; `createApp(services)`; rotas como fábricas** | http não alcança `repositories/` nem transitivamente |
| Erros | Mover `HttpError` para `domain/` | Status HTTP continuaria no domínio |
| Erros | Uma classe por erro | Seis classes para o mesmo formato |
| Erros | **`DomainError(code)` + mapa código→status em `http/errors.ts`** | O código já é o campo `error` do contrato |
| Config | Tudo no schema zod de `config/env.ts` | Valida `DATABASE_URL` na carga: quebra unitários e muda a tolerância do worker |
| Config | **`config/runtime.ts` (sem validação na carga) ao lado de `config/env.ts`** | Mesmos padrões e mesmo momento de leitura |

## Decisão

1. `api/src/composition.ts` é a raiz de composição; só ele (e os testes de integração) usa os singletons de repositório. `main.ts` chama `createApp(createServices())`.
2. Serviços lançam `DomainError` (`domain/errors.ts`) com os códigos `forbidden`, `not_found`, `validation_error`, `invalid_transition`, `file_too_large`, `unsupported_type`; `http/errors.ts` traduz para 403/404/422/409/413/415. `HttpError` continua só na camada http.
3. Configuração: `config/env.ts` (banco, `NODE_ENV`, CORS, validado) e `config/runtime.ts` (porta, JWT, anexos, IA lida a cada chamada, worker). No front, `web/src/config/env.ts` (`API_URL`).
4. A integração de IA é a única dona do SDK `openai`; a sugestão de resposta usa o prompt que a rota usava (DP-10).

## Justificativa

Corrige as causas (não só os diagnósticos), mantém o contrato HTTP e deixa os serviços testáveis sem banco nem HTTP (19 testes unitários novos).

## Consequências

Rotas deixam de ter `export default`; `AttachmentService.upload` recebe `(user, ticketId, file)`; `TicketService.list` aceita a query como `unknown`. Um novo serviço precisa ser registrado em `composition.ts` e em `AppServices`.

## Riscos

Composição esquecida (erro de tipo, barrado pela G1); código novo lançando `Error` genérico (500) em vez de `DomainError` (oportunidade de regra própria, [remediation/11](../../remediation/11-residual-risks-and-gaps.md)).

## Validação

`npm run gates` APROVADO (código 0); caixa-preta 51/51; 69 requisições antigo × novo idênticas; `http/errors.test.ts`; kit 19/19 com linha de base verde. Evidências em [remediation/05](../../remediation/05-remediation-evidence.md).

## Referências

[remediation/04](../../remediation/04-remediation-decisions.md), [remediation/06](../../remediation/06-architecture-after-remediation.md), [architecture/11](../11-violation-remediation-strategy.md).
