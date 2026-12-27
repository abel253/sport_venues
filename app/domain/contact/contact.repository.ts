export interface IContactRepository {
  submitContactMessage(payload: FormData): Promise<Record<string, any>>
  listMyMessages(): Promise<Record<string, any>[]>
  getAboutData(): Promise<Record<string, any> | null>
}
