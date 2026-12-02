import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// Idempotente (RO-06): pode rodar várias vezes no mesmo banco.
// Contas: criadas se o e-mail não existir; contas existentes não são alteradas.
// Chamados de exemplo: criados só se o cliente da seed ainda não tiver um chamado com o mesmo título.
let created = 0

async function ensureUser(data: { name: string; email: string; password: string; role: 'admin' | 'agent' | 'customer' }) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } })
  if (existing) return existing
  created++
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 10),
      role: data.role,
    },
  })
}

async function ensureTicket(customerId: string, title: string, create: () => Promise<unknown>) {
  const existing = await prisma.ticket.findFirst({ where: { customerId, title } })
  if (existing) return
  created++
  await create()
}

async function main() {
  const admin = await ensureUser({ name: 'Admin', email: 'admin@balcao.dev', password: 'Admin@123', role: 'admin' })
  const agent = await ensureUser({ name: 'Ana Atendente', email: 'agente@balcao.dev', password: 'Agente@123', role: 'agent' })
  const customer = await ensureUser({ name: 'Carlos Cliente', email: 'cliente@balcao.dev', password: 'Cliente@123', role: 'customer' })

  await ensureTicket(customer.id, 'Não consigo emitir a segunda via do boleto', () =>
    prisma.ticket.create({
      data: {
        title: 'Não consigo emitir a segunda via do boleto',
        description: 'Quando clico em segunda via aparece uma tela em branco. Preciso pagar até sexta.',
        customerId: customer.id,
      },
    }),
  )

  await ensureTicket(customer.id, 'Erro ao salvar o perfil', () =>
    prisma.ticket.create({
      data: {
        title: 'Erro ao salvar o perfil',
        description: 'Ao alterar o telefone no perfil aparece a mensagem "erro inesperado".',
        status: 'in_progress',
        category: 'technical',
        priority: 'medium',
        triageStatus: 'done',
        customerId: customer.id,
        assigneeId: agent.id,
        replies: {
          create: [{ authorId: agent.id, body: 'Oi, Carlos! Já estamos olhando o problema.' }],
        },
      },
    }),
  )

  await ensureTicket(customer.id, 'Dúvida sobre troca de senha', () =>
    prisma.ticket.create({
      data: {
        title: 'Dúvida sobre troca de senha',
        description: 'Qual o tamanho mínimo de senha que o sistema aceita?',
        status: 'resolved',
        category: 'account',
        priority: 'low',
        triageStatus: 'done',
        customerId: customer.id,
        assigneeId: agent.id,
        replies: {
          create: [
            { authorId: agent.id, body: 'A senha precisa ter pelo menos 8 caracteres.' },
            { authorId: customer.id, body: 'Obrigado!' },
          ],
        },
      },
    }),
  )

  console.log(`seed ok: ${admin.email}, ${agent.email}, ${customer.email} (${created} registro(s) criado(s))`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
