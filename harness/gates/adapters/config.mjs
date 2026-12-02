// Adaptador de harness/gates/checks/config-integrity.mjs. Qualquer problema de configuração vira
// exceção → a unidade fica ERROR → as regras que ela alimenta ficam "não verificadas" e o
// resultado integral nunca é aprovado (código 2). Ver o cabeçalho do script.
export function parseConfigCheck({ stdout }) {
  const line = stdout.trim().split('\n').pop()
  let data
  try {
    data = JSON.parse(line)
  } catch {
    throw new Error('saída da verificação de configuração não é JSON')
  }
  if (!Array.isArray(data.problems) || !Number.isInteger(data.checked)) throw new Error('saída da verificação de configuração fora do formato')
  if (data.problems.length) {
    const list = data.problems.map((p) => `${p.file}: ${p.message} [afeta ${p.rule}]`).join(' ; ')
    throw new Error(`configuração de gate desligaria ou enfraqueceria regra obrigatória (${data.problems.length}): ${list}`)
  }
  return { findings: [], scanned: data.checked }
}
