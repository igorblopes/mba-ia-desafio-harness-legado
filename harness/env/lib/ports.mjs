// Portas por cópia (ADR-003, ajustado no Passo 6 — docs/isolation/04-network-and-port-management.md).
//
// Precedência por serviço:
//   1. BALCAO_<SVC>_PORT (explícita: usada como está; ocupada por terceiros = erro, sem realocar)
//   2. porta gravada em .balcao/instance.json desta cópia (estável entre subidas), se livre
//      ou ocupada pelo próprio serviço desta cópia — exceto a que veio de variável numa subida
//      anterior (sem a variável, a cópia volta à própria sequência)
//   3. primeira porta livre da sequência determinística da cópia:
//        candidata(i) = 20000 + (sha256("<id>:<serviço>:<i>") mod 12768)   -> 20000..32767
//      Cada cópia tem a sua sequência (deriva do id), então duas cópias quase nunca disputam
//      a mesma candidata; a faixa fica abaixo das portas efêmeras do Linux (32768+) e do
//      Windows (49152+), evitando colidir com conexões de saída e reservas do Hyper-V.
// "Livre" = ninguém aceita conexão E é possível fazer bind em 127.0.0.1 (e ::, se houver IPv6).
// A verificação não reserva a porta: a corrida até o uso é tratada na inicialização
// (EADDRINUSE / "port is already allocated" -> nextFreePort, tentativas limitadas).
import crypto from 'node:crypto'
import net from 'node:net'

export const PORT_RANGE = Object.freeze({ min: 20000, max: 32767 })
export const MAX_CANDIDATES = 64
export const SERVICES_WITH_PORT = ['db', 'api', 'web']

export function candidate(id, service, i) {
  const h = crypto.createHash('sha256').update(`${id}:${service}:${i}`).digest()
  return PORT_RANGE.min + (h.readUInt32BE(0) % (PORT_RANGE.max - PORT_RANGE.min + 1))
}

function canConnect(host, port) {
  return new Promise((resolve) => {
    const s = net.connect({ host, port })
    const done = (v) => {
      s.destroy()
      resolve(v)
    }
    s.setTimeout(800, () => done(false))
    s.once('connect', () => done(true))
    s.once('error', () => done(false))
  })
}

function canBind(host, port) {
  return new Promise((resolve) => {
    const srv = net.createServer()
    srv.once('error', (err) => {
      // sem IPv6 na máquina: o teste em :: não se aplica
      resolve(err.code === 'EAFNOSUPPORT' || err.code === 'EADDRNOTAVAIL')
    })
    srv.listen({ host, port, exclusive: true }, () => srv.close(() => resolve(true)))
  })
}

export async function portInUse(port) {
  const [c4, c6] = await Promise.all([canConnect('127.0.0.1', port), canConnect('::1', port)])
  return c4 || c6
}

export async function isPortFree(port) {
  if (await portInUse(port)) return false
  if (!(await canBind('127.0.0.1', port))) return false
  return canBind('::', port)
}

// Próxima porta livre da sequência da cópia, ignorando as já usadas por ela (exclude).
export async function nextFreePort(id, service, exclude = new Set()) {
  for (let i = 0; i < MAX_CANDIDATES; i++) {
    const p = candidate(id, service, i)
    if (exclude.has(p)) continue
    if (await isPortFree(p)) return p
  }
  return null
}

// Decide as três portas. `owned(service, port)` diz se a porta já está com o próprio
// serviço desta cópia (processo registrado e validado, ou container do projeto).
export async function allocatePorts({ id, previous = {}, previousSource = {}, explicit = {}, owned = async () => false }) {
  const ports = {}
  const source = {}
  const changes = []
  const taken = new Set()
  for (const svc of SERVICES_WITH_PORT) {
    if (explicit[svc] !== undefined) {
      ports[svc] = explicit[svc]
      source[svc] = 'variável'
    } else if (Number.isInteger(previous[svc]) && previousSource[svc] !== 'variável' && !taken.has(previous[svc]) &&
      ((await owned(svc, previous[svc])) || (await isPortFree(previous[svc])))) {
      ports[svc] = previous[svc]
      source[svc] = 'gravada'
    } else {
      const p = await nextFreePort(id, svc, taken)
      if (p === null) return { error: `nenhuma porta livre para ${svc} entre ${MAX_CANDIDATES} candidatas da faixa ${PORT_RANGE.min}-${PORT_RANGE.max}` }
      if (Number.isInteger(previous[svc]) && previous[svc] !== p) {
        const reason = previousSource[svc] === 'variável'
          ? `a anterior veio de BALCAO_${svc.toUpperCase()}_PORT, que não está mais definida; volta à sequência da cópia`
          : 'porta gravada ocupada por outro processo'
        changes.push({ svc, from: previous[svc], to: p, reason })
      }
      ports[svc] = p
      source[svc] = 'alocada'
    }
    taken.add(ports[svc])
  }
  return { ports, source, changes }
}
