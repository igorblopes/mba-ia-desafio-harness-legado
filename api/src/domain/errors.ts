// Erros de regra de negócio (G6): os serviços dizem O QUE deu errado; quem traduz para
// status HTTP é a camada http/ (http/errors.ts). O código é o mesmo campo "error" que a API
// já devolvia, por isso o contrato de erro não muda.
export type DomainErrorCode =
  | 'forbidden'
  | 'not_found'
  | 'validation_error'
  | 'invalid_transition'
  | 'file_too_large'
  | 'unsupported_type'

export class DomainError extends Error {
  constructor(
    public code: DomainErrorCode,
    message: string,
  ) {
    super(message)
  }
}
