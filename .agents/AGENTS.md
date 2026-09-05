# Civly Project Customization Rules

## PC Fingerprint Authentication Workflow
Authentication in this project does not use a traditional login screen. It is bound to the client's PC Hardware Fingerprint:
1. The client sends hardware specifications via the following HTTP headers:
   - `X-Machine-UUID`
   - `X-Motherboard-UUID`
   - `X-CPU-ID`
   - `X-System-UUID`
   - `X-Disk-Serial`
   - `X-MAC-Address`
2. On the initial call to the `activate_license` mutation, the backend records and binds this combined fingerprint to the license key.
3. For subsequent requests and the `heartbeat_license` mutation, the backend verifies that the incoming fingerprint matches the bound license. Access is denied if it differs.

## Contact Censoring
The contact censoring feature (`censor`) operates strictly within the backend internals (it has no separate dedicated UI on the desktop client).

## Headless Backend
The backend runs as a GraphQL-only server. The root endpoint `/` automatically redirects to the GraphQL Playground `/graphql` for standalone testing.

## Strict Agent Constraints
- **DO NOT create anything unprompted or restore previously removed items.** Manual/external changes may have intentionally occurred outside the AI context. Always respect deletions and do not assume missing code was removed by mistake.
