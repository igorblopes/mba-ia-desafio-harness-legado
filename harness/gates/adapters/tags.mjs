// Adaptador de harness/gates/checks/knip-tags.mjs → achados da G10 (Passo 15, DEF-ADV-03).
// Uma linha por (arquivo, tag): "G10 <arquivo> @public". Fail-closed: saída que não é o JSON
// esperado vira exceção → unidade ERROR.
import path from 'node:path'

export function parseTags({ stdout, root }) {
  const line = stdout.trim().split('\n').pop()
  let data
  try {
    data = JSON.parse(line)
  } catch {
    throw new Error('saída da verificação de tags não é JSON')
  }
  if (!Array.isArray(data.findings) || !Number.isInteger(data.scanned)) throw new Error('saída da verificação de tags fora do formato')
  const findings = data.findings.map((f) => ({
    rule: 'G10',
    file: path.join(root, f.file),
    detail: f.tag,
    line: f.line,
    message: `tag ${f.tag}: o knip deixa de reportar o export marcado (supressão da G10; use o export ou apague-o)`,
  }))
  return { findings, scanned: data.scanned }
}
