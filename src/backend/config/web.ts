import { z } from 'zod'

const endpoint = z.strictObject({
  kind: z.enum(['HOST', 'STATION']),
  origin: z.url().refine((value) => {
    const url = URL.parse(value)
    return url?.protocol === 'https:' && url.origin === value
  }),
  datasetId: z.uuid(),
  protocol: z.int32().positive()
})

export type WebEndpoint = z.infer<typeof endpoint>

export function webEndpoint(value: unknown): WebEndpoint {
  return endpoint.parse(value)
}
