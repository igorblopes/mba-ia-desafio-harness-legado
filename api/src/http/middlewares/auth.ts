import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { authConfig } from '../../config/runtime'
import { CurrentUser } from '../../domain/ticket'

const secret = authConfig.jwtSecret

// Requisição depois de requireAuth: o usuário do token fica anexado a ela.
type AuthenticatedRequest = Request & { user?: CurrentUser }

export function signToken(user: { id: string; role: string }) {
  return jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn: '8h' })
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'unauthorized', message: 'Token ausente' })
  }
  try {
    const payload = jwt.verify(header.slice(7), secret)
    const claims: jwt.JwtPayload = typeof payload === 'string' ? {} : payload
    ;(req as AuthenticatedRequest).user = { id: claims.sub, role: claims.role } as CurrentUser
    next()
  } catch {
    return res.status(401).json({ error: 'unauthorized', message: 'Token inválido' })
  }
}

// Usuário autenticado da requisição. Só vale em rotas protegidas por requireAuth; sem ele a
// requisição termina em 500, como antes (quando o acesso a req.user dava TypeError).
export function currentUser(req: Request): CurrentUser {
  const user = (req as AuthenticatedRequest).user
  if (!user) {
    throw new Error('rota usa currentUser sem requireAuth')
  }
  return user
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as AuthenticatedRequest).user
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ error: 'forbidden', message: 'Sem permissão' })
    }
    next()
  }
}
