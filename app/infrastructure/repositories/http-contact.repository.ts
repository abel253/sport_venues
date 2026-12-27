import type { IHttpClient } from '../../core/http/http.types'
import type { IContactRepository } from '../../domain/contact/contact.repository'
import { extractListFromEnvelope } from '../mappers/pagination.mapper'

export class HttpContactRepository implements IContactRepository {
  constructor(private readonly http: IHttpClient) {}

  async submitContactMessage(payload: FormData): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/contact', payload, { skipAuth: true })
  }

  async listMyMessages(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/my-contact-messages')
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async getAboutData(): Promise<Record<string, any> | null> {
    return await this.http.get<Record<string, any>>('/public/about', { skipAuth: true }).catch(() => null)
  }
}
