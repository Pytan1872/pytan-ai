# Pytan AI — Creative Command Centre

A free-first, responsive dashboard prototype for coordinating graphic-design work across ChatGPT, Claude and Gemini.

## Current features
- Responsive desktop/mobile dashboard.
- Create and delete project records.
- Store project records in this browser's local storage.
- Generate individual prompts for ChatGPT, Claude and Gemini.
- Copy prompts and open the relevant assistant.
- Prepare parallel, strategy, critique and response-relay workflows.

## Current limitations
- No automatic login to or reading from consumer AI accounts.
- No automatic model API calls or background AI-to-AI messaging.
- No cross-device project synchronisation yet.
- Browser local storage is not a secure database or backup.
- No direct access to local PSD/SVG files.

## Use locally
Open index.html in a modern browser. No build step or installation is required.

## Enable GitHub Pages
1. Open repository **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. The repository includes `.github/workflows/pages.yml`, which deploys the static site on pushes to `main`.
4. After enabling Pages, open the Actions tab and check the **Deploy Pytan AI to GitHub Pages** workflow. The live URL will appear in the successful deployment.

The deployment workflow attempts to enable Pages automatically, but GitHub's connected integration does not have permission to create the Pages site. The repository owner must enable the GitHub Actions source once in Settings.

## Security
Do not commit API keys, passwords, confidential client assets or private credentials. This is a public static front end. API integrations must later be implemented through a secure server, never by embedding secrets in browser JavaScript.

## Next milestones
1. Add secure authentication and a shared database for cross-device projects.
2. Add optional file metadata and cloud asset links.
3. Add server-side AI provider adapters and consent-based API integrations.
4. Add workflow orchestration and MCP tools after validating the manual process.
