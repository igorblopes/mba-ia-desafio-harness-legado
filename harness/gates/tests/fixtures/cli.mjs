#!/usr/bin/env node
// CLI de TESTE do executor: mesmo runCli() do comando oficial, mas com um catálogo controlado.
// Uso: node cli.mjs <raiz-de-teste> <catalogo.mjs> [opções do executor]
// Só existe em harness/gates/tests/; o comando oficial (run.mjs) não aceita catálogo externo.
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { runCli } from '../../lib/engine.mjs'

const [root, catalogFile, ...rest] = process.argv.slice(2)
process.argv = [process.argv[0], process.argv[1], ...rest]
const mod = await import(pathToFileURL(path.resolve(catalogFile)).href)
await runCli({
  ctx: { root: path.resolve(root), instanceId: 'teste', warnings: [], errors: [] },
  catalog: { rules: mod.rules, units: mod.units },
  official: mod.official,
})
