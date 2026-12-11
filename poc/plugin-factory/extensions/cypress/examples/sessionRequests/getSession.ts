import type { GetSessionOptions, GetSessionResponse } from '../../models'

export function getSession({ cookies }: GetSessionOptions = {}, options: Partial<Cypress.RequestOptions> = {}): Cypress.Chainable<GetSessionResponse> {
  const explodeCookie = (name: string, value: unknown, encode: (item: unknown) => string): Array<string> => {
    if (Array.isArray(value)) return value.filter((item) => item != null).map((item) => `${name}=${encode(item)}`)
    if (typeof value === 'object' && value !== null && !(value instanceof Date))
      return Object.entries(value)
        .filter(([, item]) => item != null)
        .map(([key, item]) => `${encode(key)}=${encode(item)}`)
    return [`${name}=${encode(value)}`]
  }
  const formCookie = (item: unknown): string => encodeURIComponent(item instanceof Date ? item.toISOString() : String(item))
  const cookie = (Object.entries(cookies ?? {}) as Array<[string, unknown]>)
    .filter(([, value]) => value != null)
    .flatMap(([name, value]) =>
      ['ids'].includes(name)
        ? explodeCookie(name, value, formCookie)
        : [
            `${name}=${encodeURIComponent(value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.join(',') : typeof value === 'object' ? JSON.stringify(value) : String(value))}`,
          ],
    )
    .join('; ')
  return cy
    .request<GetSessionResponse>({
      method: 'GET',
      url: `http://localhost:3000/session`,
      headers: { ...(cookie ? { Cookie: cookie } : {}) },
      ...options,
    })
    .then((res) => res.body) as Cypress.Chainable<GetSessionResponse>
}
