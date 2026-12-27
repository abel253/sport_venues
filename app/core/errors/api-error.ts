export type ApiErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'network'
  | 'server'
  | 'unknown'

export type ValidationErrors = Record<string, string[]>

export interface ApiErrorParams {
  message: string
  status?: number
  kind?: ApiErrorKind
  validationErrors?: ValidationErrors
}

export class ApiError extends Error {
  readonly status: number
  readonly kind: ApiErrorKind
  readonly validationErrors: ValidationErrors

  constructor({
    message,
    status = 0,
    kind = 'unknown',
    validationErrors = {},
  }: ApiErrorParams) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.kind = kind
    this.validationErrors = validationErrors
  }
}
