## Why

The VPS now sits behind Cloudflare: client TLS terminates at Cloudflare's
edge, and the origin Traefik gateway serves the subdomain with a Cloudflare
Origin Certificate (valid until 2041) declared in its dynamic config.
Let's Encrypt / ACME is no longer used and is being removed from the
gateway. The production compose still pins both routers to
`tls.certresolver=le`: after the gateway drops ACME, those labels reference
a resolver that no longer exists (Traefik reports an error for each such
router) and describe a certificate flow that is no longer real. The
deployment spec and runbook still say the gateway provisions Let's Encrypt
certificates.

## What Changes

- `docker-compose.prod.yml`: the `expense-api` and `expense-web` routers
  drop `traefik.http.routers.<router>.tls.certresolver=le` and keep TLS on
  the `websecure` entrypoint through an explicit `tls=true`, using the
  gateway's certificate (the Cloudflare Origin Certificate in its dynamic
  config). Host rules, priorities, entrypoints, and service ports are
  unchanged.
- Spec `deployment`, requirement "Edge routing behind the shared gateway":
  the TLS clause now states that the gateway terminates TLS with the
  Cloudflare Origin Certificate from its dynamic config, ACME is not used,
  and the stack's routers enable TLS without naming a certificate resolver.
  The "Certificate is issued by the gateway" scenario now describes that
  origin certificate (the gateway presents it, nothing is provisioned on
  request), and a scenario is added that pins no ACME and no `certresolver`
  on the stack's routers.
- `docs/deployment.md`: the topology diagram, the gateway prerequisite, and
  the first-boot note no longer mention Let's Encrypt, `ACME_EMAIL`, or
  `acme.json`; they describe the Cloudflare-origin certificate setup.
- Not changed: application code, CI deploy steps, domains and host rules,
  and the gateway itself (owned outside this repository).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `deployment`: the "Edge routing behind the shared gateway" requirement's
  TLS clause - the gateway terminates TLS with a Cloudflare Origin
  Certificate from its dynamic config, ACME is not used, and the stack's
  routers opt into TLS without a certificate resolver.

## Impact

- `docker-compose.prod.yml`: one Traefik label line per router (`api`,
  `web`) plus the comment next to them.
- `docs/deployment.md`: TLS wording in the diagram, Prerequisites, and
  First boot.
- `openspec/specs/deployment/spec.md`: updated through this change's delta
  spec on archive.
- VPS: Traefik reads container labels when the container is created, so
  after merge the `api` and `web` containers must be recreated (the usual
  deploy path, or `docker compose -f docker-compose.prod.yml up -d api web`
  on the VPS) - a restart is not enough. Recreate them before removing ACME
  from the gateway so no router names a missing resolver.
- CI workflows, README, application code, domains: no ACME / Let's Encrypt
  references, untouched.
