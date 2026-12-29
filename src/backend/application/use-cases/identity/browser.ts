import type { TokenStore, TokenCodec, BrowserSession } from '../../ports/browser.js'
import type { UnitOfWork } from '../../../domain/shared/unit-of-work.js'
import type { PasswordHasher } from '../../ports/identity.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

export class BrowserTokens {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly db: TokenStore,
    readonly codec: TokenCodec,
    private readonly secrets: PasswordHasher,
    private readonly close: (user: string, session: string) => void
  ) {}
  private live(s: BrowserSession | null, station?: string): s is BrowserSession {
    return !!s && s.valid && Date.now() < Math.min(s.expires, s.idleUntil) && (!station || station === s.fingerprint)
  }
  async issue(sessionSecret: string, prior?: string) {
    const refresh = this.secrets.random()
    const { s, previous } = await this.uow.run(async (tx) => {
      const s = await this.db.find(tx, 'session', this.secrets.digest(sessionSecret))
      if (!this.live(s)) throw new DomainError('UNAUTHENTICATED')
      const previous = prior ? await this.db.find(tx, 'refresh', this.secrets.digest(prior)) : null
      if (previous && previous.id !== s.id) await this.db.revoke(tx, previous.id)
      await this.db.replace(tx, s.id, null, this.secrets.digest(refresh))
      return { s, previous }
    })
    if (previous) this.close(previous.user, previous.id)
    return { refresh, access: this.codec.issue(s), csrfToken: this.codec.csrf(s.digest) }
  }
  async renew(refresh: string, csrf: string | undefined, station?: string) {
    const hash = this.secrets.digest(refresh),
      next = this.secrets.random()
    const s = await this.uow.run(async (tx) => {
      const row = await this.db.find(tx, 'refresh', hash)
      if (!this.live(row, station)) throw new DomainError('UNAUTHENTICATED')
      if (csrf !== undefined && this.codec.csrf(row.digest) !== csrf) throw new DomainError('FORBIDDEN')
      if (row.used && csrf === undefined) throw new DomainError('UNAUTHENTICATED')
      if (row.used) await this.db.revoke(tx, row.id)
      else if (csrf !== undefined) await this.db.replace(tx, row.id, hash, this.secrets.digest(next))
      return row
    })
    // Rejection must occur after commit, otherwise a replay rolls back the revocation.
    if (s.used) {
      this.close(s.user, s.id)
      throw new DomainError('UNAUTHENTICATED')
    }
    const csrfToken = this.codec.csrf(s.digest)
    return csrf === undefined ? { csrfToken } : { refresh: next, access: this.codec.issue(s), csrfToken }
  }
}
