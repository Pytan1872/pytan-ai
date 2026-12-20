# Pytan AI — Creative Command Centre

A free-first, responsive creative operations workspace for Pytan Studios. It supports multidisciplinary graphic-design work and coordinates ChatGPT, Claude and Gemini through a transparent human-in-the-loop workflow.

## Current capabilities
- Responsive desktop and mobile workspace.
- Create, edit, organise and delete design projects.
- Track each project through Briefing, Strategy, Design development, Review, Final delivery and Archived stages.
- Discipline-aware briefs for brand identity, logos, packaging, print, editorial, social, illustration, motion, campaigns, presentations, UI/digital products, signage and other creative work.
- Generate role-specific prompts for ChatGPT, Claude and Gemini.
- Prepare independent, strategy-first, critique-first, visual-research and relay workflows.
- Capture each assistant's response in the workspace.
- Build a decision-oriented synthesis prompt from the responses supplied.
- Browse, search, reopen and delete saved collaboration sessions.
- Save project, draft and session data in browser local storage.
- Export and validate/import a JSON backup to restore the workspace on another browser or device.

## How collaboration works
1. Create or select a project and choose the relevant design discipline.
2. Write the task and add reference notes or permitted links.
3. Generate the three assistant prompts.
4. Open each assistant, submit its prompt and review its answer.
5. Paste the answers into the response capture fields.
6. Build the synthesis prompt and send it to the chosen synthesis assistant.
7. Save the session and export regular backups.

## Important technical boundaries
This is a static GitHub Pages application. It does not sign into consumer AI accounts, automatically send prompts, retrieve model replies, or run agents in the background. Those capabilities require authorised provider APIs and a secure server-side integration. Do not put API keys in browser JavaScript or commit secrets to this repository.

Projects and sessions are stored in the current browser's local storage. They are not synchronised between devices. Use **Export backup** to save a portable JSON copy. Browser storage is not a secure database or a substitute for a proper backup.

## Backend foundation and Cloudflare deployment
A provider-neutral Cloudflare Worker starter is in `worker/`. It supports authenticated OpenAI, Anthropic and Gemini request adapters, but it is not yet connected to the public app and no provider keys or paid services are configured.

The repository now includes a gated deployment workflow at `.github/workflows/cloudflare-worker.yml`. It runs gateway tests on relevant changes. Deployment activates only after the repository has the GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Until those account credentials are configured, the workflow deliberately skips deployment. Never put either credential in source files or chat.

Even after the Worker is deployed, production integration still requires real user authentication, durable rate/spend controls and an explicit provider/API configuration. A shared permanent browser token is not suitable for a public client. Read `worker/README.md` and `docs/SECURE_API_GATEWAY.md` before enabling paid generation.

## Quality checks
The GitHub Actions workflow runs gateway security tests and Chromium end-to-end tests before the GitHub Pages deployment. The suite covers project creation, editing, stage tracking and selection; all collaboration modes; prompt generation and copying; response capture and synthesis; session save/reopen/delete/search; local persistence; backup export/import validation; legacy migration; HTML escaping; and mobile overflow.

Run the same tests locally with Node.js 22 or newer using `npm install` followed by `npm test`. The application itself still has no runtime build step or installation requirement.

## Use locally
Open `index.html` in a modern browser. No application build step or installation is required.

## Hosting
The site is deployed through GitHub Actions at [https://pytan1872.github.io/pytan-ai/](https://pytan1872.github.io/pytan-ai/). Pushes to `main` trigger a new deployment.

## Security and client confidentiality
- Never commit API keys, passwords, private client assets or confidential credentials.
- Share client material with external AI services only when permitted by the client and applicable agreements.
- Export backups to a location you control; backup files may contain client briefs and model responses.

## Next engineering milestones
1. Add secure authentication and shared database storage for cross-device work.
2. Add optional file metadata and cloud asset links.
3. Add server-side provider adapters with explicit user consent, usage limits and cost controls.
4. Add durable workflow orchestration and tool integrations after the provider/API architecture is selected.
