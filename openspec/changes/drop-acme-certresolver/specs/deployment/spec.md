## MODIFIED Requirements

### Requirement: Edge routing behind the shared gateway

The production stack SHALL join the VPS's shared Docker network and be
routed by its Traefik gateway on the project's subdomain: `/api/*` SHALL
reach the API service, all other paths the web static service. TLS SHALL
be the gateway's responsibility, terminated with the Cloudflare Origin
Certificate declared in its dynamic config; ACME SHALL NOT be used, and
the stack's routers SHALL enable TLS without naming a certificate
resolver. The stack SHALL NOT publish host ports.

#### Scenario: API path reaches the backend

- **WHEN** a client sends `GET https://<subdomain>/api/health`
- **THEN** the response comes from the API service

#### Scenario: Non-API paths serve the web app

- **WHEN** a client opens `https://<subdomain>/`
- **THEN** the web static service answers with the app shell

#### Scenario: Certificate is issued by the gateway

- **WHEN** the subdomain is requested over HTTPS
- **THEN** the certificate the gateway presents on the origin leg is the
  Cloudflare Origin Certificate from its dynamic config (nothing is
  provisioned on request), and the stack's own services never terminate TLS

#### Scenario: No ACME and no certificate resolver

- **WHEN** the gateway's configuration and the stack's router labels are
  inspected
- **THEN** no ACME certificate resolver is declared and the stack's routers
  enable TLS through `tls=true` alone, naming no `certresolver`
