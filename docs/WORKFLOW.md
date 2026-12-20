# Pytan AI — Operating Workflow

## Project lifecycle
1. Create a project and record the approved brief.
2. Ask ChatGPT for strategy and creative territories.
3. Give Claude the same brief for independent critical review.
4. Give Gemini the brief and relevant references for visual research.
5. Compare the responses and document disagreements.
6. The Creative Director selects or revises the direction.
7. Execute the design in Inkscape or Photoshop.
8. Run a structured quality review against the original brief.
9. Record final approval and archive deliverables.

## Collaboration modes
- **Individual:** Send a task to one assistant.
- **Parallel:** Ask all assistants independently before comparing.
- **Discussion / relay:** Paste one assistant's response into another assistant's critique prompt.
- **Synthesis:** Ask ChatGPT to consolidate the three sets of findings, including disagreements.

## Rules
- The human Creative Director has final authority.
- AI roles are defaults, not fixed job boundaries.
- Assistants must separate observed facts, assumptions and suggestions.
- Disagreement is useful; do not reward empty consensus.
- Never silently replace an approved creative decision.
- Share only client materials that are permitted to be processed by external AI services.

## Data handling
Version 1 saves project records in browser local storage on the device being used. It is not synced across devices. Keep canonical briefs and deliverables in a separate backed-up cloud workspace until secure shared storage is implemented.


## Hosting setup
The site is deployed by the GitHub Actions workflow at `.github/workflows/pages.yml`. In repository Settings → Pages, set **Build and deployment → Source** to **GitHub Actions**. The repository owner must make this one-time setting change because the connected GitHub integration cannot create the Pages site itself.
