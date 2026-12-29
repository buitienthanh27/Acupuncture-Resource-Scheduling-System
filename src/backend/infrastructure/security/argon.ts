import { argon2, createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { PasswordHasher } from '../../application/ports/identity.js'

const prefix = '$argon2id$v=19$m=19456,t=2,p=1$'
function derive(message: string, nonce: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    argon2('argon2id', { message, nonce, parallelism: 1, passes: 2, memory: 19456, tagLength: 32 }, (error, result) =>
      error ? reject(error) : resolve(result)
    )
  })
}
const encode = (b: Buffer) => b.toString('base64').replace(/=+$/, '')

export const secrets: PasswordHasher = {
  random: () => randomBytes(32).toString('base64url'),
  digest: (value) => createHash('sha256').update(value).digest('hex'),
  async hash(password) {
    const salt = randomBytes(16)
    return prefix + encode(salt) + '$' + encode(await derive(password, salt))
  },
  async verify(password, encoded) {
    const [salt, hash] = encoded.slice(prefix.length).split('$')
    const valid =
      encoded.startsWith(prefix) &&
      !!salt &&
      /^[a-zA-Z0-9+/]{22}$/.test(salt) &&
      !!hash &&
      /^[a-zA-Z0-9+/]{43}$/.test(hash)
    const result = await derive(password, valid ? Buffer.from(salt, 'base64') : randomBytes(16))
    return !!valid && timingSafeEqual(Buffer.from(encode(result)), Buffer.from(hash))
  }
}
