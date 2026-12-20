const { test, expect } = require("@playwright/test");
const fs = require("node:fs/promises");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("dashboard loads with all navigation sections and an empty project state", async ({ page }) => {
  await expect(page).toHaveTitle(/Pytan AI/);
  for (const id of ["overview", "projects", "history", "collaboration", "team", "protocol"]) {
    await expect(page.locator("#" + id)).toBeVisible();
  }
  await expect(page.locator("#count")).toHaveText("0");
  await expect(page.locator("#projectList .empty")).toContainText("No projects yet");
  await expect(page.locator("#sessionList .empty")).toContainText("No saved sessions yet");
  await expect(page.locator("#makePrompts")).toBeVisible();
  await expect(page.locator("#saveSession")).toBeVisible();
  await expect(page.locator("#exportWorkspace")).toBeVisible();
  await expect(page.locator("#importBackup")).toBeVisible();
});

test("creates a project, uses its brief, and generates three discipline-aware prompts", async ({ page }) => {
  await page.locator("#newTop").click();
  await expect(page.locator("#projectDialog")).toBeVisible();
  await page.locator("#projectName").fill("Vortex Coffee Co.");
  await page.locator("#projectKind").selectOption({ label: "Brand identity" });
  await page.locator("#projectBrief").fill("Premium coffee brand for young urban professionals.");
  await page.locator("#projectForm button[type=submit]").click();

  await expect(page.locator("#count")).toHaveText("1");
  await expect(page.locator(".project-card h3")).toHaveText("Vortex Coffee Co.");
  await page.getByRole("button", { name: "Use in collaboration" }).click();
  await expect(page.locator("#taskProject")).not.toHaveValue("");
  await expect(page.locator("#task")).toHaveValue("Premium coffee brand for young urban professionals.");

  await page.locator("#task").fill("Develop a distinctive identity system and packaging direction.");
  await page.locator("#discipline").selectOption({ label: "Packaging design" });
  await page.locator("#refs").fill("Avoid generic coffee-bean symbols.");
  await page.locator("#makePrompts").click();

  await expect(page.locator(".prompt-card")).toHaveCount(3);
  const promptText = await page.locator(".prompt-card pre").allTextContents();
  for (const prompt of promptText) {
    expect(prompt).toContain("Vortex Coffee Co.");
    expect(prompt).toContain("Packaging design");
    expect(prompt).toContain("Avoid generic coffee-bean symbols.");
    expect(prompt).toContain("Develop a distinctive identity system");
  }
  await expect(page.locator(".prompt-card h4").nth(0)).toContainText("ChatGPT");
  await expect(page.locator(".prompt-card h4").nth(1)).toContainText("Claude");
  await expect(page.locator(".prompt-card h4").nth(2)).toContainText("Gemini");
});

test("collaboration modes assign the intended lead and relay instructions", async ({ page }) => {
  await page.locator("#task").fill("Create a poster campaign for a music festival.");

  await page.locator("#mode").selectOption("strategy");
  await page.locator("#makePrompts").click();
  await expect(page.locator(".prompt-card h4").first()).toContainText("ChatGPT");
  await expect(page.locator(".prompt-card pre").first()).toContainText("2–3 genuinely distinct creative territories");

  await page.locator("#mode").selectOption("critique");
  await page.locator("#makePrompts").click();
  await expect(page.locator(".prompt-card h4").first()).toContainText("Claude");
  await expect(page.locator(".prompt-card pre").first()).toContainText("Prioritise the most consequential weaknesses");

  await page.locator("#mode").selectOption("visual");
  await page.locator("#makePrompts").click();
  await expect(page.locator(".prompt-card h4").first()).toContainText("Gemini");
  await expect(page.locator(".prompt-card pre").first()).toContainText("visual research");

  await page.locator("#mode").selectOption("relay");
  await page.locator("#makePrompts").click();
  await expect(page.locator(".prompt-card pre").first()).toContainText("[PASTE THE OTHER ASSISTANT'S RESPONSE HERE]");
});

test("guards empty input, builds synthesis from supplied responses, saves and restores a session", async ({ page }) => {
  await page.locator("#makePrompts").click();
  await expect(page.locator("#toast")).toContainText("Add a task or brief first.");
  await page.locator("#buildSynthesis").click();
  await expect(page.locator("#toast")).toContainText("Paste at least one AI response first.");
  await page.locator("#saveSession").click();
  await expect(page.locator("#toast")).toContainText("Add a task before saving a session.");

  await page.locator("#task").fill("Design a premium stainless-steel fabrication brand identity.");
  await page.locator("#discipline").selectOption({ label: "Brand identity" });
  await page.locator("#respChat").fill("ChatGPT recommends a precise geometric mark and restrained typography.");
  await page.locator("#respClaude").fill("Claude warns that geometric marks are common and asks for a stronger differentiator.");
  await page.locator("#respGemini").fill("Gemini suggests exploring material finishes and industrial visual references.");
  await page.locator("#buildSynthesis").click();

  const synthesis = page.locator("#synthesisPrompt");
  await expect(synthesis).toHaveValue(/CREATIVE DIRECTOR SYNTHESIS/);
  await expect(synthesis).toHaveValue(/ChatGPT recommends/);
  await expect(synthesis).toHaveValue(/Claude warns/);
  await expect(synthesis).toHaveValue(/Gemini suggests/);
  await expect(synthesis).toHaveValue(/Important disagreements/);

  await page.locator("#saveSession").click();
  await expect(page.locator("#toast")).toContainText("Session saved");
  await expect(page.locator(".project-card")).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("pytan-ai-workspace-v2")));
  expect(saved.sessions).toHaveLength(1);
  expect(saved.sessions[0].task).toContain("stainless-steel");
  expect(saved.sessions[0].responses.chat).toContain("geometric mark");
  await expect(page.locator(".session-card")).toHaveCount(1);
  await expect(page.locator(".session-card h3")).toContainText("stainless-steel");

  await page.locator("#task").fill("Temporary unsaved replacement.");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Reopen session" }).click();
  await expect(page.locator("#task")).toHaveValue("Design a premium stainless-steel fabrication brand identity.");

  await page.reload();
  await expect(page.locator("#task")).toHaveValue("Design a premium stainless-steel fabrication brand identity.");
  await expect(page.locator("#respChat")).toHaveValue(/geometric mark/);
  await expect(page.locator("#synthesisPrompt")).toHaveValue(/CREATIVE DIRECTOR SYNTHESIS/);
});

test("exports a valid portable JSON backup", async ({ page }) => {
  await page.locator("#task").fill("Create a visual identity for a new studio.");
  await page.locator("#saveSession").click();
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#exportWorkspace").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^pytan-ai-workspace-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const filePath = await download.path();
  const backup = JSON.parse(await fs.readFile(filePath, "utf8"));
  expect(backup.product).toBe("Pytan AI Workspace");
  expect(backup.schemaVersion).toBe(2);
  expect(backup.currentDraft.task).toContain("visual identity");
  expect(backup.sessions).toHaveLength(1);
});

test("escapes project names and safely deletes a project without deleting saved sessions", async ({ page }) => {
  await page.locator("#newProject").click();
  const hostileName = '<img src=x onerror=alert("xss")>';
  await page.locator("#projectName").fill(hostileName);
  await page.locator("#projectForm button[type=submit]").click();
  await expect(page.locator(".project-card h3")).toHaveText(hostileName);
  await expect(page.locator(".project-card img")).toHaveCount(0);

  await page.locator("#task").fill("A saved session that should survive project deletion.");
  await page.locator("#saveSession").click();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.locator("#count")).toHaveText("0");
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem("pytan-ai-workspace-v2")));
  expect(data.projects).toHaveLength(0);
  expect(data.sessions).toHaveLength(1);
});

test("migrates the legacy project list", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("pytan-ai-projects-v1", JSON.stringify([{
      id: "legacy-1",
      name: "Legacy Brand",
      kind: "Brand identity",
      brief: "A project from the previous workspace version.",
      created: "2026-01-01T00:00:00.000Z",
      stage: "Briefing"
    }]));
  });
  await page.goto("/");
  await expect(page.locator("#count")).toHaveText("1");
  await expect(page.locator(".project-card h3")).toHaveText("Legacy Brand");
  await expect(page.locator('#taskProject option[value="legacy-1"]')).toHaveText("Legacy Brand");
});

test("mobile layout does not introduce horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator("#newTop")).toBeVisible();
  await expect(page.locator("#makePrompts")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test("copies a generated prompt to the clipboard", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.locator("#task").fill("Create an editorial layout for a design journal.");
  await page.locator("#makePrompts").click();
  await page.locator(".prompt-card").first().getByRole("button", { name: "Copy prompt" }).click();
  await expect(page.locator("#toast")).toContainText("prompt copied");
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain("Create an editorial layout");
  expect(clipboard).toContain("PYTAN STUDIOS");
});

test("deletes an archived session without affecting other project data", async ({ page }) => {
  await page.locator("#task").fill("Archive cleanup test.");
  await page.locator("#saveSession").click();
  await expect(page.locator(".session-card")).toHaveCount(1);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete session" }).click();
  await expect(page.locator("#sessionList .empty")).toContainText("No saved sessions yet");
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem("pytan-ai-workspace-v2")));
  expect(data.sessions).toHaveLength(0);
});

test("restores a full workspace from an exported backup", async ({ page }) => {
  await page.locator("#newProject").click();
  await page.locator("#projectName").fill("Backup Restore Project");
  await page.locator("#projectBrief").fill("A project included in the backup.");
  await page.locator("#projectForm button[type=submit]").click();
  await page.locator("#task").fill("Restore this complete creative work session.");
  await page.locator("#respChat").fill("Restored response content.");
  await page.locator("#saveSession").click();

  const downloadPromise = page.waitForEvent("download");
  await page.locator("#exportWorkspace").click();
  const download = await downloadPromise;
  const backupPath = await download.path();

  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete session" }).click();
  await expect(page.locator("#count")).toHaveText("0");
  await expect(page.locator("#sessionList .empty")).toBeVisible();

  page.once("dialog", dialog => dialog.accept());
  await page.locator("#importFile").setInputFiles(backupPath);
  await expect(page.locator("#toast")).toContainText("Workspace backup imported.");
  await expect(page.locator("#count")).toHaveText("1");
  await expect(page.locator(".project-card h3")).toHaveText("Backup Restore Project");
  await expect(page.locator(".session-card")).toHaveCount(1);
  await expect(page.locator("#task")).toHaveValue("Restore this complete creative work session.");
  await expect(page.locator("#respChat")).toHaveValue("Restored response content.");
});

test("rejects malformed or unrelated JSON backup files", async ({ page }) => {
  await page.locator("#importFile").setInputFiles({
    name: "not-a-pytan-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ projects: [], sessions: [] }))
  });
  await expect(page.locator("#toast")).toContainText("not a valid Pytan AI version 2 backup");
  await expect(page.locator("#count")).toHaveText("0");
});

test("edits project details and persists stage changes", async ({ page }) => {
  await page.locator("#newProject").click();
  await page.locator("#projectName").fill("Northstar Identity");
  await page.locator("#projectBrief").fill("Initial identity brief.");
  await page.locator("#projectForm button[type=submit]").click();
  await page.getByRole("button", { name: "Edit details" }).click();
  await expect(page.locator("#projectDialogTitle")).toHaveText("Edit project");
  await page.locator("#projectName").fill("Northstar Studio");
  await page.locator("#projectBrief").fill("Revised identity brief with a sharper positioning.");
  await page.locator("#projectStage").selectOption("Strategy");
  await page.locator("#projectSubmitLabel").click();
  await expect(page.locator(".project-card h3")).toHaveText("Northstar Studio");
  await expect(page.locator(".project-card p")).toContainText("sharper positioning");
  await expect(page.locator("[data-stage]").first()).toHaveValue("Strategy");
  await page.reload();
  await expect(page.locator(".project-card h3")).toHaveText("Northstar Studio");
  await expect(page.locator("[data-stage]").first()).toHaveValue("Strategy");
});

test("filters saved sessions by task and project context", async ({ page }) => {
  await page.locator("#newProject").click();
  await page.locator("#projectName").fill("Aster Packaging");
  await page.locator("#projectForm button[type=submit]").click();
  await page.locator("#taskProject").selectOption({ label: "Aster Packaging" });
  await page.locator("#task").fill("Develop a tactile premium tea packaging system.");
  await page.locator("#saveSession").click();
  await page.locator("#taskProject").selectOption("");
  await page.locator("#task").fill("Create an editorial music poster.");
  await page.locator("#saveSession").click();
  await expect(page.locator(".session-card")).toHaveCount(2);
  await page.locator("#sessionSearch").fill("tactile premium tea");
  await expect(page.locator(".session-card")).toHaveCount(1);
  await expect(page.locator(".session-card h3")).toContainText("tactile premium tea");
  await page.locator("#sessionSearch").fill("no matching thing");
  await expect(page.locator("#sessionList .empty")).toContainText("No matching sessions");
  await page.locator("#sessionSearch").fill("");
  await expect(page.locator(".session-card")).toHaveCount(2);
});
