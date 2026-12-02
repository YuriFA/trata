## 1. Production compose labels

- [x] 1.1 `docker-compose.prod.yml`: replace
      `traefik.http.routers.expense-api.tls.certresolver=le` with
      `traefik.http.routers.expense-api.tls=true` plus a comment naming the
      certificate source (gateway's Cloudflare Origin Certificate); verify
      with `grep -n 'certresolver=' docker-compose.prod.yml` returning nothing
- [x] 1.2 Same replacement for the `expense-web` router; verify the rendered
      config (`docker compose -f docker-compose.prod.yml config` with
      placeholder env) shows `tls: "true"` on both routers and no
      `certresolver` label

## 2. Runbook

- [x] 2.1 `docs/deployment.md`: topology diagram names Cloudflare edge TLS
      and the origin certificate at the gateway; Prerequisites describe the
      gateway without `ACME_EMAIL` / `acme.json`; the first-boot note drops
      the Let's Encrypt provisioning sentence. Verify with
      `grep -niE "acme|let'?s ?encrypt" docs/deployment.md`: every hit states
      that ACME / Let's Encrypt is not used
- [x] 2.2 Repo sweep: `grep -rniE "certresolver|acme|let'?s ?encrypt"` over
      the repo (excluding `openspec/changes/archive`) matches only this
      change and lines stating ACME is not used; README and CI workflows
      carry no ACME references and stay untouched

## 3. Gates

- [x] 3.1 `openspec validate drop-acme-certresolver --strict` passes
- [x] 3.2 `docker compose -f docker-compose.prod.yml config` renders the
      stack with placeholder env and no `certresolver` label

## Workflow follow-up

- After merge: recreate the `api` and `web` containers on the VPS (deploy
  path or `docker compose -f docker-compose.prod.yml up -d api web`) before
  removing ACME from the gateway.
- Archive the change after merge per the repository convention.
