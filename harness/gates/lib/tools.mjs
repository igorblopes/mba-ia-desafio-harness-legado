// Resolução das ferramentas e pré-condições de cada unidade (preflight).
//
// Política (docs/gates/02-gate-execution-contract.md §3):
//   - só dependências LOCAIS da cópia: <raiz>/<from>/node_modules/<pacote>, lidas do package.json
//     do pacote (campo "bin"); nada de PATH, npx, instalação global ou download;
//   - o arquivo resolvido precisa estar DENTRO da raiz da cópia (realpath), para não usar a
//     ferramenta de outra cópia por link simbólico;
//   - scripts versionados ({ script }) são caminhos relativos à raiz;
//   - tudo roda com o próprio Node do executor (process.execPath), sem shell.
// Ferramenta ausente vira BLOCKED com a ação sugerida; o executor nunca instala nada.
import fs from 'node:fs'
import path from 'node:path'

function within(realRoot, file) {
  const r = path.relative(realRoot, file)
  return !(r.startsWith('..') || path.isAbsolute(r))
}

// Retorna { ok: true, file, label } ou { ok: false, reason, fix }.
export function resolveTool(tool, root) {
  const realRoot = fs.realpathSync(root)
  if (tool.script !== undefined) {
    const file = path.resolve(root, tool.script)
    if (!fs.existsSync(file)) return { ok: false, reason: `script ${tool.script} não existe`, fix: 'restaure o arquivo versionado (git status)' }
    const real = fs.realpathSync(file)
    if (!within(realRoot, real)) return { ok: false, reason: `script ${tool.script} aponta para fora da cópia (${real})`, fix: 'remova o link simbólico' }
    if (!tool.package) return { ok: true, file: real, label: `node ${tool.script}` }
    // Script que usa uma ferramenta local (Passo 15): a ferramenta passa pelo mesmo preflight.
    const dep = localPackage(tool, root, realRoot)
    if (!dep.ok) return dep
    return { ok: true, file: real, label: `node ${tool.script} (${tool.package}@${dep.manifest.version}, ${dep.where})` }
  }
  const dep = localPackage(tool, root, realRoot)
  if (!dep.ok) return dep
  const { manifest, realPkgDir, where, missing } = dep
  // "bin" pode ser um texto (o executável tem o nome do pacote, sem escopo) ou um mapa nome → arquivo.
  const bin = typeof manifest.bin === 'string' ? (String(manifest.name).split('/').pop() === tool.bin ? manifest.bin : null) : manifest.bin?.[tool.bin]
  if (!bin) return { ok: false, reason: `${tool.package}@${manifest.version} não declara o executável "${tool.bin}"`, fix: 'confira tool.bin no catálogo' }
  const file = path.resolve(realPkgDir, bin)
  if (!fs.existsSync(file)) return { ok: false, reason: `executável ${tool.bin} de ${tool.package} não encontrado (${file})`, fix: missing.fix }
  const realFile = fs.realpathSync(file)
  if (!within(realRoot, realFile)) return { ok: false, reason: `${tool.bin} aponta para fora da cópia (${realFile})`, fix: missing.fix }
  return { ok: true, file: realFile, label: `${tool.package}@${manifest.version} (${tool.bin}, ${where})` }
}

// Pacote local da cópia: <raiz>/<from>/node_modules/<pacote>, dentro da raiz (realpath).
function localPackage(tool, root, realRoot) {
  const from = tool.from || '.'
  const where = from === '.' ? 'node_modules' : `${from}/node_modules`
  const pkgDir = path.resolve(root, from, 'node_modules', tool.package)
  const pkgJson = path.join(pkgDir, 'package.json')
  const missing = {
    ok: false,
    reason: `ferramenta ${tool.package} não instalada em ${where}`,
    fix: 'instale as dependências desta cópia com "npm run up" (usa npm ci); os gates nunca instalam nada',
  }
  if (!fs.existsSync(pkgJson)) return missing
  const realPkgDir = fs.realpathSync(pkgDir)
  if (!within(realRoot, realPkgDir)) {
    return { ok: false, reason: `${where}/${tool.package} aponta para fora da cópia (${realPkgDir})`, fix: 'reinstale as dependências desta cópia com "npm run up"' }
  }
  try {
    return { ok: true, manifest: JSON.parse(fs.readFileSync(pkgJson, 'utf8')), realPkgDir, where, missing }
  } catch (e) {
    return { ok: false, reason: `package.json de ${tool.package} ilegível: ${e.message}`, fix: missing.fix }
  }
}

// Substitui os marcadores {tmp} e {root} (os únicos aceitos pelo catálogo) sem passar por shell.
export function expandArgs(args, { tmp, root }) {
  return args.map((a) => a.replace(/\{tmp\}/g, tmp).replace(/\{root\}/g, root))
}
