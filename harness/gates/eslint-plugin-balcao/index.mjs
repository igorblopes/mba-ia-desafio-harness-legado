// Plugin ESLint local do harness do Balcão (Passo 8.5). Regra: balcao/g5-env-access.
// Especificação: docs/specifications/gates/G5.md.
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

export default {
  meta: { name: 'eslint-plugin-balcao', version: '1.0.0' },
  rules: { 'g5-env-access': g5EnvAccess },
}
