// Plugin ESLint local do harness do Balcão. Regras (o prefixo do nome é o ID do gate; o
// adaptador harness/gates/adapters/eslint.mjs usa esse prefixo para atribuir o achado):
//   balcao/g5-env-access                 G5 (Passo 8.5)  docs/specifications/gates/G5.md
//   balcao/b1-valor-de-instancia-fixo    B1 (Passo 11)   docs/specifications/gates/B1.md
//   balcao/b3-rede-fora-da-camada-api    B3 (Passo 11)   docs/specifications/gates/B3.md
//
// G5 (enunciado): "Em api/src/, process.env só aparece em api/src/config/. Em web/src/,
// import.meta.env só aparece em web/src/config/."
//
// Por que uma regra própria (e não no-restricted-syntax/no-restricted-properties): a leitura do
// ambiente tem muitas formas equivalentes que seletores fixos não cobrem sem ficar frágeis —
// colchetes, encadeamento opcional, desestruturação, apelido (const p = process), globalThis,
// import { env } from 'node:process', require('process'), conversões de tipo (as any) e o tipo
// `typeof process.env`. A regra trabalha na AST e no escopo do ESLint (não em texto): comentário
// e string que citam "process.env" não contam.
//
// Opções: { target: 'process.env' | 'import.meta.env', scope: 'api/src', allow: 'api/src/config' }
//   scope — a regra só vale para arquivos dentro desta pasta (relativa ao cwd do ESLint);
//   allow — a exceção definida pela PRÓPRIA regra do enunciado (não é ignores da configuração).
import path from 'node:path'

const WRAPPERS = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression', 'TSTypeAssertion', 'ChainExpression', 'ParenthesizedExpression'])
const GLOBAL_OBJECTS = new Set(['globalThis', 'global', 'window', 'self'])
const PROCESS_MODULES = new Set(['process', 'node:process'])

const unwrap = (n) => {
  while (n && WRAPPERS.has(n.type)) n = n.expression
  return n
}

// Nome estático da propriedade de um MemberExpression: a.b, a['b'], a[`b`].
function propName(m) {
  if (!m.computed && m.property.type === 'Identifier') return m.property.name
  const p = unwrap(m.property)
  if (p && p.type === 'Literal' && typeof p.value === 'string') return p.value
  if (p && p.type === 'TemplateLiteral' && p.expressions.length === 0) return p.quasis[0].value.cooked
  return null
}

const isRequireOf = (n, mods) =>
  n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments[0] && n.arguments[0].type === 'Literal' && mods.has(n.arguments[0].value)

const relPath = (cwd, file) => path.relative(cwd, file).split(path.sep).join('/')
const inside = (rel, dir) => rel === dir || rel.startsWith(`${dir}/`)

const g5EnvAccess = {
  meta: {
    type: 'problem',
    docs: { description: 'Leitura do ambiente (process.env / import.meta.env) só na pasta config/ da aplicação', url: 'docs/specifications/gates/G5.md' },
    schema: [
      {
        type: 'object',
        properties: { target: { enum: ['process.env', 'import.meta.env'] }, scope: { type: 'string' }, allow: { type: 'string' } },
        required: ['target', 'scope', 'allow'],
        additionalProperties: false,
      },
    ],
    messages: {
      access: '{{target}} fora de {{allow}}/ ({{how}}). Leia a configuração pelo módulo de {{allow}}/ e importe o valor já resolvido (ver docs/specifications/gates/G5.md).',
    },
  },
  create(context) {
    const { target, scope, allow } = context.options[0]
    const rel = relPath(context.cwd, context.filename)
    if (!inside(rel, scope) || inside(rel, allow)) return {}
    const sourceCode = context.sourceCode
    const isProcessTarget = target === 'process.env'

    const findVariable = (id) => {
      let s = sourceCode.getScope(id)
      while (s) {
        const v = s.set.get(id.name)
        if (v) return v
        s = s.upper
      }
      return null
    }

    // O nó (já sem conversões de tipo) é o objeto cujo ".env" é o ambiente?
    // process | globalThis.process | require('process') | import.meta | apelido de um deles.
    function isBase(node, depth = 0) {
      const n = unwrap(node)
      if (!n || depth > 8) return false
      if (isProcessTarget) {
        if (n.type === 'Identifier' && n.name === 'process') return true
        if (n.type === 'MemberExpression' && propName(n) === 'process') {
          const o = unwrap(n.object)
          if (o && o.type === 'Identifier' && GLOBAL_OBJECTS.has(o.name)) return true
        }
        if (isRequireOf(n, PROCESS_MODULES)) return true
      } else if (n.type === 'MetaProperty' && n.meta.name === 'import' && n.property.name === 'meta') return true
      if (n.type === 'Identifier') {
        const v = findVariable(n)
        if (!v) return false
        for (const def of v.defs) {
          if (def.type === 'Variable' && def.node.id.type === 'Identifier' && def.node.init && isBase(def.node.init, depth + 1)) return true
          if (isProcessTarget && def.type === 'ImportBinding' && PROCESS_MODULES.has(def.parent.source.value) && def.node.type !== 'ImportSpecifier') return true
        }
      }
      return false
    }

    const report = (node, how) => context.report({ node, messageId: 'access', data: { target, allow, how } })
    const patternHasEnv = (p) => p && p.type === 'ObjectPattern' && p.properties.some((pr) => pr.type === 'Property' && ((!pr.computed && pr.key.type === 'Identifier' && pr.key.name === 'env') || (pr.key.type === 'Literal' && pr.key.value === 'env')))

    const handlers = {
      MemberExpression(node) {
        if (propName(node) === 'env' && isBase(node.object)) report(node, 'acesso direto')
      },
      VariableDeclarator(node) {
        if (patternHasEnv(node.id) && node.init && isBase(node.init)) report(node, 'desestruturação')
      },
      AssignmentExpression(node) {
        if (patternHasEnv(node.left) && isBase(node.right)) report(node, 'desestruturação')
      },
    }
    if (isProcessTarget) {
      const fromProcessModule = (node) => node.source && PROCESS_MODULES.has(node.source.value)
      handlers.ImportDeclaration = (node) => {
        if (!fromProcessModule(node)) return
        for (const s of node.specifiers) {
          if (s.type === 'ImportSpecifier' && (s.imported.name ?? s.imported.value) === 'env') report(s, `import { env } from '${node.source.value}'`)
        }
      }
      handlers.ExportNamedDeclaration = (node) => {
        if (!fromProcessModule(node)) return
        for (const s of node.specifiers) if ((s.local.name ?? s.local.value) === 'env') report(s, `reexportação de env de '${node.source.value}'`)
      }
      // Tipo: typeof process.env (e process.env.X) em posição de tipo.
      handlers.TSQualifiedName = (node) => {
        if (node.left.type === 'Identifier' && node.left.name === 'process' && node.right.name === 'env') report(node, 'tipo typeof process.env')
      }
    }
    return handlers
  },
}

// ───────────────────────── B1 — valor de instância fixo fora de config/ ─────────────────────────
// Regra própria B1 (Passo 10, ADR-016; implementada no Passo 11). Invariante INV-005: endereço de
// rede, porta, URL de conexão de banco e pasta de dados do sistema só aparecem como valor literal
// dentro de api/src/config/ e web/src/config/; o resto do código lê esses valores da configuração
// da cópia (o harness grava .env por cópia; um valor fixo ignora o .env em silêncio).
//
// O que acusa (em strings, template literals e números, nunca em comentários):
//   host local com porta numérica .... localhost|127.0.0.1|0.0.0.0|[::1] seguido de :NNNN
//   URL absoluta com porta fixa ...... esquema://host:NNNN (qualquer host)
//   URL de conexão de banco .......... postgres:// ou postgresql://
//   pasta de dados do sistema ........ texto que começa com /tmp ou /var
//   porta numérica ................... listen(NNNN), { port: NNNN }, x.port = NNNN
// Template literal: as partes fixas são lidas com as interpolações trocadas por um marcador, e
// uma interpolação de número literal (`:${4000}`) entra como o próprio número. Assim
// `http://localhost:${porta}` passa e `http://localhost:4000/${caminho}` falha.
// Opções: { scope: ['api/src', 'web/src'], allow: ['api/src/config', 'web/src/config'] }.
const HOLE = '\u0000'
const LOCAL_HOST_PORT_RE = /(^|[^A-Za-z0-9.-])(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])\s*:\s*\d{1,5}(?!\d)/i
const URL_PORT_RE = /\b[a-z][a-z0-9+.-]*:\/\/(?:[^\s/?#@\u0000]*@)?(?:\[[^\]\s]*\]|[^\s/?#:@\u0000]+):\d{1,5}(?!\d)/i
const DB_URL_RE = /\bpostgres(?:ql)?:\/\//i
const DATA_DIR_RE = /^\/(tmp|var)(\/|$)/
const PORT_KEYS = new Set(['port', 'PORT'])

const isPortNumber = (n) => {
  const v = unwrap(n)
  if (!v || v.type !== 'Literal') return false
  if (typeof v.value === 'number') return Number.isInteger(v.value) && v.value > 0 && v.value <= 65535
  return typeof v.value === 'string' && /^\d{2,5}$/.test(v.value)
}

function classifyText(text) {
  if (DB_URL_RE.test(text)) return 'URL de conexão de banco'
  if (LOCAL_HOST_PORT_RE.test(text)) return 'endereço local com porta fixa'
  if (URL_PORT_RE.test(text)) return 'URL com porta fixa'
  if (DATA_DIR_RE.test(text)) return 'pasta de dados fixa'
  return null
}

const insideAny = (rel, dirs) => dirs.some((d) => inside(rel, d))
const show = (t) => (t.length > 60 ? `${t.slice(0, 57)}...` : t).split(HOLE).join('${...}')

const b1ValorDeInstanciaFixo = {
  meta: {
    type: 'problem',
    docs: { description: 'Endereço, porta, URL de banco e pasta de dados só como valor fixo em config/ (regra própria B1)', url: 'docs/specifications/gates/B1.md' },
    schema: [
      {
        type: 'object',
        properties: { scope: { type: 'array', items: { type: 'string' }, minItems: 1 }, allow: { type: 'array', items: { type: 'string' } } },
        required: ['scope', 'allow'],
        additionalProperties: false,
      },
    ],
    messages: {
      fixed: '"{{value}}" é valor da cópia ({{kind}}) fixo fora de {{allow}}/. Cada cópia tem o próprio endereço, porta, banco e pasta de dados: leia o valor de {{allow}}/ (acrescente-o lá, lido do ambiente, se não existir). Ver docs/specifications/gates/B1.md.',
    },
  },
  create(context) {
    const { scope, allow } = context.options[0]
    const rel = relPath(context.cwd, context.filename)
    if (!insideAny(rel, scope) || insideAny(rel, allow)) return {}
    const app = scope.find((d) => inside(rel, d)) || scope[0]
    const allowHere = allow.find((a) => a.startsWith(`${app.split('/')[0]}/`)) || allow.join(' ou ')
    const report = (node, value, kind) => context.report({ node, messageId: 'fixed', data: { value: show(String(value)), kind, allow: allowHere } })
    return {
      Literal(node) {
        if (typeof node.value !== 'string') return
        const kind = classifyText(node.value)
        if (kind) report(node, node.value, kind)
      },
      TemplateLiteral(node) {
        let text = node.quasis[0].value.cooked ?? ''
        node.expressions.forEach((e, i) => {
          const x = unwrap(e)
          const lit = x && x.type === 'Literal' && (typeof x.value === 'number' || typeof x.value === 'string') ? String(x.value) : HOLE
          text += lit + (node.quasis[i + 1].value.cooked ?? '')
        })
        const kind = classifyText(text)
        if (kind) report(node, text, kind)
      },
      CallExpression(node) {
        const c = unwrap(node.callee)
        const name = c && (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? propName(c) : null)
        if (name === 'listen' && node.arguments[0] && isPortNumber(node.arguments[0])) report(node.arguments[0], unwrap(node.arguments[0]).value, 'porta fixa em listen()')
      },
      Property(node) {
        const key = !node.computed && node.key.type === 'Identifier' ? node.key.name : node.key.type === 'Literal' ? node.key.value : null
        if (PORT_KEYS.has(key) && node.value && isPortNumber(node.value)) report(node.value, unwrap(node.value).value, 'porta fixa')
      },
      AssignmentExpression(node) {
        const l = unwrap(node.left)
        if (l && l.type === 'MemberExpression' && PORT_KEYS.has(propName(l)) && isPortNumber(node.right)) report(node.right, unwrap(node.right).value, 'porta fixa')
      },
    }
  },
}

// ─────────────────────── B3 — rede e sessão do front só em web/src/api/ ───────────────────────
// Regra própria B3 (Passo 10, ADR-016; implementada no Passo 11). Invariante INV-011: em web/src,
// chamadas de rede, acesso a localStorage/sessionStorage e o endereço da API (API_URL) só aparecem
// na camada de acesso web/src/api/ (URL base, token e tratamento de 401 num lugar só).
//
// O que acusa (fora de web/src/api/ e web/src/config/):
//   fetch, XMLHttpRequest, WebSocket, EventSource, localStorage, sessionStorage como GLOBAIS
//     (uso direto, via window/globalThis/self, com colchetes ou desestruturação; um identificador
//     local com o mesmo nome, ou um uso só como tipo, não conta);
//   import de API_URL (ou do módulo inteiro: namespace, export *) de web/src/config/;
//   import/import()/reexportação de pacote cliente HTTP (HTTP_PACKAGES).
// Opções: { scope: 'web/src', allow: ['web/src/api', 'web/src/config'] }.
const NETWORK_GLOBALS = new Set(['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage'])
const HOST_OBJECTS = new Set(['window', 'globalThis', 'self'])
// Pacotes cliente HTTP/tempo real (decisão do Passo 11, B3 §1 "lista a fechar no 11.4").
const HTTP_PACKAGES = ['axios', 'ky', 'got', 'superagent', 'node-fetch', 'cross-fetch', 'isomorphic-fetch', 'whatwg-fetch', 'undici', 'ofetch', 'redaxios', 'wretch', 'socket.io-client']
const isHttpPackage = (src) => HTTP_PACKAGES.some((p) => src === p || src.startsWith(`${p}/`))
const CONFIG_EXPORT = 'API_URL'

const b3RedeForaDaCamadaApi = {
  meta: {
    type: 'problem',
    docs: { description: 'Rede, sessão (storage) e endereço da API do front só em web/src/api/ (regra própria B3)', url: 'docs/specifications/gates/B3.md' },
    schema: [
      {
        type: 'object',
        properties: { scope: { type: 'string' }, allow: { type: 'array', items: { type: 'string' } } },
        required: ['scope', 'allow'],
        additionalProperties: false,
      },
    ],
    messages: {
      outside: '{{what}} fora de web/src/api/ ({{how}}). Telas, componentes e utilitários falam com a API e com a sessão só por funções de web/src/api/ (URL base, token e 401 ficam lá): use ou crie uma função nessa pasta. Ver docs/specifications/gates/B3.md.',
    },
  },
  create(context) {
    const { scope, allow } = context.options[0]
    const rel = relPath(context.cwd, context.filename)
    if (!inside(rel, scope) || insideAny(rel, allow)) return {}
    const sourceCode = context.sourceCode
    const report = (node, what, how) => context.report({ node, messageId: 'outside', data: { what, how } })
    const configDirs = allow.filter((a) => /(^|\/)config$/.test(a))

    // Identificador que é a variável GLOBAL (não declarada no arquivo) com esse nome?
    const isGlobalRef = (id) => {
      let s = sourceCode.getScope(id)
      while (s) {
        const v = s.set.get(id.name)
        if (v) return v.defs.length === 0
        s = s.upper
      }
      return true
    }
    const isHostObject = (n) => {
      const x = unwrap(n)
      return x && x.type === 'Identifier' && HOST_OBJECTS.has(x.name) && isGlobalRef(x)
    }
    const fromConfig = (src) => {
      if (typeof src !== 'string' || !src.startsWith('.')) return false
      const target = relPath(context.cwd, path.resolve(path.dirname(context.filename), src))
      return configDirs.some((d) => inside(target, d) || inside(target.replace(/\.(ts|tsx|js|mjs)$/, ''), d))
    }
    const checkSource = (node, src, how) => {
      if (typeof src === 'string' && isHttpPackage(src)) report(node, `pacote cliente HTTP "${src}"`, how)
    }

    return {
      'Program:exit'(program) {
        const g = sourceCode.getScope(program)
        const globalScope = g.type === 'global' ? g : sourceCode.scopeManager.globalScope
        const refs = [...globalScope.through]
        for (const name of NETWORK_GLOBALS) {
          const v = globalScope.set.get(name)
          if (v && v.defs.length === 0) refs.push(...v.references)
        }
        const seen = new Set()
        for (const ref of refs) {
          const id = ref.identifier
          if (!NETWORK_GLOBALS.has(id.name) || seen.has(id)) continue
          if (ref.isTypeReference && !ref.isValueReference) continue
          seen.add(id)
          report(id, id.name, 'uso direto')
        }
      },
      MemberExpression(node) {
        const name = propName(node)
        if (name && NETWORK_GLOBALS.has(name) && isHostObject(node.object)) report(node, name, `via ${unwrap(node.object).name}`)
      },
      VariableDeclarator(node) {
        if (node.id.type !== 'ObjectPattern' || !node.init || !isHostObject(node.init)) return
        for (const p of node.id.properties) {
          const key = p.type === 'Property' && (!p.computed && p.key.type === 'Identifier' ? p.key.name : p.key.type === 'Literal' ? p.key.value : null)
          if (key && NETWORK_GLOBALS.has(key)) report(p, key, `desestruturação de ${unwrap(node.init).name}`)
        }
      },
      ImportDeclaration(node) {
        const src = node.source.value
        checkSource(node, src, 'import')
        if (!fromConfig(src)) return
        for (const s of node.specifiers) {
          if (s.type === 'ImportNamespaceSpecifier') report(s, `configuração inteira de ${src}`, 'import * (inclui API_URL)')
          else if (s.type === 'ImportSpecifier' && (s.imported.name ?? s.imported.value) === CONFIG_EXPORT) report(s, CONFIG_EXPORT, `import de ${src}`)
        }
      },
      ExportNamedDeclaration(node) {
        if (!node.source) return
        checkSource(node, node.source.value, 'reexportação')
        if (fromConfig(node.source.value)) {
          for (const s of node.specifiers) if ((s.local.name ?? s.local.value) === CONFIG_EXPORT) report(s, CONFIG_EXPORT, `reexportação de ${node.source.value}`)
        }
      },
      ExportAllDeclaration(node) {
        checkSource(node, node.source.value, 'reexportação')
        if (fromConfig(node.source.value)) report(node, `configuração inteira de ${node.source.value}`, 'export * (inclui API_URL)')
      },
      ImportExpression(node) {
        const s = unwrap(node.source)
        if (s && s.type === 'Literal') {
          checkSource(node, s.value, 'import()')
          if (fromConfig(s.value)) report(node, `configuração inteira de ${s.value}`, 'import() (inclui API_URL)')
        }
      },
      CallExpression(node) {
        if (isRequireOf(node, { has: (v) => typeof v === 'string' && (isHttpPackage(v) || fromConfig(v)) })) {
          const v = node.arguments[0].value
          if (isHttpPackage(v)) checkSource(node, v, 'require()')
          else report(node, `configuração inteira de ${v}`, 'require() (inclui API_URL)')
        }
      },
    }
  },
}

export default {
  meta: { name: 'eslint-plugin-balcao', version: '1.1.0' },
  rules: {
    'g5-env-access': g5EnvAccess,
    'b1-valor-de-instancia-fixo': b1ValorDeInstanciaFixo,
    'b3-rede-fora-da-camada-api': b3RedeForaDaCamadaApi,
  },
}
