// Ativação do hook de pre-commit (ADR-011, Passo 11): a subida grava core.hooksPath=.githooks
// na configuração do repositório (vale para o clone e para todas as worktrees dele), sem
// instalar nada e sem copiar arquivos para .git/hooks. Idempotente.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { OpError } from './output.mjs'

export const HOOKS_DIR = '.githooks'

export function activateHooks(root) {
  const hook = path.join(root, HOOKS_DIR, 'pre-commit')
  if (!fs.existsSync(hook)) throw new OpError('hook', `${HOOKS_DIR}/pre-commit não existe nesta cópia`, { fix: 'Restaure o arquivo do repositório (git checkout -- .githooks/pre-commit).' })
  const git = (args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  const current = git(['config', '--get', 'core.hooksPath']).stdout.trim()
  let changed = false
  if (current !== HOOKS_DIR) {
    const r = git(['config', 'core.hooksPath', HOOKS_DIR])
    if (r.status !== 0) throw new OpError('hook', 'não foi possível gravar core.hooksPath', { details: r.stderr, fix: 'Confira se a pasta é um repositório Git (clone ou worktree).' })
    changed = true
  }
  // No Linux/macOS o Git ignora um hook sem permissão de execução (só avisa). O arquivo precisa
  // estar versionado como executável (modo 100755, `git update-index --chmod=+x`); commitado pelo
  // Windows ele fica 100644 (INC-010). Aqui só se confere e avisa, sem alterar o modo (alterar
  // sujaria o git status).
  let executable = true
  if (process.platform !== 'win32') {
    try {
      fs.accessSync(hook, fs.constants.X_OK)
    } catch {
      executable = false
    }
  }
  return { changed, previous: current, executable }
}
