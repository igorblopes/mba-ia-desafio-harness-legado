// Cópia descartável da REVISÃO CANDIDATA: clone do HEAD da origem + as alterações ainda não
// commitadas dela (modificadas, novas não ignoradas e removidas), commitadas só no clone.
// Assim os testes exercitam exatamente o que está na cópia de trabalho, sem levar arquivos
// ignorados (.env, node_modules, .balcao) — como um clone novo do avaliador.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const git = (cwd, args) => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim(), stdout: (r.stdout || '').trim() }
}

export function makeCandidate(source, dest) {
  const c = git(path.dirname(dest), ['clone', '-q', '--no-hardlinks', source, dest])
  if (c.code !== 0) throw new Error(`git clone falhou: ${c.out}`)
  const changed = git(source, ['ls-files', '-m', '-o', '--exclude-standard', '-z']).stdout.split('\0').filter(Boolean)
  const deleted = new Set(git(source, ['ls-files', '-d', '-z']).stdout.split('\0').filter(Boolean))
  let n = 0
  for (const f of changed) {
    if (deleted.has(f)) continue
    fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true })
    fs.copyFileSync(path.join(source, f), path.join(dest, f))
    n++
  }
  for (const f of deleted) {
    fs.rmSync(path.join(dest, f), { force: true })
    n++
  }
  if (n) {
    git(dest, ['add', '-A'])
    const cm = git(dest, ['-c', 'user.name=harness-test', '-c', 'user.email=harness-test@localhost', 'commit', '-q', '--no-verify', '-m', 'candidato: alterações não commitadas da origem'])
    if (cm.code !== 0) throw new Error(`commit do candidato falhou: ${cm.out}`)
  }
  return {
    baseHead: git(source, ['rev-parse', '--short', 'HEAD']).stdout,
    head: git(dest, ['rev-parse', '--short', 'HEAD']).stdout,
    overlaid: n,
  }
}
