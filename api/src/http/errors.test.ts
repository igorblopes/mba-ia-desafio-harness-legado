import { describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, Response } from 'express'
import { errorHandler, HttpError } from './errors'
import { DomainError, DomainErrorCode } from '../domain/errors'

// Resposta falsa que registra status e corpo enviados pelo handler.
function fakeResponse() {
  const sent: { status?: number; body?: unknown } = {}
  const res = {
    headersSent: false,
    status(code: number) {
      sent.status = code
      return res
    },
    json(body: unknown) {
      sent.body = body
      return res
    },
  }
  return { res: res as unknown as Response, sent }
}

function handle(err: unknown) {
  const { res, sent } = fakeResponse()
  const next = vi.fn()
  errorHandler(err, {} as Request, res, next as unknown as NextFunction)
  return { sent, next }
}

describe('errorHandler', () => {
  // Mesmos pares status/código que os serviços lançavam como HttpError antes do Passo 9.
  const cases: [DomainErrorCode, number][] = [
    ['forbidden', 403],
    ['not_found', 404],
    ['validation_error', 422],
    ['invalid_transition', 409],
    ['file_too_large', 413],
    ['unsupported_type', 415],
  ]

  it.each(cases)('traduz o erro de negócio %s para o status %i', (code, status) => {
    const { sent } = handle(new DomainError(code, 'mensagem'))
    expect(sent).toEqual({ status, body: { error: code, message: 'mensagem' } })
  })

  it('mantém HttpError com o status e o código dele', () => {
    const { sent } = handle(new HttpError(401, 'unauthorized', 'Usuário não encontrado'))
    expect(sent).toEqual({ status: 401, body: { error: 'unauthorized', message: 'Usuário não encontrado' } })
  })

  it('responde 422 para erro do multer', () => {
    const err = Object.assign(new Error('Unexpected field'), { name: 'MulterError' })
    expect(handle(err).sent).toEqual({ status: 422, body: { error: 'validation_error', message: 'Unexpected field' } })
  })

  it('responde 400 para JSON inválido', () => {
    const err = Object.assign(new SyntaxError('Unexpected token'), { type: 'entity.parse.failed' })
    expect(handle(err).sent).toEqual({ status: 400, body: { error: 'bad_request', message: 'JSON inválido' } })
  })

  it('responde 500 para erro inesperado', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    expect(handle(new Error('boom')).sent).toEqual({ status: 500, body: { error: 'internal_error', message: 'Erro interno' } })
    log.mockRestore()
  })
})
