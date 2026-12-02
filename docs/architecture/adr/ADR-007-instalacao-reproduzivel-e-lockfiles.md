# ADR-007 — Instalação reproduzível e lockfiles

## Status

Proposto (2026-12-01). Validação nos Passos 4, 5 e 19.

## Contexto

Os três lockfiles v3 estão íntegros (discovery/07 §5), mas README e `CLAUDE.md` mandam `npm install`, que pode reescrevê-los (R-17); o kit exige `git status` limpo.

## Requisitos relacionados

RO-08*, RO-11*, RF-01, CA-AMB-01.

## Forças arquiteturais

Reprodutibilidade; tempo de re-subida; integridade do working tree.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| `npm install` | Pode reescrever o lock |
| **`npm ci` com carimbo (hash do lock + versão do Node)** | Respeita o lock; pula se nada mudou |
| `npm ci --ignore-scripts` | Quebra o Prisma (engines no postinstall) |
| pnpm/yarn | Troca de gerenciador sem requisito |

## Decisão

`npm ci --no-audit --no-fund` na raiz, `api/` e `web/` quando `node_modules` falta ou o carimbo em `.balcao/install/` diverge; processos da cópia são parados antes de reinstalar. Mudanças intencionais de dependência (G10) só no Passo 9, com revisão do diff do lock.

## Justificativa

Única forma padrão do npm que garante instalação igual ao lock.

## Consequências positivas

- Lockfiles nunca alterados pela subida.
- Re-subida rápida.

## Consequências negativas

- `npm ci` apaga `node_modules` ao reinstalar.

## Riscos

R-17, R-27, R-35.

## Estratégia de validação

REP-01, REP-04, REP-05, REP-14.

## Referências

[08](../08-reproducibility-strategy.md), T-06.

## Atualização do Passo 5 (2026-12-02)

Implementado e **validado em Linux** (status mantido Proposto até o Passo 19). Ajustes: o carimbo também guarda o hash do `package.json`, a versão do npm e a plataforma; a validade exige `node_modules/.package-lock.json` (escrito pelo npm ao fim de uma instalação completa), não só a pasta; o SHA-256 do lockfile é comparado antes e depois de cada `npm ci`. A raiz só é instalada quando tiver lockfile (Passo 7). Validação: OP-01, OP-02, OP-10, OP-29; hashes iguais em todo o ciclo ([infrastructure/05 §5](../../infrastructure/05-reproducibility-evidence.md)).
