// Contexto da execução (Context Resolver): qual cópia está sendo verificada.
//
// Contrato do Passo 6 (docs/isolation/10-isolation-summary.md §5):
//   - a raiz vem do caminho do PRÓPRIO script (realpath), não do diretório corrente;
//   - é conferida com `git rev-parse --show-toplevel` executado nessa raiz;
//   - a identidade vem só de resolveIdentity() (harness/env/lib/instance.mjs), sem recálculo;
//   - nada depende do ambiente da aplicação estar no ar (.env, Docker, .balcao/).
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { root as scriptRoot } from '../../env/lib/context.mjs'
import { resolveIdentity, rootKey } from '../../env/lib/instance.mjs'

// Resultado: { root, instanceId, cwd, cwdInside, warnings, errors }
export function resolveContext({ cwd = process.cwd(), env = process.env } = {}) {
  const root = scriptRoot
  const errors = []
  const warnings = []
  for (const rel of ['package.json', 'api/package.json', 'web/package.json', 'harness/gates/registry.mjs']) {
    if (!fs.existsSync(path.join(root, rel))) errors.push(`${rel} não encontrado em ${root}: o executor não está dentro de uma cópia do Balcão`)
  }
  const git = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' })
  if (git.error) errors.push(`git não pôde ser executado (${git.error.code || git.error.message}); a raiz da cópia não pôde ser conferida`)
  else if (git.status !== 0) errors.push(`${root} não é um repositório Git: ${(git.stderr || '').trim()}`)
  else {
    let top = git.stdout.trim()
    try {
      top = fs.realpathSync(top)
    } catch {
      // mantém o texto do git
    }
    if (rootKey(top) !== rootKey(root)) errors.push(`a raiz do Git (${top}) difere da raiz do executor (${root})`)
  }
  const identity = resolveIdentity(env)
  for (const e of identity.errors) warnings.push(`${e}; usando o id calculado pelo caminho`)
  let realCwd = cwd
  try {
    realCwd = fs.realpathSync(cwd)
  } catch {
    // diretório corrente removido: segue com o texto
  }
  const rel = path.relative(root, realCwd)
  const cwdInside = !(rel.startsWith('..') || path.isAbsolute(rel))
  if (!cwdInside) warnings.push(`o diretório atual (${realCwd}) está fora desta cópia; a verificação usa a cópia do executor (${root})`)
  return { root, instanceId: identity.id, cwd: realCwd, cwdInside, warnings, errors }
}
