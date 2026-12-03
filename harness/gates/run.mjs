#!/usr/bin/env node
// npm run gates — comando público e único dos gates do Balcão (ADR-009).
// Roda TODAS as regras do catálogo oficial (harness/gates/registry.mjs), sem parar na primeira
// falha, e termina com a lista "<ID> <arquivo> [detalhe]" das violações.
// Não aceita outro catálogo (nem por opção nem por variável de ambiente): o catálogo e o
// conjunto exigido (G1..G10 do enunciado + regras próprias B1..B3, Passo 11) são fixos aqui, assim
// como as unidades que as verificam (REQUIRED_UNITS, Passo 15).
// Uso e códigos: node harness/gates/run.mjs --help · docs/gates/04-result-and-exit-code-policy.md
import { REQUIRED_RULES, REQUIRED_UNITS } from './lib/catalog.mjs'
import { resolveContext } from './lib/context.mjs'
import { runCli } from './lib/engine.mjs'
import * as registry from './registry.mjs'

await runCli({
  ctx: resolveContext(),
  catalog: { rules: registry.rules, units: registry.units },
  official: REQUIRED_RULES,
  // Passo 15 (DEF-ADV-08): além das regras, as unidades que as verificam não podem sumir nem mudar.
  requiredUnits: REQUIRED_UNITS,
})
