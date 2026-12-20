"use strict";
const $ = id => document.getElementById(id);
const STORE = "pytan-ai-workspace-v2";
const LEGACY = "pytan-ai-projects-v1";
const PROJECT_STAGES = ["Briefing", "Strategy", "Design development", "Review", "Final delivery", "Archived"];
const state = { projects: [], sessions: [], prompts: {}, draft: {}, editingProjectId: null };

function safeRead(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch { return fallback; }
}
function notify(message) {
  const node = $("toast");
  if (!node) return;
  node.textContent = message;
  node.classList.add("show");
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => node.classList.remove("show"), 2600);
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
}
function persist() {
  try {
    localStorage.setItem(STORE, JSON.stringify({
      projects: state.projects, sessions: state.sessions, draft: readDraft()
    }));
    return true;
  } catch (error) {
    notify("Could not save locally. Export a backup or reduce stored content.");
    return false;
  }
}
function readDraft() {
  return {
    projectId: $("taskProject")?.value || "",
    discipline: $("discipline")?.value || "Brand identity",
    mode: $("mode")?.value || "parallel",
    task: $("task")?.value || "",
    refs: $("refs")?.value || "",
    responses: {
      chat: $("respChat")?.value || "",
      claude: $("respClaude")?.value || "",
      gemini: $("respGemini")?.value || ""
    },
    synthesisPrompt: $("synthesisPrompt")?.value || ""
  };
}
function restoreDraft(draft) {
  if (!draft) return;
  if ($("discipline") && draft.discipline) $("discipline").value = draft.discipline;
  if ($("mode") && draft.mode) $("mode").value = draft.mode;
  if ($("task")) $("task").value = draft.task || "";
  if ($("refs")) $("refs").value = draft.refs || "";
  if ($("respChat")) $("respChat").value = draft.responses?.chat || "";
  if ($("respClaude")) $("respClaude").value = draft.responses?.claude || "";
  if ($("respGemini")) $("respGemini").value = draft.responses?.gemini || "";
  if ($("synthesisPrompt")) $("synthesisPrompt").value = draft.synthesisPrompt || "";
  if ($("taskProject")) $("taskProject").value = draft.projectId || "";
}
function saveDraftQuietly() {
  try {
    localStorage.setItem(STORE, JSON.stringify({
      projects: state.projects,
      sessions: state.sessions,
      draft: readDraft()
    }));
  } catch (_) { /* surfaced when the user explicitly saves */ }
}
function openDialog(project = null) {
  state.editingProjectId = project?.id || null;
  $("projectDialogTitle").textContent = project ? "Edit project" : "Create a project";
  $("projectSubmitLabel").textContent = project ? "Save changes" : "Create project";
  $("projectName").value = project?.name || "";
  $("projectKind").value = project?.kind || "Brand identity";
  $("projectBrief").value = project?.brief || "";
  $("projectStage").value = project?.stage || "Briefing";
  $("projectDialog").showModal();
}
$("newTop").onclick = $("newProject").onclick = () => openDialog();
$("closeDialog").onclick = $("cancelDialog").onclick = () => $("projectDialog").close();

$("projectForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("projectName").value.trim();
  if (!name) return;
  const fields = { name, kind: $("projectKind").value, brief: $("projectBrief").value.trim(), stage: $("projectStage").value };
  if (state.editingProjectId) {
    const project = state.projects.find(item => item.id === state.editingProjectId);
    if (project) Object.assign(project, fields);
    notify("Project updated.");
  } else {
    state.projects.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), ...fields, created: new Date().toISOString() });
    notify("Project created.");
  }
  state.editingProjectId = null;
  $("projectDialog").close();
  $("projectForm").reset();
  renderProjects();
  persist();
});

function renderProjects() {
  $("count").textContent = state.projects.length;
  const selected = $("taskProject").value;
  $("taskProject").innerHTML = '<option value="">General design task</option>' +
    state.projects.map(project => '<option value="' + escapeHTML(project.id) + '">' + escapeHTML(project.name) + '</option>').join("");
  if (state.projects.some(project => project.id === selected)) $("taskProject").value = selected;
  $("projectList").innerHTML = state.projects.length ? state.projects.map(project =>
    '<article class="project-card"><div class="project-meta">' +
    escapeHTML(project.kind.toUpperCase()) + ' · ' + new Date(project.created).toLocaleDateString() +
    '</div><h3>' + escapeHTML(project.name) + '</h3><p>' +
    (escapeHTML(project.brief) || "No brief added yet.") +
    '</p><label class="stage-control">PROJECT STAGE<select data-stage="' + escapeHTML(project.id) + '">' +
    PROJECT_STAGES.map(stage => '<option' + (stage === (project.stage || "Briefing") ? ' selected' : '') + '>' + escapeHTML(stage) + '</option>').join("") +
    '</select></label><div class="project-actions"><button data-edit="' + escapeHTML(project.id) +
    '">Edit details</button><button data-use="' + escapeHTML(project.id) +
    '">Use in collaboration</button><button data-del="' + escapeHTML(project.id) + '">Delete</button></div></article>'
  ).join("") : '<div class="empty"><b>▤</b><strong>No projects yet</strong><span>Create your first project to start coordinating the AI team.</span></div>';
  document.querySelectorAll("[data-use]").forEach(button => button.onclick = () => {
    $("taskProject").value = button.dataset.use;
    const project = state.projects.find(item => item.id === button.dataset.use);
    if (project && !$("task").value.trim()) $("task").value = project.brief || "";
    saveDraftQuietly();
    $("collaboration").scrollIntoView({ behavior: "smooth" });
  });
  document.querySelectorAll("[data-edit]").forEach(button => button.onclick = () => {
    const project = state.projects.find(item => item.id === button.dataset.edit);
    if (project) openDialog(project);
  });
  document.querySelectorAll("[data-stage]").forEach(select => select.onchange = () => {
    const project = state.projects.find(item => item.id === select.dataset.stage);
    if (!project) return;
    project.stage = select.value;
    persist();
    notify("Project stage updated.");
  });
  document.querySelectorAll("[data-del]").forEach(button => button.onclick = () => {
    if (!confirm("Delete this project from this browser? Saved sessions are kept.")) return;
    state.projects = state.projects.filter(project => project.id !== button.dataset.del);
    renderProjects();
    persist();
  });
}

function renderSessions() {
  const list = $("sessionList");
  if (!list) return;
  const query = ($("sessionSearch")?.value || "").trim().toLowerCase();
  const visibleSessions = state.sessions.filter(session => [session.projectName, session.discipline, session.mode, session.task].some(value => String(value || "").toLowerCase().includes(query)));
  list.innerHTML = visibleSessions.length ? visibleSessions.map(session =>
    '<article class="session-card"><div class="session-meta">' +
    escapeHTML(session.projectName || "General design task") + ' · ' +
    escapeHTML(session.discipline || "General creative work") + ' · ' +
    new Date(session.created).toLocaleString() +
    '</div><h3>' + escapeHTML(session.task || "Untitled session") +
    '</h3><p>' + escapeHTML(session.mode || "parallel") +
    ' workflow · ' + Object.values(session.responses || {}).filter(value => String(value || "").trim()).length +
    ' response(s) captured</p><div class="session-actions"><button data-load-session="' +
    escapeHTML(session.id) + '">Reopen session</button><button data-delete-session="' +
    escapeHTML(session.id) + '">Delete session</button></div></article>'
  ).join("") : state.sessions.length ? '<div class="empty"><b>⌕</b><strong>No matching sessions</strong><span>Try another project name, task phrase or workflow.</span></div>' : '<div class="empty"><b>◷</b><strong>No saved sessions yet</strong><span>Save an AI collaboration session and it will appear here.</span></div>';

  document.querySelectorAll("[data-load-session]").forEach(button => button.onclick = () => {
    const session = state.sessions.find(item => item.id === button.dataset.loadSession);
    if (!session) return;
    if (!confirm("Reopen this session? It will replace the current collaboration draft.")) return;
    $("taskProject").value = session.projectId && state.projects.some(item => item.id === session.projectId) ? session.projectId : "";
    $("discipline").value = session.discipline || "Brand identity";
    $("mode").value = session.mode || "parallel";
    $("task").value = session.task || "";
    $("refs").value = session.refs || "";
    $("respChat").value = session.responses?.chat || "";
    $("respClaude").value = session.responses?.claude || "";
    $("respGemini").value = session.responses?.gemini || "";
    $("synthesisPrompt").value = session.synthesisPrompt || "";
    saveDraftQuietly();
    $("collaboration").scrollIntoView({ behavior: "smooth" });
    notify("Saved session reopened.");
  });

  document.querySelectorAll("[data-delete-session]").forEach(button => button.onclick = () => {
    if (!confirm("Delete this saved session from this browser?")) return;
    state.sessions = state.sessions.filter(item => item.id !== button.dataset.deleteSession);
    persist();
    renderSessions();
    notify("Session deleted.");
  });
}

const assistants = {
  chat: {
    name: "ChatGPT", url: "https://chatgpt.com/",
    role: "Act as the lead creative strategist and multidisciplinary design director for Pytan Studios. Translate the brief into clear strategic and creative decisions. Explore original concepts, audience relevance, positioning, hierarchy, visual language, craft and execution. Be decisive, explain the reasoning and challenge generic ideas."
  },
  claude: {
    name: "Claude", url: "https://claude.ai/",
    role: "Act as an exacting independent design critic and systems thinker for Pytan Studios. Challenge assumptions, expose gaps, identify cliché or weak differentiation, assess feasibility and production risks, and propose concrete improvements. Do not agree for politeness. Separate major issues from minor preferences."
  },
  gemini: {
    name: "Gemini", url: "https://gemini.google.com/",
    role: "Act as a visual research and creative exploration partner for Pytan Studios. Analyse the category, visual conventions, references and opportunities for differentiation. Suggest useful visual research directions, composition, material, typography, colour and image approaches as relevant. Clearly distinguish observed evidence from speculation."
  }
};
function projectContext(project) {
  return project
    ? "PROJECT: " + project.name + "\nPROJECT TYPE: " + project.kind + "\nAPPROVED PROJECT BRIEF: " + (project.brief || "Not supplied") + "\n"
    : "PROJECT: General design task\n";
}
function makePrompt(key, draft, project) {
  const assistant = assistants[key];
  const task = draft.task.trim();
  const discipline = draft.discipline || "General creative work";
  const common = "PYTAN STUDIOS — CREATIVE WORK ORDER\n" +
    projectContext(project) +
    "DESIGN DISCIPLINE: " + discipline + "\nTASK: " + task + "\nREFERENCE NOTES: " + (draft.refs.trim() || "None supplied") +
    "\n\n" + assistant.role + "\n\n";
  const modeInstructions = {
    parallel: "Work independently. Do not assume you have seen another model's response. Deliver your own strongest thinking.",
    strategy: "Develop 2–3 genuinely distinct creative territories. Recommend one and explain why it is strongest.",
    critique: "Prioritise the most consequential weaknesses in the brief or proposed direction. Give actionable corrections, not vague taste judgments.",
    visual: "Focus on visual research, reference strategy and a differentiated visual direction. Do not invent sources or claim to have viewed references that were not supplied.",
    relay: "Review the previous assistant's response pasted below. Identify what is strong, what is incorrect or missing, where it conflicts with the brief, and how to improve it.\n\n[PASTE THE OTHER ASSISTANT'S RESPONSE HERE]"
  };
  return common + "WORK MODE: " + (draft.mode || "parallel") + "\n" +
    (modeInstructions[draft.mode] || modeInstructions.parallel) +
    "\n\nDELIVER YOUR RESPONSE IN THIS STRUCTURE:\n" +
    "1. Brief interpretation — what success actually means.\n" +
    "2. Strategic / creative analysis — discipline-specific, not generic.\n" +
    "3. Recommended direction(s) — concrete and executable.\n" +
    "4. Visual or production considerations — only those relevant to this discipline.\n" +
    "5. Risks, clichés and weak points — be candid.\n" +
    "6. Assumptions and unanswered questions.\n" +
    "7. Next actions for the designer.\n\n" +
    "Respect the brief. Do not invent client facts, research findings or capabilities. Do not assume Pytan Studios only designs websites; respond to the stated discipline.";
}
function generatePrompts() {
  const draft = readDraft();
  if (!draft.task.trim()) { notify("Add a task or brief first."); $("task").focus(); return; }
  const project = state.projects.find(item => item.id === draft.projectId);
  const order = draft.mode === "strategy" ? ["chat","claude","gemini"] :
    draft.mode === "critique" ? ["claude","chat","gemini"] :
    draft.mode === "visual" ? ["gemini","chat","claude"] : ["chat","claude","gemini"];
  state.prompts = {};
  order.forEach(key => { state.prompts[key] = makePrompt(key, draft, project); });
  $("prompts").innerHTML = order.map(key =>
    '<article class="prompt-card"><h4>' + assistants[key].name + ' · ' +
    (draft.mode === "parallel" ? "Independent analysis" : draft.mode === "relay" ? "Response review" : "Assigned perspective") +
    '</h4><pre>' + escapeHTML(state.prompts[key]) + '</pre><div class="prompt-actions">' +
    '<button data-copy="' + key + '">Copy prompt</button><a href="' + assistants[key].url +
    '" target="_blank" rel="noopener">Open ' + assistants[key].name + ' ↗</a></div></article>'
  ).join("");
  document.querySelectorAll("[data-copy]").forEach(button => button.onclick = async () => {
    await copyText(state.prompts[button.dataset.copy], assistants[button.dataset.copy].name + " prompt copied.");
  });
  saveDraftQuietly();
  notify("Three discipline-aware prompts are ready.");
}
async function copyText(value, successMessage) {
  try {
    await navigator.clipboard.writeText(value);
    notify(successMessage);
  } catch (_) {
    notify("Clipboard access blocked. Select the text and copy it manually.");
  }
}
function buildSynthesis() {
  const draft = readDraft();
  const entries = [
    ["CHATGPT", draft.responses.chat],
    ["CLAUDE", draft.responses.claude],
    ["GEMINI", draft.responses.gemini]
  ].filter(([, response]) => response.trim());
  if (!entries.length) { notify("Paste at least one AI response first."); return; }
  const project = state.projects.find(item => item.id === draft.projectId);
  const synthesis = "PYTAN STUDIOS — CREATIVE DIRECTOR SYNTHESIS\n\n" +
    projectContext(project) + "DESIGN DISCIPLINE: " + draft.discipline +
    "\nORIGINAL TASK: " + draft.task +
    "\nREFERENCE NOTES: " + (draft.refs || "None supplied") +
    "\n\nYou are the synthesis lead. Review the collected model responses below. Do not simply average opinions or force consensus. Test every recommendation against the original brief. Identify agreement, meaningful disagreement, unsupported claims, blind spots and contradictions. Give the Creative Director a clear decision-ready recommendation. Do not claim that you independently verified facts or viewed assets unless they are included.\n\n" +
    entries.map(([name, response]) => "===== " + name + " RESPONSE =====\n" + response).join("\n\n") +
    "\n\nSYNTHESIS OUTPUT:\n1. Shared conclusions supported by reasoning.\n2. Important disagreements and the strongest argument on each side.\n3. Weak, generic, impractical or unsupported suggestions to reject.\n4. Best overall creative direction and why it fits the brief.\n5. Specific visual / execution principles for this discipline.\n6. Risks, production constraints and unresolved questions.\n7. A concise action plan for the designer.\n8. Final decision checklist for the Creative Director.\n\nBe rigorous, specific and candid. Preserve the designer's authorship and the client's approved constraints.";
  $("synthesisPrompt").value = synthesis;
  saveDraftQuietly();
  notify("Synthesis prompt built from " + entries.length + " response(s).");
}
function saveSession() {
  const draft = readDraft();
  if (!draft.task.trim()) { notify("Add a task before saving a session."); return; }
  const project = state.projects.find(item => item.id === draft.projectId);
  state.sessions.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    created: new Date().toISOString(),
    projectName: project?.name || "General design task",
    projectId: project?.id || "",
    discipline: draft.discipline, mode: draft.mode, task: draft.task,
    refs: draft.refs, responses: draft.responses, synthesisPrompt: draft.synthesisPrompt
  });
  state.sessions = state.sessions.slice(0, 40);
  if (project) project.stage = "Review";
  persist();
  renderProjects();
  renderSessions();
  notify("Session saved in this browser.");
}
function exportWorkspace() {
  const payload = {
    product: "Pytan AI Workspace",
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    projects: state.projects,
    sessions: state.sessions,
    currentDraft: readDraft()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "pytan-ai-workspace-backup-" + new Date().toISOString().slice(0,10) + ".json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  notify("Workspace backup exported.");
}

function importWorkspace(file) {
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) {
    notify("Backup is too large. Maximum supported size is 10 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const payload = JSON.parse(String(reader.result || ""));
      const validProjects = Array.isArray(payload.projects) && payload.projects.every(project =>
        project && typeof project.id === "string" && typeof project.name === "string" &&
        typeof project.kind === "string" && typeof project.created === "string"
      );
      const validSessions = Array.isArray(payload.sessions) && payload.sessions.every(session =>
        session && typeof session.id === "string" && typeof session.task === "string"
      );
      if (payload.product !== "Pytan AI Workspace" || payload.schemaVersion !== 2 ||
          !validProjects || !validSessions) {
        notify("This file is not a valid Pytan AI version 2 backup.");
        return;
      }
      if (!confirm("Import this backup? It will replace the projects, sessions and draft in this browser.")) return;
      state.projects = payload.projects;
      state.sessions = payload.sessions;
      state.draft = payload.currentDraft && typeof payload.currentDraft === "object" ? payload.currentDraft : {};
      renderProjects();
      renderSessions();
      restoreDraft(state.draft);
      if (persist()) notify("Workspace backup imported.");
    } catch (_) {
      notify("Could not read this backup. Check that the JSON file is valid.");
    }
  };
  reader.onerror = () => notify("Could not read the selected backup file.");
  reader.readAsText(file);
}

function init() {
  const saved = safeRead(STORE, null);
  if (saved && Array.isArray(saved.projects)) {
    state.projects = saved.projects;
    state.sessions = Array.isArray(saved.sessions) ? saved.sessions : [];
    state.draft = saved.draft || {};
  } else {
    state.projects = safeRead(LEGACY, []);
    state.sessions = [];
  }
  renderProjects();
  renderSessions();
  restoreDraft(state.draft);
  $("makePrompts").onclick = generatePrompts;
  $("saveSession").onclick = saveSession;
  $("buildSynthesis").onclick = buildSynthesis;
  $("copySynthesis").onclick = () => {
    if (!$("synthesisPrompt").value.trim()) { notify("Build the synthesis prompt first."); return; }
    copyText($("synthesisPrompt").value, "Synthesis prompt copied.");
  };
  $("exportWorkspace").onclick = exportWorkspace;
  $("sessionSearch").addEventListener("input", renderSessions);
  $("importBackup").onclick = () => $("importFile").click();
  $("importFile").addEventListener("change", event => {
    importWorkspace(event.target.files?.[0]);
    event.target.value = "";
  });
  ["taskProject","discipline","mode","task","refs","respChat","respClaude","respGemini","synthesisPrompt"].forEach(id => {
    $(id).addEventListener("change", saveDraftQuietly);
    $(id).addEventListener("input", saveDraftQuietly);
  });
}
init();
