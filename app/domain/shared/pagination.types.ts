export interface PaginationMeta {
  currentPage: number
  lastPage: number
  perPage: number
  total: number
}

export interface PaginatedResult<T> {
  items: T[]
  meta: PaginationMeta
}
