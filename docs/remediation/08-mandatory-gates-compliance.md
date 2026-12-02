# 08 — Conformidade com os Gates Obrigatórios

> Execução integral `npm run gates` na revisão candidata (rodada R2, `final-R2/gates.log`), sem seleção, com as configurações do Passo 8 (sem diff contra `282a4bf`, EVD-P9-000).

```text
[G1]   PASS            Zero erro de tipo em api/ e web/
[G2]   PASS            Lint sem erro e sem warning em api/ e web/
[G3]   PASS            Testes unitários da API rodam e passam
[G4]   PASS            Camada HTTP não importa Prisma nem repositórios
[G5]   PASS            process.env só em api/src/config e import.meta.env só em web/src/config
[G6]   PASS            Serviços não importam express, multer nem api/src/http
[G7]   PASS            Pacote openai só em api/src/integrations
[G8]   PASS            Front não importa arquivos de api/
[G9]   PASS            Nenhum import circular em api/src e web/src
[G10]  PASS            Nenhum arquivo, export ou dependência sem uso em api/ e web/

  Regras oficiais exigidas (G1–G10) ....... 10
  Regras implementadas .................... 10
  Unidades executadas ..................... 10 de 10
  Aprovadas (PASS) ........................ 10
  Reprovadas (FAIL) ....................... 0
  Erros operacionais (ERROR) .............. 0
  Pendentes / não executadas / omitidas ... 0
  Violações listadas ...................... 0

Resultado integral: APROVADO — todas as regras do catálogo foram executadas e aprovadas (código 0)
```

(trecho copiado da saída real.)

| Verificação (6.33) | Resultado |
|---|---|
| Todas as ferramentas executadas | Sim: tsc (api, web), ESLint, Vitest, dependency-cruiser, knip, mais as unidades de integridade `config-*` |
| Configuração ausente ou desligada | Não: unidades `config-*` aprovadas (canários detectados) |
| Gate omitido ou escopo vazio | Não: 10 de 10 unidades; adaptadores conferem cobertura |
| Resultado reaproveitado | Não: execução nova em diretório temporário removido ao fim |
| Código de saída | 0 |
| Supressões ou exclusões no código | Nenhuma (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`: 0 ocorrências em `api/` e `web/`) |

Conformidade × efetividade: a conformidade está acima; a efetividade (detecção de violações novas) está em [05 §3](05-remediation-evidence.md), em `test:mandatory` 131/131 e no kit ([09](09-kit-gates-results.md)). Cópias A/B: violação G4 plantada só em A reprova A e não B; G8 plantada só em B reprova B e não A; ambas voltam a código 0 (`copias/RESUMO.txt`).
