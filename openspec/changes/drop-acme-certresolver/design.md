## Context

Both production routers (`expense-api`, `expense-web` in
`docker-compose.prod.yml`) carry `tls.certresolver=le` and no explicit
`tls=true`. In Traefik, a router is a TLS router as soon as any `tls.*`
label populates its TLS block - today the resolver label is what turns TLS
on for these routers. The gateway (`~/gateway`, configured outside this
repository) now serves a Cloudflare Origin Certificate from its dynamic
config and is dropping its `le` ACME resolver. Motivation: proposal.md.

## Goals / Non-Goals

**Goals:**

- Both routers stay TLS routers on `websecure` without referencing the
  gateway's resolver, so the stack keeps working before and after ACME is
  removed from the gateway.
- Spec and runbook describe the real TLS path (Cloudflare edge, origin
  certificate at the gateway, no ACME).

**Non-Goals:**

- The gateway's own configuration (certificate store, ACME removal) and
  the Cloudflare zone settings.
- Trusted-proxy / real-client-IP handling behind Cloudflare
  (`TRUSTED_PROXIES` semantics are unchanged by this change).
- Application code, CI deploy steps, domains and host rules.

## Decisions

1. **Replace the resolver label with an explicit `tls=true`, do not just
   delete it.** Deleting `tls.certresolver=le` alone leaves both routers
   with an empty TLS block, which demotes them to plain-HTTP routers on
   the `websecure` entrypoint. `tls=true` keeps them TLS routers and is
   the form the spec calls for.
2. **The stack only opts into TLS; it does not name a certificate.** No
   `tls.domains`, `tls.options`, or store reference: the Cloudflare Origin
   Certificate lives in the gateway's dynamic config and is served for the
   SNI by the gateway. Pinning a store or options name here would couple
   the stack to the gateway's internal naming for no benefit.
3. **Runbook keeps the zvonok gateway-bring-up reference but describes the
   current gateway facts.** The prerequisite and first-boot notes state
   the origin-certificate setup (no `ACME_EMAIL`, no `acme.json`) so a
   fresh VPS does not get an ACME setup that no longer matches the
   gateway.
4. **The requirement is MODIFIED, and the scenario "Certificate is issued
   by the gateway" keeps its name.** OpenSpec applies a MODIFIED block as
   a whole and refuses to drop or rename scenarios inside it; REMOVED would
   wrongly assert that the routing behavior is gone. The scenario's body
   now states the origin-certificate reality (gateway presents the Cloudflare
   Origin Certificate, nothing is provisioned on request), and a fourth
   scenario pins the no-ACME / no-`certresolver` contract.

## Risks / Trade-offs

- [Containers not recreated after merge] → Traefik reads labels when a
  container is created; `restart` is not enough. The PR spells out the
  recreate step (`up -d api web` on the VPS, or the regular deploy path,
  which recreates `api`/`web` because their configuration changed).
- [Ordering against the gateway's ACME removal] → recreate the containers
  before (or together with) removing ACME from the gateway; the reverse
  order leaves routers naming a missing resolver until the deploy.
- [Rollback after the gateway dropped ACME] → redeploying the previous
  tag restores the old compose with `certresolver=le`, which only resolves
  while the gateway still defines `le`. Roll back images, not the labels.

## Migration Plan

1. Merge, then recreate the stack on the VPS (manual deploy dispatch,
   `make deploy`, or `docker compose -f docker-compose.prod.yml up -d api
   web`); verify `https://<subdomain>/api/health` and that the gateway log
   shows no resolver error for `expense-api` / `expense-web`.
2. Remove ACME from the gateway (outside this repository).
