# Secure API gateway — implementation notes

## Decision
Keep GitHub Pages as the static frontend and use a server-side Cloudflare Worker as a thin provider gateway. The browser must never hold provider API keys. The gateway is provider-neutral.

## Implemented
- Worker routes for health and authenticated text generation.
- Fixed upstream endpoints for OpenAI, Anthropic and Google Gemini.
- Server-side model configuration; browser cannot choose arbitrary models or URLs.
- Origin allowlist, bearer-token gate, request-size limits, prompt-size validation and output-token ceiling.
- Normalised text/usage response shape, sanitised upstream errors and no prompt logging.
- Automated tests for authentication, origin rejection, validation, size limits and unconfigured providers.

## Intentionally not implemented
- No deployment, provider secrets, model selection, API calls or frontend connection.
- No real user login or per-user token issuance.
- No durable rate limiting, monthly budget ledger or billing alerts.
- No background agents, file upload pipeline or persistent shared database.

## Production sequence
1. Select the first provider/model only after reviewing current pricing, context limits and data terms.
2. Add user authentication and issue short-lived, scoped gateway credentials; do not ship one permanent shared token in public JavaScript.
3. Add durable per-user rate limits and monthly spend ceilings.
4. Configure only explicitly approved provider keys as encrypted Worker secrets.
5. Deploy to a dedicated gateway hostname and verify TLS, CORS, auth, abuse controls and logs.
6. Integrate a user-facing provider selector and explicit send/confirmation action.
7. Add request cancellation, timeouts, retries, usage display and cost estimates before paid generation.
8. Run staging tests with a low-cost approved key before production.

## Cost and data notes
A per-request output-token ceiling does not prevent repeated calls or guarantee a monthly spend ceiling. Production needs durable accounting and a hard stop at the approved budget. Prompts may contain private client information; send only authorised material. Decide retention, deletion and provider data settings before launch.
