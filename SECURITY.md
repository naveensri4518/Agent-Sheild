# Security Posture

AgentShield acts as a security enforcement layer for LLM applications. However, AgentShield itself is hardened against abuse.

## API Security
All endpoints (`/api/evaluate`, `/api/jobs`) are protected by an LRU-cache based `globalRateLimiter` to prevent Denial of Service (DoS) attacks.
- Execution payloads are strictly limited.
- Constant-time string comparisons are used for token verification to prevent timing attacks.

## Sandbox Security
The Docker Sandbox is the core containment field. 
- `--read-only` flag prevents the agent from downloading malicious payloads to the filesystem.
- `--cap-drop=ALL` removes the ability to modify network routes, mount filesystems, or change user IDs.
- `--pids-limit` prevents fork bombs.

## Secret Management
The application implements a global `redactSecrets` utility that sweeps all outgoing logs and API responses to remove:
- `API_KEY` patterns
- JWT tokens
- Password structures
Hardcoded secrets have been fully removed from the codebase.

## Known Vulnerabilities
- Prisma's underlying `deepmerge-ts` dependency has an unpatched High severity stack-exhaustion CVE. A fix requires upgrading Prisma to v6.12.0+, which introduces breaking changes to connection pooling. Wait for a minor patch release.
