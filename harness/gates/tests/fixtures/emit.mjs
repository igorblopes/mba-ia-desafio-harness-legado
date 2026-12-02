#!/usr/bin/env node
// Ferramenta FICTÍCIA, usada só pelos testes do executor (nunca pelo catálogo oficial).
// Simula comportamentos de ferramentas reais para provar a ORQUESTRAÇÃO (não a semântica de
// nenhuma regra). Cada argumento é uma ação, executada em ordem:
//   --stdout <texto>        escreve no stdout          --stderr <texto>   escreve no stderr
//   --finding <json>        escreve "FINDING <json>" no stdout (lido pelo adaptador de teste)
//   --scanned <n>           escreve "SCANNED <n>" no stdout
//   --cwd                   escreve "CWD <diretório atual>"
//   --pid                   escreve "PID <pid>"
//   --grandchild            inicia um neto que dorme 60 s e escreve "GRANDCHILD <pid>"
//   --write <arquivo>       grava um artefato (ex.: dentro de {tmp})
//   --sleep <ms>            espera                      --kill-self <sinal> encerra-se com o sinal
//   --flood <MiB>           escreve MiB de saída       --exit <código>     sai com o código (padrão 0)
import { spawn } from 'node:child_process'
import fs from 'node:fs'

const a = process.argv.slice(2)
let code = 0
for (let i = 0; i < a.length; i++) {
  const k = a[i]
  const v = a[i + 1]
  if (k === '--stdout') (process.stdout.write(`${v}\n`), i++)
  else if (k === '--stderr') (process.stderr.write(`${v}\n`), i++)
  else if (k === '--finding') (process.stdout.write(`FINDING ${v}\n`), i++)
  else if (k === '--scanned') (process.stdout.write(`SCANNED ${v}\n`), i++)
  else if (k === '--cwd') process.stdout.write(`CWD ${process.cwd()}\n`)
  else if (k === '--pid') process.stdout.write(`PID ${process.pid}\n`)
  else if (k === '--grandchild') {
    const g = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { stdio: 'ignore' })
    process.stdout.write(`GRANDCHILD ${g.pid}\n`)
  } else if (k === '--write') (fs.writeFileSync(v, `artefato ${process.pid}\n`), i++)
  else if (k === '--sleep') (await new Promise((r) => setTimeout(r, Number(v))), i++)
  else if (k === '--kill-self') (process.kill(process.pid, v), await new Promise((r) => setTimeout(r, 5000)), i++)
  else if (k === '--flood') {
    const chunk = 'x'.repeat(1024 * 1024)
    for (let n = 0; n < Number(v); n++) process.stdout.write(chunk)
    i++
  } else if (k === '--exit') (code = Number(v), i++)
  else (process.stderr.write(`emit.mjs: argumento desconhecido ${k}\n`), (code = 99))
}
process.exitCode = code
