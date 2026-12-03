// Id seam: UUID v4 for locally created records (global invariant: ids are
// UUID v4). The default uses WebCrypto (`crypto.randomUUID()` - browsers,
// Node >= 19); tests reconfigure it for deterministic sequences.

type IdFactory = () => string

let factory: IdFactory = () => crypto.randomUUID()

/** The id generator used by the outbox, conflicts, and repositories. */
export function generateId(): string {
  return factory()
}

/** Replaces the id generator (the test seam for deterministic ids). Idempotent. */
export function configureIdFactory(next: IdFactory): void {
  factory = next
}
