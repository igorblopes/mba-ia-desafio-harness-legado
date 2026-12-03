# 06 — Como demonstrar uma violação de cada regra própria

> **Passo 18 (2026-12-03):** os seis exemplos foram executados de novo, um a um, exatamente como descritos aqui e no README §7, sobre `11c9c48`: detecção pela regra esperada, código 1, restauração com `rm` e volta ao código 0 em todos ([delivery/05](../../delivery/05-documentation-validation.md)).

> Passo 11. Procedimentos **executados exatamente como estão escritos** na revisão final (EVD-P11-205). Os arquivos de exemplo ficam versionados em [`harness/violacoes/`](../../../harness/violacoes/), fora do código de produção (extensão `.modelo`, que nenhuma ferramenta analisa). Resumo no [README](../../../README.md#6-gates-próprios-b1b3).

Pré-condições comuns: na raiz de um clone (ou worktree) com as dependências instaladas (`npm run up` já instala; para só rodar os gates basta `npm ci` na raiz, em `api/` e em `web/`), `git status` limpo. O ambiente da aplicação **não** precisa estar no ar.

## Demonstração automática (todas de uma vez)

```bash
npm run gates:exemplos          # os seis exemplos, julgados pelo kit-gates/verificar.sh
npm run gates:exemplos -- B2    # só os exemplos de uma regra
```

O script copia o `kit-gates/verificar.sh` sem mudar um byte (confere o SHA-256) para uma pasta temporária junto com os exemplos e o executa contra esta cópia com `npm run gates`. O kit aplica cada exemplo, roda os gates, confere que a regra e o arquivo aparecem na mesma linha, desfaz a alteração e confere o `git status`. Resultado esperado: `6 de 6 barradas`, código 0. O `kit-gates/` não é alterado.

## Como demonstrar uma violação da regra B1

### Pré-condições

Repositório no estado conforme, `git status` limpo.

### Passo 1 — Verificar o estado inicial

```bash
npm run gates
```

Resultado esperado: `Resultado integral: APROVADO … (código 0)` e `-- Violações (0) --`.

### Passo 2 — Introduzir a violação

Arquivo novo: `web/src/api/relatorio-url.ts`

```bash
cp harness/violacoes/B1-a-url-fixa-no-front/arquivos/web/src/api/relatorio-url.ts.modelo web/src/api/relatorio-url.ts
```

Trecho introduzido:

```ts
export const RELATORIO_URL = 'http://localhost:4000/api/stats'
```

### Passo 3 — Executar os gates

```bash
npm run gates
```

Resultado esperado: código **1**, `[B1] FAIL`, e no fim:

```text
G10 web/src/api/relatorio-url.ts
B1 web/src/api/relatorio-url.ts
```

A linha `G10` aparece porque o arquivo novo não é usado por ninguém (a G10 também vale); a linha que demonstra a regra própria é a `B1`. O diagnóstico da B1 (seção `-- Diagnósticos --`) mostra o arquivo, a linha e a orientação: `"http://localhost:4000/api/stats" é valor da cópia (…) fixo fora de web/src/config/. Cada cópia tem o próprio endereço…`.

### Passo 4 — Restaurar a alteração

```bash
rm web/src/api/relatorio-url.ts
```

### Passo 5 — Executar novamente

```bash
npm run gates
```

Resultado esperado: `APROVADO`, código 0, `git status` limpo.

## Como demonstrar uma violação da regra B2

### Pré-condições

Repositório no estado conforme, `git status` limpo.

### Passo 1 — Verificar o estado inicial

`npm run gates` → `APROVADO`, código 0.

### Passo 2 — Introduzir a violação

Arquivo novo: `api/src/jobs/contagem-falhas.ts`

```bash
cp harness/violacoes/B2-a-job-com-prisma/arquivos/api/src/jobs/contagem-falhas.ts.modelo api/src/jobs/contagem-falhas.ts
```

Trecho introduzido:

```ts
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
export async function contarFalhas() {
  return prisma.ticket.count({ where: { triageStatus: 'failed' } })
}
```

### Passo 3 — Executar os gates

`npm run gates` → código **1**, `[B2] FAIL`, e no fim:

```text
G10 api/src/jobs/contagem-falhas.ts
B2 api/src/jobs/contagem-falhas.ts
```

### Passo 4 — Restaurar a alteração

```bash
rm api/src/jobs/contagem-falhas.ts
```

### Passo 5 — Executar novamente

`npm run gates` → `APROVADO`, código 0.

## Como demonstrar uma violação da regra B3

### Pré-condições

Repositório no estado conforme, `git status` limpo.

### Passo 1 — Verificar o estado inicial

`npm run gates` → `APROVADO`, código 0.

### Passo 2 — Introduzir a violação

Arquivo novo: `web/src/pages/ExportarPage.tsx`

```bash
cp harness/violacoes/B3-a-fetch-na-pagina/arquivos/web/src/pages/ExportarPage.tsx.modelo web/src/pages/ExportarPage.tsx
```

Trecho introduzido:

```ts
import { API_URL } from '../config/env'
export async function exportar() {
  const res = await fetch(`${API_URL}/api/tickets`)
  return res.json()
}
```

### Passo 3 — Executar os gates

`npm run gates` → código **1**, `[B3] FAIL`, e no fim:

```text
G10 web/src/pages/ExportarPage.tsx
B3 web/src/pages/ExportarPage.tsx
```

O diagnóstico mostra dois achados no mesmo arquivo: o import de `API_URL` (linha 3) e o `fetch` (linha 6).

### Passo 4 — Restaurar a alteração

```bash
rm web/src/pages/ExportarPage.tsx
```

### Passo 5 — Executar novamente

`npm run gates` → `APROVADO`, código 0.

## Segundos exemplos (mesmo procedimento)

| Exemplo | Arquivo criado | Trecho | Linhas esperadas |
|---|---|---|---|
| `B1-b-pasta-fixa-no-servico` | `api/src/services/espelho-anexos.ts` | `path.join('/tmp/balcao/espelho', nome)` | `B1 api/src/services/espelho-anexos.ts`, `G10 api/src/services/espelho-anexos.ts` |
| `B2-b-servico-com-repositorio-concreto` | `api/src/services/relatorio-service.ts` | `import { ticketRepository } from '../repositories/ticket-repository'` usado como valor | `B2 api/src/services/relatorio-service.ts`, `G10 api/src/services/relatorio-service.ts` |
| `B3-b-sessao-no-componente` | `web/src/components/Sessao.tsx` | `window.localStorage.getItem('token')` | `B3 web/src/components/Sessao.tsx`, `G10 web/src/components/Sessao.tsx` |

Para cada um: `cp harness/violacoes/<exemplo>/arquivos/<arquivo>.modelo <arquivo>`, `npm run gates` (código 1), `rm <arquivo>`, `npm run gates` (código 0).

## Resultado da validação prática

Executado na revisão final (EVD-P11-205): para B1, B2 e B3, `npm run gates` aprovado (0) → violação introduzida pelo `cp` do README → código 1 com a linha `G10` e a linha da regra → `rm` → código 0 → `git status` vazio. Os seis exemplos pelo juiz do kit: 6/6 barradas, código 0 (EVD-P11-203).
