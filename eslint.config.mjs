// Configuração do ESLint dos gates G2 (lint) e G5 (leitura de ambiente) — Passo 8 — e das
// regras próprias B1 (valor de instância fixo) e B3 (rede do front fora de web/src/api) — Passo 11.
// Executada por `npm run gates` (unidade "eslint" em harness/gates/registry.mjs):
//   eslint --config eslint.config.mjs --max-warnings 0 --format json -o <tmp>/eslint.json api web
//   (sem --fix, sem cache; --config explícito: um eslint.config.* em api/ ou web/ não é usado)
// Especificações: docs/specifications/gates/G2.md, G5.md, B1.md e B3.md.
//
// Regras de ouro (enunciado, CA-GAT-04):
//   - nenhum arquivo de api/src ou web/src fica de fora (não há "ignores" de código-fonte), nem
//     por extensão: os blocos valem para .ts/.tsx/.mts/.cts e .js/.jsx/.mjs/.cjs (Passo 15);
//   - comentários de configuração/supressão (eslint-disable, /* eslint ... */) NÃO têm efeito
//     (noInlineConfig) e cada um vira problema reportado (G2);
//   - nenhuma regra obrigatória em "warn": warning também reprova (--max-warnings 0 + adaptador).
// A integridade desta configuração (regras ligadas em "error", nada ignorado) é conferida a cada
// execução por harness/gates/checks/config-integrity.mjs (unidade "config-eslint").
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'
import balcao from './harness/gates/eslint-plugin-balcao/index.mjs'

export default defineConfig(
  {
    // Gerados pelo build (vite build / tsc), nunca código-fonte. node_modules já é ignorado
    // pelo ESLint. Nada de api/src ou web/src aparece aqui.
    name: 'balcao/gerados',
    ignores: ['api/dist/**', 'web/dist/**'],
  },
  {
    name: 'balcao/supressoes',
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
  },
  {
    // G2 — todo código de api/ e web/ (src, testes, prisma/seed, configs .mts/.ts), TypeScript e
    // também JavaScript (.js/.jsx/.mjs/.cjs): um .js em api/src é código da API e o Vite compila
    // .jsx de web/src (Passo 15, DEF-ADV-01; antes o bloco só valia para TypeScript).
    name: 'balcao/g2-lint',
    files: ['api/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}', 'web/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    extends: [tseslint.configs.recommended],
    rules: {
      // Mínimo exigido pelo enunciado, explícito e em "error" (não depende do preset):
      '@typescript-eslint/no-unused-vars': [
        'error',
        { vars: 'all', args: 'after-used', caughtErrors: 'all', ignoreRestSiblings: false },
      ],
      '@typescript-eslint/no-explicit-any': ['error', { fixToUnknown: false, ignoreRestArgs: false }],
      // Supressões do TypeScript escondem erros da G1: todas proibidas, com ou sem descrição.
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true, 'ts-check': false, minimumDescriptionLength: 3 },
      ],
    },
  },
  {
    // G5 — API: process.env só em api/src/config/. A exceção é a definida pela própria regra
    // (opção "allow"), não um ignores: o arquivo de config/ continua passando pela G2.
    name: 'balcao/g5-api',
    files: ['api/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    plugins: { balcao },
    rules: { 'balcao/g5-env-access': ['error', { target: 'process.env', scope: 'api/src', allow: 'api/src/config' }] },
  },
  {
    // G5 — front: import.meta.env só em web/src/config/.
    name: 'balcao/g5-web',
    files: ['web/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    plugins: { balcao },
    rules: { 'balcao/g5-env-access': ['error', { target: 'import.meta.env', scope: 'web/src', allow: 'web/src/config' }] },
  },
  {
    // B1 (regra própria, Passo 11) — endereço, porta, URL de banco e pasta de dados só como valor
    // fixo em config/. Mesma técnica da G5: a exceção é a opção "allow" da própria regra.
    name: 'balcao/b1',
    files: ['api/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}', 'web/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    plugins: { balcao },
    rules: { 'balcao/b1-valor-de-instancia-fixo': ['error', { scope: ['api/src', 'web/src'], allow: ['api/src/config', 'web/src/config'] }] },
  },
  {
    // B3 (regra própria, Passo 11) — rede (fetch, XHR, WebSocket, EventSource, pacotes HTTP),
    // sessão (localStorage/sessionStorage) e API_URL do front só em web/src/api/. A exceção
    // (web/src/api e web/src/config) é a opção "allow" da própria regra, não um ignores.
    name: 'balcao/b3',
    files: ['web/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    plugins: { balcao },
    rules: { 'balcao/b3-rede-fora-da-camada-api': ['error', { scope: 'web/src', allow: ['web/src/api', 'web/src/config'] }] },
  },
)
