#!/usr/bin/env node
// CLI de TESTE para as cópias A/B: resolve o contexto com o MESMO resolveContext() do comando
// oficial (raiz pelo caminho deste script, conferida pelo Git) e executa um catálogo controlado.
// Uso: node harness/gates/tests/fixtures/copy-cli.mjs <marcador|pacote> [opções do executor]
import { resolveContext } from '../../lib/context.mjs'
import { runCli } from '../../lib/engine.mjs'
import { parseLines } from './adapter.mjs'

const variant = process.argv[2]
process.argv.splice(2, 1)
const spec = 'harness/gates/tests/fixtures/spec-teste.md'
const units = {
  // varre api/src da cópia (escopo real da cópia, sem lista fixa de arquivos)
  marcador: { id: 'marcador', rules: ['X1'], tool: { script: 'harness/gates/tests/fixtures/marker-scan.mjs' }, cwd: 'api/src', args: [], parse: parseLines },
  // ferramenta resolvida do node_modules DA CÓPIA (instalada só na cópia A pelo teste)
  pacote: { id: 'pacote', rules: ['X1'], tool: { package: 'fake-tool', bin: 'fake-tool' }, args: ['--stdout', 'ok'], parse: parseLines },
}
if (!units[variant]) {
  console.error('uso: copy-cli.mjs <marcador|pacote> [opções]')
  process.exit(2)
}
await runCli({
  ctx: resolveContext(),
  catalog: { rules: [{ id: 'X1', title: 'Regra de teste (marcador)', spec, status: 'implemented' }], units: [units[variant]] },
  official: ['X1'],
})
