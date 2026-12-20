# Pytan AI — Operating Workflow

## Project lifecycle
1. Create a project and record the approved brief.
2. Edit project details whenever the approved name, type or brief changes. Keep the project stage current: **Briefing → Strategy → Design development → Review → Final delivery**. Use **Archived** for completed or paused work.
3. Select the actual design discipline: identity, logo, packaging, print, editorial, social, illustration, motion, campaign, presentation, UI/digital product, signage or another creative field.
4. Generate independent role-specific prompts for ChatGPT, Claude and Gemini.
5. Run each prompt in the relevant assistant account and review the response.
6. Paste the responses into the Pytan AI response workbench.
7. Generate a synthesis prompt and submit it to the assistant best suited to lead the synthesis.
8. Compare the synthesis against the original brief; record disagreements and decisions.
9. Execute the design in the appropriate tools (for example Inkscape, Photoshop or other discipline-specific software).
10. Run a structured quality review against the brief.
11. Save the session and export a JSON backup.
12. Search the **Saved sessions** archive by project, task, discipline or workflow; reopen work or delete sessions that are no longer needed.
13. To move the workspace to another browser or device, import a valid Pytan AI JSON backup. Importing replaces the current local projects, sessions and draft after confirmation.

## Collaboration modes
- **Parallel:** All assistants independently analyse the same task.
- **Creative direction:** ChatGPT leads with creative territories; other assistants provide critique and visual research.
- **Critical review:** Claude leads with a rigorous critique; the others provide complementary analysis.
- **Visual research:** Gemini leads with reference and visual exploration; the others assess strategic fit.
- **Relay:** A response from one assistant is supplied to another for a structured critique.
- **Synthesis:** The workspace assembles the collected responses into a decision-oriented prompt. The selected assistant produces the synthesis.

## Assistant roles
Roles are starting points, not restrictions. Every assistant can be asked to work across design disciplines.
- **ChatGPT:** Strategy, concept development, creative direction and synthesis.
- **Claude:** Critical analysis, consistency checks, documentation and alternatives.
- **Gemini:** Visual research, reference interpretation and independent exploration.

## Rules
- The human Creative Director has final authority.
- Assistants must separate observed facts, assumptions and suggestions.
- Disagreement is useful; do not reward empty consensus.
- Never silently replace an approved creative decision.
- Require discipline-specific thinking; do not assume every project is a website.
- Share only client materials that are permitted to be processed by external AI services.

## Current technical architecture
The deployed app is a static, free-first browser application. It creates prompts and coordinates the human transfer of model responses. It does not have direct access to consumer AI accounts, provider APIs, background agents or automatic AI-to-AI messaging. Those require provider API access and a secure server-side layer; API keys must never be exposed in front-end code.

Projects, sessions and the current draft are stored in local browser storage. They are not synced across devices. Use the **Export backup** action to download a portable JSON backup. Treat backups as confidential if they contain client briefs or model responses.

## Hosting
The site is deployed through GitHub Actions at https://pytan1872.github.io/pytan-ai/.
