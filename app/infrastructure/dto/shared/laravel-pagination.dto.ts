export interface LaravelPaginationMetaDto {
  current_page?: number
  last_page?: number
  per_page?: number
  total?: number
}

export interface LaravelListEnvelopeDto<T> {
  success?: boolean
  message?: string
  data?: T[] | { data?: T[] } & LaravelPaginationMetaDto
  meta?: LaravelPaginationMetaDto
}
