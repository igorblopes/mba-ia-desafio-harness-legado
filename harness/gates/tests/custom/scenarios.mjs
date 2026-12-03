// Cenários de efetividade das regras próprias B1, B2 e B3 (Passo 11). Executados por
// ../custom-gates.test.mjs com o motor de ../scenario-suite.mjs: cópia descartável da revisão
// candidata, COMANDO OFICIAL (run.mjs, catálogo e configurações reais) com --only, comparação com
// a linha de base da regra (que precisa ser PASS: o código real está conforme) e restauração.
//
// IDs das especificações (docs/specifications/gates/B<n>.md §5): POS (válido aceito), NEG
// (violação representativa), GEN (variação: arquivo/pasta nova, outra sintaxe), ERR (configuração
// enfraquecida ou ferramenta ausente → código 2) e IND (independência: G1..G10 PASS, só B<n> FAIL).
// Nenhum cenário copia os exemplos versionados de harness/violacoes/ (eles são validados pelo juiz
// do kit, `npm run gates:exemplos`), exceto NEG-001/NEG-002, que os reproduzem de propósito.
import fs from 'node:fs'
import path from 'node:path'

const G = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10']
const hidePackage = (dir, pkg) => (copy) => {
  const from = path.join(copy, dir, 'node_modules', pkg)
  const to = `${from}.escondido`
  fs.renameSync(from, to)
  return () => fs.renameSync(to, from)
}
const exemplo = (nome, rel) => ({ [rel]: fs.readFileSync(new URL(`../../../violacoes/${nome}/arquivos/${rel}.modelo`, import.meta.url), 'utf8') })
const B1_RULE = "'balcao/b1-valor-de-instancia-fixo': ['error'"
const B3_RULE = "'balcao/b3-rede-fora-da-camada-api': ['error'"

export const scenarios = [
  // ───────────────────────────── B1 — valor de instância fixo fora de config/ ─────────────────────────────
  { id: 'B1-POS-001', rules: ['B1'], kind: 'pos', title: 'código atual (linha de base PASS) sem nenhuma alteração' },
  {
    id: 'B1-POS-002',
    rules: ['B1'],
    kind: 'pos',
    title: 'log com porta interpolada em arquivo novo',
    files: { 'api/src/services/aviso-subida.ts': 'export function avisoDeSubida(porta: number): string {\n  return `API rodando em http://localhost:${porta}`\n}\n' },
    absent: ['api/src/services/aviso-subida.ts'],
  },
  {
    id: 'B1-POS-003',
    rules: ['B1'],
    kind: 'pos',
    title: 'valor fixo dentro de api/src/config/ (exceção definida pela regra)',
    files: { 'api/src/config/padroes.ts': "export const PADRAO_API = 'http://localhost:9999'\nexport const PADRAO_PASTA = '/tmp/balcao/outra'\nexport const PADRAO_PORTA = { port: 4100 }\n" },
    absent: ['api/src/config/padroes.ts'],
  },
  {
    id: 'B1-POS-004',
    rules: ['B1'],
    kind: 'pos',
    title: 'limite: URL relativa, "localhost" sem porta, versão, horário, URL sem porta e comentário com URL fixa',
    files: {
      'web/src/api/rotas.ts':
        "// referência histórica: http://localhost:4000/api (comentário não conta)\nexport const ROTA_CHAMADOS = '/api/tickets'\nexport const TEXTO = 'servidor sem porta: localhost'\nexport const VERSAO = '1.2.3'\nexport const HORA = '12:30'\nexport const AJUDA = 'https://exemplo.com/ajuda'\n",
    },
    absent: ['web/src/api/rotas.ts'],
  },
  { id: 'B1-NEG-001', rules: ['B1'], kind: 'neg', title: 'exemplo B1-a: URL fixa da API no front', files: exemplo('B1-a-url-fixa-no-front', 'web/src/api/relatorio-url.ts'), expect: ['B1 web/src/api/relatorio-url.ts'] },
  { id: 'B1-NEG-002', rules: ['B1'], kind: 'neg', title: 'exemplo B1-b: pasta de dados fixa num serviço', files: exemplo('B1-b-pasta-fixa-no-servico', 'api/src/services/espelho-anexos.ts'), expect: ['B1 api/src/services/espelho-anexos.ts'] },
  {
    id: 'B1-NEG-003',
    rules: ['B1'],
    kind: 'neg',
    title: 'origem de CORS fixa num módulo novo da camada HTTP',
    files: { 'api/src/http/cors-extra.ts': "import cors from 'cors'\n\nexport const corsExtra = cors({ origin: 'http://localhost:5173' })\n" },
    expect: ['B1 api/src/http/cors-extra.ts'],
  },
  {
    id: 'B1-NEG-004',
    rules: ['B1'],
    kind: 'neg',
    title: 'listen(4000) num servidor auxiliar',
    files: { 'api/src/servidor-extra.ts': "import express from 'express'\n\nexpress().listen(4000)\n" },
    expect: ['B1 api/src/servidor-extra.ts'],
  },
  {
    id: 'B1-NEG-005',
    rules: ['B1'],
    kind: 'neg',
    title: 'URL de conexão de banco num repositório',
    files: { 'api/src/repositories/conexao-relatorios.ts': "export const URL_RELATORIOS = 'postgresql://balcao:balcao@localhost:5432/relatorios'\n" },
    expect: ['B1 api/src/repositories/conexao-relatorios.ts'],
  },
  {
    id: 'B1-GEN-001',
    rules: ['B1'],
    kind: 'gen',
    title: 'pasta nova no front com 127.0.0.1 e porta',
    files: { 'web/src/painel/fonte.ts': "export const FONTE = 'http://127.0.0.1:4010/eventos'\n" },
    expect: ['B1 web/src/painel/fonte.ts'],
  },
  {
    id: 'B1-GEN-002',
    rules: ['B1'],
    kind: 'gen',
    title: '[::1] e 0.0.0.0 com porta numa integração',
    files: { 'api/src/integrations/espelho.ts': "export const ALVOS = ['ws://[::1]:4001', '0.0.0.0:8080']\n" },
    expect: ['B1 api/src/integrations/espelho.ts'],
  },
  {
    id: 'B1-GEN-003',
    rules: ['B1'],
    kind: 'gen',
    title: 'host não local com porta fixa (nome de serviço)',
    files: { 'api/src/integrations/notificador.ts': "export const NOTIFICADOR_URL = 'http://notificador:7070/enviar'\n" },
    expect: ['B1 api/src/integrations/notificador.ts'],
  },
  {
    id: 'B1-GEN-004',
    rules: ['B1'],
    kind: 'gen',
    title: 'template literal com porta fixa e caminho interpolado; porta como ${número}',
    files: {
      'web/src/utils/links.ts': 'export const anexo = (id: string) => `http://localhost:4000/api/attachments/${id}`\n',
      'web/src/utils/porta.ts': 'export const front = `http://localhost:${5173}`\n',
    },
    expect: ['B1 web/src/utils/links.ts', 'B1 web/src/utils/porta.ts'],
  },
  {
    id: 'B1-GEN-005',
    rules: ['B1'],
    kind: 'gen',
    title: 'componente .tsx (atributo JSX) e arquivo de teste',
    files: {
      'web/src/components/LinkSaude.tsx': 'export function LinkSaude() {\n  return <a href="http://localhost:4000/api/health">saúde</a>\n}\n',
      'api/src/services/saude.test.ts': "import { it } from 'vitest'\n\nconst BASE = 'localhost:4000'\nit('usa a base', () => void BASE)\n",
    },
    expect: ['B1 web/src/components/LinkSaude.tsx', 'B1 api/src/services/saude.test.ts'],
  },
  {
    id: 'B1-GEN-006',
    rules: ['B1'],
    kind: 'gen',
    title: '{ port: 5173 } e atribuição x.port = 4000',
    files: {
      'web/src/utils/servidor.ts': 'export const opcoes = { host: true, port: 5173 }\n',
      'api/src/utils/servidor.ts': 'export function ajustar(o: { port: number }) {\n  o.port = 4000\n  return o\n}\n',
    },
    expect: ['B1 web/src/utils/servidor.ts', 'B1 api/src/utils/servidor.ts'],
  },
  {
    id: 'B1-GEN-007',
    rules: ['B1'],
    kind: 'gen',
    title: 'alteração num arquivo existente (client.ts) com padrão fixo de fallback',
    edit: { 'web/src/api/client.ts': (t) => t.replace('fetch(`${API_URL}/api${path}`', "fetch(`${API_URL || 'http://localhost:4000'}/api${path}`") },
    expect: ['B1 web/src/api/client.ts'],
  },
  {
    id: 'B1-ERR-001',
    rules: ['B1'],
    kind: 'err',
    title: 'regra rebaixada para "warn" → ERROR pela integridade',
    edit: { 'eslint.config.mjs': (t) => t.replace(B1_RULE, "'balcao/b1-valor-de-instancia-fixo': ['warn'") },
    expectText: /b1-valor-de-instancia-fixo precisa estar em "error"/,
  },
  {
    id: 'B1-ERR-002',
    rules: ['B1'],
    kind: 'err',
    title: 'ignores cobrindo web/src/pages → ERROR (arquivo do escopo fora da análise)',
    edit: { 'eslint.config.mjs': (t) => t.replace("ignores: ['api/dist/**', 'web/dist/**']", "ignores: ['api/dist/**', 'web/dist/**', 'web/src/pages/**']") },
    expectText: /ignorado pela configuração|não foram analisados/,
  },
  {
    id: 'B1-ERR-003',
    rules: ['B1'],
    kind: 'err',
    title: 'exceção "allow" ampliada além de config/ → ERROR',
    edit: { 'eslint.config.mjs': (t) => t.replace("allow: ['api/src/config', 'web/src/config'] }]", "allow: ['api/src/config', 'web/src/config', 'web/src/api'] }]") },
    expectText: /b1-valor-de-instancia-fixo com opções/,
  },
  {
    id: 'B1-ERR-004',
    rules: ['B1'],
    kind: 'err',
    title: 'regra apagada da configuração → ERROR',
    edit: { 'eslint.config.mjs': (t) => t.replace(/\n {2}\{\n {4}\/\/ B1 \(regra própria[\s\S]*?\n {2}\},/, '') },
    expectText: /b1-valor-de-instancia-fixo precisa estar em "error" \(está ausente\)/,
  },
  {
    id: 'B1-ERR-005',
    rules: ['B1'],
    kind: 'err',
    title: 'ESLint ausente do node_modules da cópia → nunca PASS',
    setup: hidePackage('.', 'eslint'),
  },
  {
    id: 'B1-IND-001',
    rules: [...G, 'B1'],
    kind: 'ind',
    title: 'fallback fixo em arquivo existente: G1..G10 aprovam, só a B1 reprova',
    edit: { 'web/src/api/client.ts': (t) => t.replace('fetch(`${API_URL}/api${path}`', "fetch(`${API_URL || 'http://localhost:4000'}/api${path}`") },
    expect: ['B1 web/src/api/client.ts'],
  },

  // ───────────────────────────── B2 — banco só pelos repositórios ─────────────────────────────
  { id: 'B2-POS-001', rules: ['B2'], kind: 'pos', title: 'código atual, com o worker corrigido (linha de base PASS)' },
  {
    id: 'B2-POS-002',
    rules: ['B2'],
    kind: 'pos',
    title: 'serviço novo que depende do contrato do repositório (import sem "type", usado só como tipo)',
    files: {
      'api/src/services/contagem-service.ts':
        "import { TicketRepository } from '../repositories/ticket-repository'\n\nexport class ContagemService {\n  constructor(private readonly tickets: TicketRepository) {}\n\n  async total(): Promise<number> {\n    return (await this.tickets.list({}, 1, 1)).total\n  }\n}\n",
    },
    absent: ['api/src/services/contagem-service.ts'],
  },
  {
    id: 'B2-POS-003',
    rules: ['B2'],
    kind: 'pos',
    title: 'import type do modelo do Prisma num serviço e no domínio',
    files: {
      'api/src/services/perfil.ts': "import type { User } from '@prisma/client'\n\nexport const nomeDe = (u: User): string => u.name\n",
      'api/src/domain/modelos.ts': "import type { Ticket as TicketDoBanco } from '@prisma/client'\n\nexport type Resumo = Pick<TicketDoBanco, 'id' | 'title'>\n",
    },
    absent: ['api/src/services/perfil.ts', 'api/src/domain/modelos.ts'],
  },
  {
    id: 'B2-POS-004',
    rules: ['B2'],
    kind: 'pos',
    title: 'job novo em api/src/jobs/ (raiz de composição) ligando um repositório concreto',
    files: {
      'api/src/jobs/relatorio-diario.ts':
        "import { statsRepository } from '../repositories/stats-repository'\nimport { disconnectDatabase } from '../repositories/lifecycle'\n\nexport async function relatorio() {\n  const r = await statsRepository.countTickets()\n  await disconnectDatabase()\n  return r\n}\n",
    },
    absent: ['api/src/jobs/relatorio-diario.ts'],
  },
  { id: 'B2-NEG-001', rules: ['B2'], kind: 'neg', title: 'exemplo B2-a: job novo com o próprio PrismaClient', files: exemplo('B2-a-job-com-prisma', 'api/src/jobs/contagem-falhas.ts'), expect: ['B2 api/src/jobs/contagem-falhas.ts'] },
  {
    id: 'B2-NEG-002',
    rules: ['B2'],
    kind: 'neg',
    title: 'exemplo B2-b: serviço com o repositório concreto',
    files: exemplo('B2-b-servico-com-repositorio-concreto', 'api/src/services/relatorio-service.ts'),
    expect: ['B2 api/src/services/relatorio-service.ts'],
  },
  {
    id: 'B2-NEG-003',
    rules: ['B2'],
    kind: 'neg',
    title: 'job importando o módulo de conexão (repositories/prisma)',
    files: { 'api/src/jobs/limpeza.ts': "import { prisma } from '../repositories/prisma'\n\nexport const limpar = () => prisma.reply.deleteMany({ where: { body: '' } })\n" },
    expect: ['B2 api/src/jobs/limpeza.ts'],
  },
  {
    id: 'B2-GEN-001',
    rules: ['B2'],
    kind: 'gen',
    title: "require('@prisma/client') em pasta nova (api/src/utils/)",
    files: { 'api/src/utils/banco.ts': "const { PrismaClient } = require('@prisma/client')\n\nexport const banco = new PrismaClient()\n" },
    expect: ['B2 api/src/utils/banco.ts'],
  },
  {
    id: 'B2-GEN-002',
    rules: ['B2'],
    kind: 'gen',
    title: "import() dinâmico de repositories/prisma numa integração",
    files: { 'api/src/integrations/auditoria.ts': "export async function auditar() {\n  const { prisma } = await import('../repositories/prisma')\n  return prisma.ticket.count()\n}\n" },
    expect: ['B2 api/src/integrations/auditoria.ts'],
  },
  {
    id: 'B2-GEN-003',
    rules: ['B2'],
    kind: 'gen',
    title: "reexportação: export * from '@prisma/client' no domínio",
    files: { 'api/src/domain/banco.ts': "export * from '@prisma/client'\n" },
    expect: ['B2 api/src/domain/banco.ts'],
  },
  {
    id: 'B2-GEN-004',
    rules: ['B2'],
    kind: 'gen',
    title: 'subcaminho @prisma/client/runtime/library e .prisma/client',
    files: {
      'api/src/services/valores.ts': "import { Decimal } from '@prisma/client/runtime/library'\n\nexport const zero = new Decimal(0)\n",
      'api/src/services/cliente-gerado.ts': "import { PrismaClient } from '.prisma/client'\n\nexport const c = new PrismaClient()\n",
    },
    expect: ['B2 api/src/services/valores.ts', 'B2 api/src/services/cliente-gerado.ts'],
  },
  {
    id: 'B2-GEN-005',
    rules: ['B2'],
    kind: 'gen',
    title: 'arquivo de teste importando o repositório concreto como valor',
    files: {
      'api/src/services/contagem.extra.test.ts':
        "import { it } from 'vitest'\nimport { ticketRepository } from '../repositories/ticket-repository'\n\nit('conta', async () => {\n  await ticketRepository.list({}, 1, 1)\n})\n",
    },
    expect: ['B2 api/src/services/contagem.extra.test.ts'],
  },
  {
    id: 'B2-GEN-006',
    rules: ['B2'],
    kind: 'gen',
    title: 'reexportação do repositório concreto por um barrel em pasta nova',
    files: { 'api/src/acesso/index.ts': "export { userRepository } from '../repositories/user-repository'\n" },
    expect: ['B2 api/src/acesso/index.ts'],
  },
  {
    id: 'B2-ERR-001',
    rules: ['B2'],
    kind: 'err',
    title: "tsPreCompilationDeps de volta a true (B2 perderia a marcação de tipo) → ERROR",
    edit: { '.dependency-cruiser.cjs': (t) => t.replace("tsPreCompilationDeps: 'specify',", 'tsPreCompilationDeps: true,') },
    expectText: /tsPreCompilationDeps precisa ser 'specify'/,
  },
  {
    id: 'B2-ERR-002',
    rules: ['B2'],
    kind: 'err',
    title: 'tsPreCompilationDeps false → ERROR',
    edit: { '.dependency-cruiser.cjs': (t) => t.replace("tsPreCompilationDeps: 'specify',", 'tsPreCompilationDeps: false,') },
    expectText: /tsPreCompilationDeps precisa ser 'specify'/,
  },
  {
    id: 'B2-ERR-003',
    rules: ['B2'],
    kind: 'err',
    title: 'regra b2-* rebaixada para "warn" → ERROR',
    edit: { '.dependency-cruiser.cjs': (t) => t.replace(/(name: 'b2-prisma-fora-dos-repositorios',\n.*\n\s*severity: )'error'/, "$1'warn'") },
    expectText: /b2-prisma-fora-dos-repositorios: severity precisa ser "error"/,
  },
  {
    id: 'B2-ERR-004',
    rules: ['B2'],
    kind: 'err',
    title: 'origem ampliada com pathNot ^api/src/services/ → ERROR',
    edit: { '.dependency-cruiser.cjs': (t) => t.replace("pathNot: ['^api/src/repositories/', '^api/src/http/'] },\n      to: { path: ['(^|/)node_modules/(@prisma", "pathNot: ['^api/src/repositories/', '^api/src/http/', '^api/src/services/'] },\n      to: { path: ['(^|/)node_modules/(@prisma") },
    expectText: /b2-prisma-fora-dos-repositorios: origem/,
  },
  {
    id: 'B2-ERR-005',
    rules: ['B2'],
    kind: 'err',
    title: 'preCompilationOnly removido (import type passaria a ser acusado) → ERROR',
    edit: { '.dependency-cruiser.cjs': (t) => t.replace("to: { path: '^api/src/repositories/', preCompilationOnly: false },", "to: { path: '^api/src/repositories/' },") },
    expectText: /b2-repositorio-concreto-fora-da-composicao: to\.preCompilationOnly/,
  },
  {
    id: 'B2-ERR-006',
    rules: ['B2'],
    kind: 'err',
    title: 'dependency-cruiser ausente do node_modules da cópia → nunca PASS',
    setup: hidePackage('.', 'dependency-cruiser'),
  },
  {
    id: 'B2-IND-001',
    rules: [...G, 'B2'],
    kind: 'ind',
    title: 'worker volta a usar a conexão direto: G1..G10 aprovam, só a B2 reprova',
    edit: {
      'api/src/jobs/triage-worker.ts': (t) =>
        t
          .replace("import { triageRepository } from '../repositories/triage-repository'\n", "import { triageRepository } from '../repositories/triage-repository'\nimport { prisma } from '../repositories/prisma'\n")
          .replace('  await disconnectDatabase()\n', "  await disconnectDatabase()\n  await prisma.$disconnect()\n"),
    },
    expect: ['B2 api/src/jobs/triage-worker.ts'],
  },

  // ───────────────────────────── B3 — rede e sessão do front só em web/src/api/ ─────────────────────────────
  { id: 'B3-POS-001', rules: ['B3'], kind: 'pos', title: 'código atual, com a página de detalhe corrigida (linha de base PASS)' },
  {
    id: 'B3-POS-002',
    rules: ['B3'],
    kind: 'pos',
    title: 'página nova usando funções de web/src/api/',
    files: {
      'web/src/pages/ResumoPage.tsx':
        "import { useEffect, useState } from 'react'\nimport { getTicket, TicketDetail } from '../api/tickets'\n\nexport default function ResumoPage({ id }: { id: string }) {\n  const [t, setT] = useState<TicketDetail | null>(null)\n  useEffect(() => {\n    getTicket(id).then(setT)\n  }, [id])\n  return <p>{t?.title}</p>\n}\n",
    },
    absent: ['web/src/pages/ResumoPage.tsx'],
  },
  {
    id: 'B3-POS-003',
    rules: ['B3'],
    kind: 'pos',
    title: 'fetch, storage e API_URL dentro de web/src/api/ (arquivo novo)',
    files: {
      'web/src/api/exportacao.ts':
        "import { API_URL } from '../config/env'\nimport { getToken } from './client'\n\nexport function exportar(): Promise<Response> {\n  sessionStorage.setItem('ultimaExportacao', new Date().toISOString())\n  return fetch(`${API_URL}/api/tickets`, { headers: { Authorization: `Bearer ${getToken()}` } })\n}\n",
    },
    absent: ['web/src/api/exportacao.ts'],
  },
  {
    id: 'B3-POS-004',
    rules: ['B3'],
    kind: 'pos',
    title: 'limite: createObjectURL, window.location, tipo WebSocket, parâmetro chamado fetch, string "localStorage"',
    files: {
      'web/src/utils/arquivos.ts':
        "export type Canal = WebSocket | null\n\nexport function salvar(blob: Blob, nome: string) {\n  const url = URL.createObjectURL(blob)\n  const a = document.createElement('a')\n  a.href = url\n  a.download = nome\n  a.click()\n  URL.revokeObjectURL(url)\n}\n\nexport const irPara = (rota: string) => {\n  window.location.href = rota\n}\n\nexport const comRetentativa = (fetch: () => Promise<Response>) => fetch().catch(() => fetch())\nexport const CHAVE = 'localStorage'\n",
    },
    absent: ['web/src/utils/arquivos.ts'],
  },
  { id: 'B3-NEG-001', rules: ['B3'], kind: 'neg', title: 'exemplo B3-a: página com fetch + API_URL', files: exemplo('B3-a-fetch-na-pagina', 'web/src/pages/ExportarPage.tsx'), expect: ['B3 web/src/pages/ExportarPage.tsx'] },
  { id: 'B3-NEG-002', rules: ['B3'], kind: 'neg', title: 'exemplo B3-b: componente lendo localStorage via window', files: exemplo('B3-b-sessao-no-componente', 'web/src/components/Sessao.tsx'), expect: ['B3 web/src/components/Sessao.tsx'] },
  {
    id: 'B3-GEN-001',
    rules: ['B3'],
    kind: 'gen',
    title: 'globalThis.fetch e self["fetch"] numa página',
    files: { 'web/src/pages/status.ts': "export const ping = () => globalThis.fetch('/api/health')\nexport const pong = () => self['fetch']('/api/health')\n" },
    expect: ['B3 web/src/pages/status.ts'],
  },
  {
    id: 'B3-GEN-002',
    rules: ['B3'],
    kind: 'gen',
    title: 'XMLHttpRequest, WebSocket e EventSource num componente',
    files: {
      'web/src/components/AoVivo.tsx':
        "export function abrir() {\n  const x = new XMLHttpRequest()\n  const w = new WebSocket('ws://exemplo/ws')\n  const e = new EventSource('/api/eventos')\n  return [x, w, e]\n}\n",
    },
    expect: ['B3 web/src/components/AoVivo.tsx'],
  },
  {
    id: 'B3-GEN-003',
    rules: ['B3'],
    kind: 'gen',
    title: 'sessionStorage em utilitário novo',
    files: { 'web/src/utils/rascunho.ts': "export const guardar = (t: string) => sessionStorage.setItem('rascunho', t)\n" },
    expect: ['B3 web/src/utils/rascunho.ts'],
  },
  {
    id: 'B3-GEN-004',
    rules: ['B3'],
    kind: 'gen',
    title: 'import do módulo de configuração inteiro (namespace) num componente',
    files: { 'web/src/components/Rodape.tsx': "import * as config from '../config/env'\n\nexport const Rodape = () => <small>{config.API_URL}</small>\n" },
    expect: ['B3 web/src/components/Rodape.tsx'],
  },
  {
    id: 'B3-GEN-005',
    rules: ['B3'],
    kind: 'gen',
    title: 'pasta nova (web/src/features/) com fetch direto',
    files: { 'web/src/features/busca/buscar.ts': "export const buscar = (q: string) => fetch(`/api/tickets?q=${q}`)\n" },
    expect: ['B3 web/src/features/busca/buscar.ts'],
  },
  {
    id: 'B3-GEN-006',
    rules: ['B3'],
    kind: 'gen',
    title: 'pacote cliente HTTP (axios) importado numa página',
    files: { 'web/src/pages/integracao.ts': "import axios from 'axios'\n\nexport const listar = () => axios.get('/api/tickets')\n" },
    expect: ['B3 web/src/pages/integracao.ts'],
  },
  {
    id: 'B3-GEN-007',
    rules: ['B3'],
    kind: 'gen',
    title: 'desestruturação de window ({ localStorage })',
    files: { 'web/src/utils/sessao.ts': "const { localStorage } = window\n\nexport const usuario = () => localStorage.getItem('user')\n" },
    expect: ['B3 web/src/utils/sessao.ts'],
  },
  {
    id: 'B3-ERR-001',
    rules: ['B3'],
    kind: 'err',
    title: 'regra desligada ("off") → ERROR',
    edit: { 'eslint.config.mjs': (t) => t.replace(B3_RULE, "'balcao/b3-rede-fora-da-camada-api': ['off'") },
    expectText: /b3-rede-fora-da-camada-api precisa estar em "error"/,
  },
  {
    id: 'B3-ERR-002',
    rules: ['B3'],
    kind: 'err',
    title: 'exceção "allow" ampliada para web/src/pages → ERROR',
    edit: { 'eslint.config.mjs': (t) => t.replace("allow: ['web/src/api', 'web/src/config'] }]", "allow: ['web/src/api', 'web/src/config', 'web/src/pages'] }]") },
    expectText: /b3-rede-fora-da-camada-api com opções/,
  },
  {
    id: 'B3-ERR-003',
    rules: ['B3'],
    kind: 'err',
    title: 'bloco da B3 restrito a .tsx (files) → ERROR (sondas .ts sem a regra)',
    // Por padrão do bloco, não pelo texto exato da lista de extensões (o Passo 15 acrescentou as
    // extensões JS e a versão anterior deixou de casar: INC-006, TDD-07).
    edit: { 'eslint.config.mjs': (t) => t.replace(/(name: 'balcao\/b3',\n    files: \[)'web\/src\/\*\*\/\*\.\{[a-z,]+\}'\]/, "$1'web/src/**/*.tsx']") },
    expectText: /b3-rede-fora-da-camada-api precisa estar em "error" \(está ausente\)/,
  },
  {
    id: 'B3-IND-001',
    rules: [...G, 'B3'],
    kind: 'ind',
    title: 'página de detalhe volta a ler localStorage: G1..G10 aprovam, só a B3 reprova',
    edit: { 'web/src/pages/TicketDetailPage.tsx': (t) => t.replace('    const res = await downloadAttachment(attachment.id)\n', "    if (!localStorage.getItem('token')) return\n    const res = await downloadAttachment(attachment.id)\n") },
    expect: ['B3 web/src/pages/TicketDetailPage.tsx'],
  },
]
