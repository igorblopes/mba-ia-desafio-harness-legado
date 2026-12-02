// Verificação executável dos pré-requisitos (architecture/05 §1).
// Nada é instalado automaticamente: cada falha diz o que era esperado, o que foi
// encontrado e como resolver, e a subida termina com código 2 antes de criar recursos.
import fs from 'node:fs'
import path from 'node:path'
import { capture } from './exec.mjs'
import { EXIT, OpError, out } from './output.mjs'
import { paths, root } from './context.mjs'

const MIN_NODE = [22, 12, 0]

function versionAtLeast(version, min) {
  const parts = version.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < 3; i++) {
    if (parts[i] > min[i]) return true
    if (parts[i] < min[i]) return false
  }
  return true
}

function fail(name, expected, found, fix) {
  return { ok: false, name, expected, found, fix }
}

// `needDocker=false` permite que status/down rodem diagnóstico parcial.
export function runPreflight({ needDocker = true, quiet = false } = {}) {
  const checks = []

  // Plataforma: Windows nativo não foi validado (Q-27). Apenas aviso, conforme architecture/05.
  if (process.platform === 'win32') {
    out.warn(
      'Windows nativo não foi validado (Q-27 em aberto). Use WSL 2 com o clone dentro do Linux; ' +
        'a gestão de processos depende de "ps" e de grupos de processos POSIX.',
    )
  }

  // Node.js — a versão pode ser simulada apenas para teste do próprio verificador.
  const nodeVersion = process.env.BALCAO_PRECHECK_FAKE_NODE_VERSION || process.version
  checks.push(
    versionAtLeast(nodeVersion, MIN_NODE)
      ? { ok: true, name: 'Node.js', found: nodeVersion }
      : fail('Node.js', `>= ${MIN_NODE.join('.')} (mínimo efetivo de vite@8/vitest@5, R-31)`, nodeVersion,
          'Instale o Node.js 22 LTS (ex.: "nvm install 22 && nvm use 22"; há um .nvmrc na raiz).'),
  )

  // npm — usa o npm que está chamando o script quando disponível.
  const npm = capture('npm', ['--version'])
  checks.push(
    npm.code === 0
      ? { ok: true, name: 'npm', found: npm.stdout }
      : fail('npm', 'npm no PATH (vem com o Node.js)', npm.error ? 'não encontrado' : npm.stderr,
          'Reinstale o Node.js 22 com o npm incluído.'),
  )

  // Git e cópia de trabalho: a raiz calculada pelo script precisa ser a raiz do Git.
  const git = capture('git', ['rev-parse', '--show-toplevel'], { cwd: root })
  let gitRoot = null
  if (git.code === 0) {
    try {
      gitRoot = fs.realpathSync(git.stdout)
    } catch {
      gitRoot = git.stdout
    }
  }
  checks.push(
    git.code === 0 && gitRoot === root
      ? { ok: true, name: 'Git', found: `cópia de trabalho em ${root}` }
      : fail('Git', `"${root}" ser a raiz de uma cópia de trabalho Git`,
          git.error ? 'git não encontrado' : git.code === 0 ? `raiz do Git é ${gitRoot}` : git.stderr || 'não é repositório Git',
          'Instale o Git e execute o comando dentro de um clone do repositório.'),
  )

  // ps: usado para validar a propriedade dos processos antes de sinalizá-los.
  if (process.platform !== 'win32') {
    const ps = capture('ps', ['-o', 'pid=', '-p', String(process.pid)])
    checks.push(
      ps.code === 0
        ? { ok: true, name: 'ps', found: 'disponível' }
        : fail('ps', 'comando "ps" (procps)', 'não encontrado', 'Instale o pacote procps (Linux).'),
    )
  }

  // Arquivos versionados indispensáveis.
  const required = [paths.composeFile, paths.envExample,
    path.join(paths.api, 'package-lock.json'), path.join(paths.web, 'package-lock.json')]
  const missing = required.filter((f) => !fs.existsSync(f))
  checks.push(
    missing.length === 0
      ? { ok: true, name: 'Arquivos do repositório', found: 'compose, .env.example e lockfiles presentes' }
      : fail('Arquivos do repositório', 'arquivos versionados presentes', `ausentes: ${missing.map((f) => path.relative(root, f)).join(', ')}`,
          'Restaure os arquivos com "git checkout -- <arquivo>" ou clone novamente.'),
  )

  if (needDocker) {
    const docker = capture('docker', ['--version'])
    checks.push(
      docker.code === 0
        ? { ok: true, name: 'Docker', found: docker.stdout.replace(/^Docker version /, '') }
        : fail('Docker', 'Docker CLI no PATH', 'não encontrado', 'Instale o Docker Engine ou Docker Desktop.'),
    )
    if (docker.code === 0) {
      const compose = capture('docker', ['compose', 'version', '--short'])
      checks.push(
        compose.code === 0
          ? { ok: true, name: 'Docker Compose', found: `v${compose.stdout.replace(/^v/, '')}` }
          : fail('Docker Compose', 'plugin Compose v2 ("docker compose")', compose.stderr || 'indisponível',
              'Instale o plugin docker-compose-plugin (Compose v2).'),
      )
      const info = capture('docker', ['info', '--format', '{{.ServerVersion}}'])
      checks.push(
        info.code === 0 && info.stdout
          ? { ok: true, name: 'Docker daemon', found: `acessível (servidor ${info.stdout})` }
          : fail('Docker daemon', 'daemon em execução e acessível sem sudo',
              (info.stderr || 'sem resposta').split('\n')[0],
              'Inicie o Docker (Docker Desktop ou "sudo systemctl start docker") e garanta acesso do seu usuário ao socket.'),
      )
    }
  }

  for (const c of checks) {
    if (!quiet || !c.ok) out.step('PRECHECK', `${c.name}: ${c.ok ? 'OK' : 'FAIL'}${c.found && c.ok ? ` (${c.found})` : ''}`)
  }
  const failed = checks.filter((c) => !c.ok)
  if (failed.length) {
    throw new OpError('pré-requisitos', `${failed.length} pré-requisito(s) não atendido(s): ${failed.map((f) => f.name).join(', ')}`, {
      code: EXIT.PREREQ,
      expected: failed.map((f) => `${f.name}: ${f.expected}`).join(' | '),
      found: failed.map((f) => `${f.name}: ${f.found}`).join(' | '),
      fix: failed.map((f) => f.fix).join(' '),
    })
  }
  return { node: nodeVersion, npm: npm.stdout }
}
