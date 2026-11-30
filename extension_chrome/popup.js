import { t } from "./i18n.js";
import { normalizeDomainInput } from "./src/core.js";

const byId = (id) => document.getElementById(id);
const list = byId("domains");
const input = byId("domain");
const errorText = byId("inputError");
const status = byId("status");
const save = byId("save");
const retry = byId("retry");
const reload = byId("reload");

let baseline;
let draft = [];
let pending = false;
let conflict = false;
let busy = false;

function show(message, kind = "") {
  status.textContent = message;
  status.dataset.kind = kind;
}

function inputError(message = "") {
  errorText.textContent = message;
  errorText.hidden = !message;
}

const dirty = () => Boolean(baseline && JSON.stringify(baseline.domains) !== JSON.stringify(draft));

function renderControls() {
  input.disabled = busy || !baseline || conflict;
  byId("addDomain").disabled = input.disabled;
  for (const control of list.querySelectorAll("button, input")) control.disabled = busy || conflict;
  save.disabled = busy || !dirty() || conflict;
  retry.disabled = busy;
  retry.hidden = !pending || conflict || dirty();
  reload.hidden = !conflict;
}

function showState() {
  if (pending) show(t("pending"), "error");
  else if (dirty()) show(t("unsaved"));
  else if (baseline) show(t("applied", baseline.domains.filter(({ enabled }) => enabled).length), "success");
}

function renderList() {
  const rows = draft.map((item, index) => {
    const row = document.createElement("li");
    row.className = "setting";
    const label = document.createElement("label");
    label.textContent = item.domain;
    label.htmlFor = "rule-" + index;
    const switchWrap = document.createElement("span");
    switchWrap.className = "switch";
    const toggle = document.createElement("input");
    toggle.id = label.htmlFor;
    toggle.type = "checkbox";
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-label", t("blockDomain", item.domain));
    toggle.checked = item.enabled;
    toggle.addEventListener("change", () => {
      item.enabled = toggle.checked;
      if (!conflict) showState();
      renderControls();
    });
    switchWrap.append(toggle);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "plain";
    remove.textContent = t("remove");
    remove.setAttribute("aria-label", t("removeDomain", item.domain));
    remove.addEventListener("click", () => {
      draft.splice(index, 1);
      renderList();
      (list.querySelectorAll("button")[index] || input).focus();
    });
    row.append(label, switchWrap, remove);
    return row;
  });
  if (!rows.length && baseline) {
    const empty = document.createElement("li");
    empty.className = "muted";
    empty.textContent = t("empty");
    rows.push(empty);
  }
  list.replaceChildren(...rows);
  renderControls();
  if (!conflict) showState();
}

function adopt(reply) {
  baseline = reply.settings;
  draft = baseline.domains.map((item) => ({ ...item }));
  pending = Boolean(reply.pending);
  conflict = false;
  renderList();
}

async function read() {
  const reply = await chrome.runtime.sendMessage({ type: "get" });
  if (!reply?.ok || !Array.isArray(reply.settings?.domains)) throw new Error("read");
  return reply;
}

async function load() {
  busy = true;
  renderControls();
  try {
    adopt(await read());
  } catch {
    conflict = true;
    show(t("loadError"), "error");
  } finally {
    busy = false;
    renderControls();
  }
}

byId("add").addEventListener("submit", (event) => {
  event.preventDefault();
  if (busy || !baseline) return;
  let domain;
  try { domain = normalizeDomainInput(input.value); } catch {
    inputError(t("invalidDomain"));
    return;
  }
  if (draft.some((rule) => rule.domain === domain)) {
    inputError(t("duplicate"));
    return;
  }
  draft.push({ domain, enabled: true });
  input.value = "";
  inputError();
  renderList();
  input.focus();
});
input.addEventListener("input", () => inputError());
reload.addEventListener("click", load);

async function submit() {
  busy = true;
  renderControls();
  show(t("saving"));
  try {
    const reply = await chrome.runtime.sendMessage({
      type: "save", settings: { domains: draft }, baseRevision: baseline.revision,
    });
    if (reply?.ok) {
      adopt(reply);
    } else if (reply?.saved) {
      const readback = await read();
      if (readback.settings.revision === baseline.revision + 1 &&
          JSON.stringify(readback.settings.domains) === JSON.stringify(draft)) {
        adopt({ ...readback, pending: true });
      } else {
        conflict = true;
        show(t("stale"), "error");
      }
    } else if (reply?.code === "conflict") {
      conflict = true;
      show(t("stale"), "error");
    } else {
      show(t("saveError"), "error");
    }
  } catch {
    // A lost receiver can occur after persistence. Reload explicitly to avoid
    // retrying an operation whose outcome is unknown with a stale revision.
    conflict = true;
    show(t("unknownSave"), "error");
  } finally {
    busy = false;
    renderControls();
  }
}

save.addEventListener("click", submit);
retry.addEventListener("click", submit);

await load();
