import type { GetCertificateOptions, GetCertificateResponse } from '../../models'

export function getCertificate({ path }: GetCertificateOptions, options: Partial<Cypress.RequestOptions> = {}): Cypress.Chainable<GetCertificateResponse> {
  return cy
    .request<GetCertificateResponse>({
      method: 'GET',
      url: `http://localhost:3000/orgs/${path.cert_id}/certificates/{certificate_id}`,
      ...options,
    })
    .then((res) => res.body) as Cypress.Chainable<GetCertificateResponse>
}
