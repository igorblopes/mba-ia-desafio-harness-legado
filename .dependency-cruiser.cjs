/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'g4-http-sem-dados',
      severity: 'error',
      from: { path: '^api/src/http/' },
      to: { path: ['^api/src/repositories/', '(^|/)node_modules/(@prisma/client|\\.prisma/client)(/|$)', '^(@prisma/client|\\.prisma/client)(/|$)'] },
    },
    {
      // G6 — serviços não conhecem HTTP: nem express/multer (pacote, @types e subcaminhos;
      // resolvido ou não) nem qualquer módulo de api/src/http. Imports só de tipo contam
      // (tsPreCompilationDeps: true + nenhum filtro de dependencyTypes).
      name: 'g6-servicos-sem-http',
      severity: 'error',
      from: { path: '^api/src/services/' },
      to: { path: ['^api/src/http/', '(^|/)node_modules/(@types/)?(express|multer)(/|$)', '^(@types/)?(express|multer)(/|$)'] },
    },
    {
      // G7 — o SDK openai só é importado em api/src/integrations/. Vale para tudo que é analisado
      // em api/ e web/ (src, testes, prisma, configs); no front o pacote nem está instalado, por
      // isso o padrão também casa o nome não resolvido.
      name: 'g7-openai-isolado',
      severity: 'error',
      from: { pathNot: '^api/src/integrations/' },
      to: { path: ['(^|/)node_modules/openai(/|$)', '^openai(/|$)'] },
    },
    {
      // G8 — nada em web/ importa arquivos de api/ (inclusive só de tipo, reexportação, import()).
      name: 'g8-front-sem-api',
      severity: 'error',
      from: { path: '^web/' },
      to: { path: '^api/' },
    },
    {
      // G9 — nenhum import circular em api/src nem em web/src: as pastas inteiras são analisadas
      // (inclusive arquivos que nenhuma entrada alcança) e ciclos só de tipo também contam.
      name: 'g9-sem-ciclos',
      severity: 'error',
      from: { path: '^(api|web)/src/' },
      to: { circular: true },
    },
    // ── Regra própria B2 (Passo 11; docs/specifications/gates/B2.md) ──────────────────────────
    // Em api/src, só repositories/ fala com o banco. Origem: api/src inteiro (produção, testes,
    // pastas novas), menos repositories/ (a camada permitida) e http/ (já coberta pela G4 para o
    // Prisma e para repositories/; sem a exclusão a mesma causa sairia duas vezes, como G4 e B2).
    // preCompilationOnly: false = só dependência de RUNTIME (import type continua permitido);
    // exige options.tsPreCompilationDeps: 'specify' (conferido por checks/config-integrity.mjs).
    {
      // Cliente do banco em runtime fora de repositories/ (ex.: job que abre o próprio PrismaClient).
      name: 'b2-prisma-fora-dos-repositorios',
      comment: 'B2: só api/src/repositories/ usa o cliente do banco. Acrescente um método a um repositório (ou crie um) e use-o; ver docs/specifications/gates/B2.md',
      severity: 'error',
      from: { path: '^api/src/', pathNot: ['^api/src/repositories/', '^api/src/http/'] },
      to: { path: ['(^|/)node_modules/(@prisma/client|\\.prisma/client)(/|$)', '^(@prisma/client|\\.prisma/client)(/|$)'], preCompilationOnly: false },
    },
    {
      // Implementação concreta de repositório usada como valor fora das raízes de composição
      // (api/src/composition.ts e as entradas de api/src/jobs/). Serviços recebem o repositório
      // pelo construtor e importam só o tipo.
      name: 'b2-repositorio-concreto-fora-da-composicao',
      comment: 'B2: o repositório concreto só é ligado em api/src/composition.ts ou na entrada do job (api/src/jobs/); receba-o pelo construtor e importe só o tipo; ver docs/specifications/gates/B2.md',
      severity: 'error',
      from: { path: '^api/src/', pathNot: ['^api/src/repositories/', '^api/src/http/', '^api/src/composition\\.ts$', '^api/src/jobs/[^/]+\\.ts$'] },
      to: { path: '^api/src/repositories/', preCompilationOnly: false },
    },
    {
      // O módulo de conexão (cliente compartilhado) é interno de repositories/, inclusive para as
      // raízes de composição: elas usam funções de repositories/ (ex.: disconnectDatabase).
      name: 'b2-conexao-fora-dos-repositorios',
      comment: 'B2: api/src/repositories/prisma.ts é interno de repositories/; use uma função exportada por repositories/ (ex.: disconnectDatabase em lifecycle.ts); ver docs/specifications/gates/B2.md',
      severity: 'error',
      from: { path: '^api/src/', pathNot: ['^api/src/repositories/', '^api/src/http/'] },
      to: { path: '^api/src/repositories/prisma\\.ts$' },
    },
  ],
  options: {
    // 'specify' (Passo 11, B2, Q-P10-03): imports só de tipo continuam no grafo (G4/G6/G8/G9 os
    // veem, como com true), mas marcados com preCompilationOnly, o que permite à B2 distinguir uso
    // em runtime do banco/repositório de dependência só de compilação (import type).
    tsPreCompilationDeps: 'specify',
    doNotFollow: { path: '(^|/)node_modules/' },
  },
}
