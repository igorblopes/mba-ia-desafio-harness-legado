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
  ],
  options: {
    tsPreCompilationDeps: true,
    doNotFollow: { path: '(^|/)node_modules/' },
  },
}
