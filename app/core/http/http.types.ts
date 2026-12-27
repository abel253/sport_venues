export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface HttpRequestOptions {
  query?: Record<string, unknown>
  params?: Record<string, unknown>
  headers?: Record<string, string>
  timeout?: number
  responseType?: 'json' | 'blob' | 'text'
  skipAuth?: boolean
}

export interface HttpClientConfig {
  getBaseUrl: () => string
  getToken?: () => string | null | undefined
  onUnauthorized?: () => void
  defaultTimeout?: number
}

export interface IHttpClient {
  request<T = unknown>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<T>
  get<T = unknown>(path: string, options?: HttpRequestOptions): Promise<T>
  post<T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions): Promise<T>
  put<T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions): Promise<T>
  patch<T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions): Promise<T>
  delete<T = unknown>(path: string, options?: HttpRequestOptions): Promise<T>
}
