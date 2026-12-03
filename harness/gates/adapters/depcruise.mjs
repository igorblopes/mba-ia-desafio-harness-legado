// Adaptador do dependency-cruiser (relatório JSON em {tmp}/depcruise.json) → achados das regras
// de import: G4, G6, G7, G8 e G9 (Passos 8.4, 8.6–8.9). Configuração: .dependency-cruiser.cjs.
//
// O nome de cada regra da ferramenta começa pelo ID em minúsculas: g<n>- para as regras do
// enunciado (g4-http-sem-dados → G4) e b<n>- para as regras próprias (b2-... → B2, Passo 11). Violação de dependência: achado no arquivo de ORIGEM ("from"), com o
// destino no detalhe da mensagem. Violação de ciclo (G9): um achado POR ARQUIVO do ciclo que
// esteja em api/src ou web/src, com o caminho do ciclo no detalhe (docs/specifications/gates/G9.md).
// Fail-closed: relatório ausente/ilegível, regra com nome fora do padrão (o executor recusa regra
// não mapeada) ou arquivo de api/src ou web/src que não foi analisado → exceção → unidade ERROR.
import fs from 'node:fs'
import path from 'node:path'
import { CODE_EXT, assertCovered, listFiles } from './scope.mjs'

export const DEPCRUISE_SCOPE = ['api/src', 'web/src']

export function ruleOfDepcruise(name) {
  const m = /^([gb])(\d+)-/.exec(String(name || ''))
  if (!m) throw new Error(`regra do dependency-cruiser sem prefixo de gate: "${name}"`)
  return `${m[1].toUpperCase()}${m[2]}`
}

const typesOf = (d) => (Array.isArray(d) && d.length ? ` [${d.join(', ')}]` : '')

export function parseDepcruise({ tmp, root }) {
  const file = path.join(tmp, 'depcruise.json')
  if (!fs.existsSync(file)) throw new Error('o dependency-cruiser não gerou o relatório JSON (depcruise.json)')
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!data || !Array.isArray(data.modules) || !data.summary || !Array.isArray(data.summary.violations)) {
    throw new Error('relatório do dependency-cruiser fora do formato (modules/summary.violations)')
  }
  // Orientação das regras próprias: o "comment" da regra (B2) entra no diagnóstico, para dizer
  // ao desenvolvedor/agente qual é o caminho correto. As mensagens das G<n> não mudam.
  const guidance = new Map((data.summary.ruleSetUsed?.forbidden || []).filter((r) => /^b\d+-/.test(r.name || '') && r.comment).map((r) => [r.name, r.comment]))
  const findings = []
  for (const v of data.summary.violations) {
    const rule = ruleOfDepcruise(v.rule && v.rule.name)
    const name = v.rule.name
    if (v.type === 'cycle' || (Array.isArray(v.cycle) && v.cycle.length)) {
      const members = [v.from, ...(v.cycle || []).map((c) => (typeof c === 'string' ? c : c.name))]
      const unique = [...new Set(members)]
      const chain = `${unique.join(' -> ')} -> ${unique[0]}`
      for (const m of unique) {
        if (!DEPCRUISE_SCOPE.some((d) => m.startsWith(`${d}/`))) continue
        findings.push({ rule, file: path.join(root, m), detail: '', message: `${name}: import circular ${chain}` })
      }
      continue
    }
    const target = v.to || v.unresolvedTo || '?'
    const deps = data.modules.find((m) => m.source === v.from)?.dependencies?.find((d) => d.resolved === v.to)
    findings.push({
      rule,
      file: path.join(root, v.from),
      message: `${name}: importa ${target}${typesOf(deps && deps.dependencyTypes)}${deps && deps.module && deps.module !== target ? ` (escrito "${deps.module}")` : ''}${guidance.has(name) ? ` — ${guidance.get(name)}` : ''}`,
    })
  }
  assertCovered(DEPCRUISE_SCOPE.flatMap((d) => listFiles(root, d, CODE_EXT)), data.modules.map((m) => m.source), 'dependency-cruiser')
  return { findings, scanned: data.summary.totalCruised }
}
