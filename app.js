const PHASE = "http_request_firewall_custom";
const CF_API = "https://api.cloudflare.com/client/v4";
const WP_EXAMPLE =
  '(http.request.uri.path contains "/wp-login.php") or (http.request.uri.path contains "/xmlrpc.php")';

const state = {
  mode: "token",
  auth: null,
  zones: [],
  selected: new Set(),
  search: "",
  expandedId: null,
  rulesetId: null,
  rules: [],
};

const $ = (id) => document.getElementById(id);

function authHeaders() {
  const h = { "Content-Type": "application/json" };
  if (!state.auth) return h;
  if (state.auth.mode === "global") {
    h["X-Auth-Email"] = state.auth.email;
    h["X-Auth-Key"] = state.auth.apiKey;
  } else {
    h["Authorization"] = `Bearer ${state.auth.token}`;
  }
  return h;
}

async function cf(path, { method = "GET", body } = {}) {
  const res = await fetch(`${CF_API}/${path.replace(/^\//, "")}`, {
    method,
    headers: authHeaders(),
    body: body != null ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const msg =
      (data.errors && data.errors.map((e) => e.message).join("; ")) ||
      data.error ||
      `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function listAllZones() {
  const zones = [];
  let page = 1;
  let totalPages = 1;
  do {
    const data = await cf(
      `zones?page=${page}&per_page=50&order=name&direction=asc`,
    );
    zones.push(...(data.result || []));
    totalPages = data.result_info?.total_pages || 1;
    page += 1;
  } while (page <= totalPages);
  return zones;
}

async function getCustomRules(zoneId) {
  try {
    const data = await cf(
      `zones/${zoneId}/rulesets/phases/${PHASE}/entrypoint`,
    );
    const rules = (data.result?.rules || []).filter(
      (r) => r.action !== "execute",
    );
    return { rulesetId: data.result.id, rules };
  } catch (e) {
    if (e.status === 404) return { rulesetId: null, rules: [] };
    throw e;
  }
}

async function createCustomRule(zoneId, rule) {
  const payload = {
    description: rule.description || "Bulk rule",
    expression: rule.expression,
    action: rule.action,
  };
  try {
    const existing = await cf(
      `zones/${zoneId}/rulesets/phases/${PHASE}/entrypoint`,
    );
    const rulesetId = existing.result.id;
    const created = await cf(`zones/${zoneId}/rulesets/${rulesetId}/rules`, {
      method: "POST",
      body: payload,
    });
    const newRule = created.result?.rules?.find(
      (r) =>
        r.description === payload.description &&
        r.expression === payload.expression &&
        r.action === payload.action,
    );
    return { rulesetId, ruleId: newRule?.id };
  } catch (e) {
    if (e.status !== 404) throw e;
    const created = await cf(`zones/${zoneId}/rulesets`, {
      method: "POST",
      body: {
        name: "default",
        kind: "zone",
        phase: PHASE,
        rules: [payload],
      },
    });
    return {
      rulesetId: created.result.id,
      ruleId: created.result.rules?.[0]?.id,
    };
  }
}

async function deleteCustomRule(zoneId, rulesetId, ruleId) {
  await cf(`zones/${zoneId}/rulesets/${rulesetId}/rules/${ruleId}`, {
    method: "DELETE",
  });
}

function setMode(mode) {
  state.mode = mode;
  const active = "rounded-md bg-ink px-3 py-1.5 text-sm text-white";
  const idle =
    "rounded-md bg-neutral-100 px-3 py-1.5 text-sm text-mute hover:bg-neutral-200";
  $("mode-token").className = mode === "token" ? active : idle;
  $("mode-global").className = mode === "global" ? active : idle;
  $("token-fields").classList.toggle("hidden", mode !== "token");
  $("global-fields").classList.toggle("hidden", mode !== "global");
}

function setConnected(connected) {
  $("main").classList.toggle("hidden", !connected);
  $("connected-badge").classList.toggle("hidden", !connected);
  $("btn-disconnect").classList.toggle("hidden", !connected);
  $("btn-connect").classList.toggle("hidden", connected);
}

function filteredZones() {
  const q = state.search.trim().toLowerCase();
  return q
    ? state.zones.filter((z) => z.name.toLowerCase().includes(q))
    : state.zones;
}

function updateMeta() {
  $("zones-meta").textContent = `${state.zones.length} موقع · ${state.selected.size} محدد`;
  $("btn-apply").textContent = `تطبيق على ${state.selected.size} موقع محدد`;
  $("btn-apply").disabled =
    state.selected.size === 0 || !$("rule-expr").value.trim();
  const filtered = filteredZones();
  const allSelected =
    filtered.length > 0 && filtered.every((z) => state.selected.has(z.id));
  $("btn-select-all").textContent = allSelected
    ? "إلغاء التحديد"
    : "تحديد الكل";
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderZones() {
  const filtered = filteredZones();
  const el = $("zones-list");
  if (!filtered.length) {
    el.innerHTML =
      '<div class="px-4 py-10 text-center text-sm text-neutral-400">لا توجد مواقع مطابقة</div>';
    updateMeta();
    return;
  }
  el.innerHTML = `<ul class="divide-y divide-neutral-100">${filtered
    .map((zone) => {
      const selected = state.selected.has(zone.id);
      const expanded = state.expandedId === zone.id;
      const plan = zone.plan?.name ? ` · ${zone.plan.name}` : "";
      return `<li class="flex items-center gap-3 px-3 py-2.5 hover:bg-neutral-50 ${expanded ? "bg-neutral-50" : ""}">
        <input type="checkbox" data-toggle="${zone.id}" ${selected ? "checked" : ""} class="h-4 w-4 rounded border-neutral-300" aria-label="تحديد ${zone.name}" />
        <button type="button" data-expand="${zone.id}" class="min-w-0 flex-1 text-start">
          <div class="truncate text-sm font-medium text-ink">${escapeHtml(zone.name)}</div>
          <div class="truncate text-xs text-neutral-400">${escapeHtml(zone.status)}${escapeHtml(plan)}</div>
        </button>
        <button type="button" data-expand="${zone.id}" class="shrink-0 text-xs text-mute hover:text-ink">
          ${expanded ? "إخفاء القواعد" : "عرض القواعد"}
        </button>
      </li>`;
    })
    .join("")}</ul>`;
  updateMeta();
}

function renderRules() {
  const panel = $("rules-panel");
  if (!state.expandedId) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  const zone = state.zones.find((z) => z.id === state.expandedId);
  $("rules-title").textContent = `قواعد ${zone?.name || ""}`;

  const list = $("rules-list");
  if (!state.rules.length) {
    list.innerHTML =
      '<div class="rounded-md border border-line bg-white px-4 py-10 text-center text-sm text-neutral-400">لا توجد قواعد مخصصة لهذا الموقع</div>';
    return;
  }
  list.innerHTML = `<ul class="divide-y divide-neutral-100 overflow-hidden rounded-md border border-line bg-white">${state.rules
    .map(
      (rule) => `<li class="px-4 py-3">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="text-sm font-medium text-ink">${escapeHtml(rule.description || "بدون وصف")}</div>
            <div class="mt-1 break-all font-mono text-xs text-mute" dir="ltr">${escapeHtml(rule.expression)}</div>
            <div class="mt-2 flex flex-wrap gap-2 text-xs text-mute">
              <span class="rounded bg-neutral-100 px-1.5 py-0.5">${escapeHtml(rule.action)}</span>
              ${rule.enabled === false ? '<span class="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700">معطّلة</span>' : ""}
            </div>
          </div>
          <button type="button" data-delete="${rule.id}"
            class="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-40"
            ${!state.rulesetId ? "disabled" : ""}>حذف</button>
        </div>
      </li>`,
    )
    .join("")}</ul>`;
}

function showConnectError(msg) {
  const el = $("connect-error");
  if (!msg) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.textContent = msg;
  el.classList.remove("hidden");
}

$("mode-token").onclick = () => setMode("token");
$("mode-global").onclick = () => setMode("global");

$("btn-connect").onclick = async () => {
  const auth =
    state.mode === "global"
      ? {
          mode: "global",
          email: $("email").value.trim(),
          apiKey: $("api-key").value.trim(),
        }
      : { mode: "token", token: $("token").value.trim() };

  if (auth.mode === "token" && !auth.token) return;
  if (auth.mode === "global" && (!auth.email || !auth.apiKey)) return;

  state.auth = auth;
  $("btn-connect").disabled = true;
  $("btn-connect").textContent = "جاري الاتصال...";
  showConnectError(null);
  try {
    state.zones = await listAllZones();
    state.selected = new Set();
    state.expandedId = null;
    setConnected(true);
    renderZones();
    $("rules-panel").classList.add("hidden");
    $("bulk-results").classList.add("hidden");
  } catch (e) {
    state.auth = null;
    state.zones = [];
    setConnected(false);
    showConnectError(e.message || "فشل الاتصال");
  } finally {
    $("btn-connect").disabled = false;
    $("btn-connect").textContent = "اتصال وجلب المواقع";
  }
};

$("btn-disconnect").onclick = () => {
  state.auth = null;
  state.zones = [];
  state.selected = new Set();
  state.expandedId = null;
  state.rules = [];
  $("token").value = "";
  $("email").value = "";
  $("api-key").value = "";
  setConnected(false);
  showConnectError(null);
};

$("search").oninput = (e) => {
  state.search = e.target.value;
  renderZones();
};

$("btn-select-all").onclick = () => {
  const filtered = filteredZones();
  const allSelected =
    filtered.length > 0 && filtered.every((z) => state.selected.has(z.id));
  if (allSelected) state.selected = new Set();
  else state.selected = new Set(filtered.map((z) => z.id));
  renderZones();
};

$("zones-list").onclick = async (e) => {
  const toggle = e.target.closest("[data-toggle]");
  if (toggle) {
    const id = toggle.getAttribute("data-toggle");
    if (state.selected.has(id)) state.selected.delete(id);
    else state.selected.add(id);
    renderZones();
    return;
  }
  const expand = e.target.closest("[data-expand]");
  if (!expand) return;
  const id = expand.getAttribute("data-expand");
  if (state.expandedId === id) {
    state.expandedId = null;
    renderZones();
    renderRules();
    return;
  }
  state.expandedId = id;
  renderZones();
  $("rules-error").classList.add("hidden");
  $("rules-list").innerHTML =
    '<div class="rounded-md border border-line bg-white px-4 py-10 text-center text-sm text-neutral-400">جاري التحميل...</div>';
  $("rules-panel").classList.remove("hidden");
  try {
    const data = await getCustomRules(id);
    state.rulesetId = data.rulesetId;
    state.rules = data.rules;
    renderRules();
  } catch (err) {
    state.rules = [];
    state.rulesetId = null;
    $("rules-error").textContent = err.message || "فشل جلب القواعد";
    $("rules-error").classList.remove("hidden");
    renderRules();
  }
};

$("rule-expr").oninput = updateMeta;

$("btn-example").onclick = () => {
  $("rule-expr").value = WP_EXAMPLE;
  updateMeta();
};

$("btn-apply").onclick = async () => {
  const expression = $("rule-expr").value.trim();
  if (!expression || state.selected.size === 0) return;
  const rule = {
    description: $("rule-desc").value.trim() || "Bulk rule",
    expression,
    action: $("rule-action").value,
  };
  const btn = $("btn-apply");
  btn.disabled = true;
  btn.textContent = "جاري التطبيق...";
  const results = [];
  for (const zoneId of state.selected) {
    const zone = state.zones.find((z) => z.id === zoneId);
    try {
      const created = await createCustomRule(zoneId, rule);
      results.push({
        zoneId,
        zoneName: zone?.name,
        success: true,
        ruleId: created.ruleId,
      });
    } catch (e) {
      results.push({
        zoneId,
        zoneName: zone?.name,
        success: false,
        error: e.message || "فشل التطبيق",
      });
    }
  }
  const ok = results.filter((r) => r.success).length;
  const fail = results.length - ok;
  const box = $("bulk-results");
  box.classList.remove("hidden");
  box.innerHTML = `
    <div class="mb-2 text-sm text-mute">
      النتيجة:
      <span class="text-emerald-700">${ok} نجح</span>
      ${fail ? ` · <span class="text-red-600">${fail} فشل</span>` : ""}
    </div>
    <ul class="max-h-48 overflow-auto rounded-md border border-line bg-white text-sm">
      ${results
        .map(
          (r) => `<li class="flex items-start justify-between gap-3 border-b border-neutral-100 px-3 py-2 last:border-0">
          <span class="font-medium text-neutral-800">${escapeHtml(r.zoneName || r.zoneId)}</span>
          ${
            r.success
              ? '<span class="shrink-0 text-emerald-600">تم</span>'
              : `<span class="shrink-0 text-end text-red-600">${escapeHtml(r.error)}</span>`
          }
        </li>`,
        )
        .join("")}
    </ul>`;
  if (state.expandedId && state.selected.has(state.expandedId)) {
    try {
      const data = await getCustomRules(state.expandedId);
      state.rulesetId = data.rulesetId;
      state.rules = data.rules;
      renderRules();
    } catch (_) {}
  }
  updateMeta();
};

$("btn-refresh-rules").onclick = async () => {
  if (!state.expandedId) return;
  $("rules-error").classList.add("hidden");
  try {
    const data = await getCustomRules(state.expandedId);
    state.rulesetId = data.rulesetId;
    state.rules = data.rules;
    renderRules();
  } catch (e) {
    $("rules-error").textContent = e.message || "فشل جلب القواعد";
    $("rules-error").classList.remove("hidden");
  }
};

$("btn-close-rules").onclick = () => {
  state.expandedId = null;
  renderZones();
  renderRules();
};

$("rules-list").onclick = async (e) => {
  const btn = e.target.closest("[data-delete]");
  if (!btn || !state.expandedId || !state.rulesetId) return;
  const ruleId = btn.getAttribute("data-delete");
  btn.disabled = true;
  btn.textContent = "حذف...";
  $("rules-error").classList.add("hidden");
  try {
    await deleteCustomRule(state.expandedId, state.rulesetId, ruleId);
    const data = await getCustomRules(state.expandedId);
    state.rulesetId = data.rulesetId;
    state.rules = data.rules;
    renderRules();
  } catch (err) {
    $("rules-error").textContent = err.message || "فشل الحذف";
    $("rules-error").classList.remove("hidden");
    btn.disabled = false;
    btn.textContent = "حذف";
  }
};

setMode("token");
updateMeta();
