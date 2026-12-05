import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CONFIG = {
  // Completa estos valores en este archivo después de crear tu proyecto Supabase.
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: ""
};

const $ = (id) => document.getElementById(id);
const authView = $("auth-view");
const dashboardView = $("dashboard-view");
const dialog = $("employee-dialog");
let supabase = null;
let employees = [];
let currentAdmin = null;

function message(id, text, error = false) {
  const el = $(id); el.textContent = text; el.style.color = error ? "#fca5a5" : "#86efac";
}
function showAuth() { authView.classList.remove("hidden"); dashboardView.classList.add("hidden"); }
function showDashboard() { authView.classList.add("hidden"); dashboardView.classList.remove("hidden"); }
function configured() {
  return CONFIG.SUPABASE_URL.startsWith("https://") && CONFIG.SUPABASE_ANON_KEY.length > 20;
}
async function start() {
  if (!configured()) {
    $("setup-warning").classList.remove("hidden");
    $("setup-warning").textContent = "Configuración pendiente: conecta Supabase para activar autenticación y datos reales. No se muestran datos de ejemplo.";
    showAuth(); return;
  }
  supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const { data: { session } } = await supabase.auth.getSession();
  if (session) await enterApp(session.user); else showAuth();
  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) { currentAdmin = null; showAuth(); }
    else setTimeout(() => enterApp(session.user), 0);
  });
}
async function enterApp(user) {
  const { data: profile, error } = await supabase.from("admin_profiles").select("id,display_name,role,active").eq("id", user.id).maybeSingle();
  if (error || !profile || !profile.active || profile.role !== "admin") {
    await supabase.auth.signOut();
    message("auth-message", "Esta cuenta no tiene permisos de administrador activos.", true);
    return;
  }
  currentAdmin = user;
  $("admin-email").textContent = user.email || profile.display_name || "Administrador";
  showDashboard();
  await loadEmployees();
}
async function loadEmployees() {
  const tbody = $("employee-rows");
  tbody.innerHTML = '<tr><td colspan="5" class="empty">Cargando registros…</td></tr>';
  const { data, error } = await supabase.from("employees").select("id,full_name,email,username,status,created_at").order("created_at", { ascending: false });
  if (error) { tbody.innerHTML = '<tr><td colspan="5" class="empty">No se pudieron cargar los empleados.</td></tr>'; message("app-message", error.message, true); return; }
  employees = data || [];
  $("total-count").textContent = employees.length;
  $("active-count").textContent = employees.filter(x => x.status === "active").length;
  $("restricted-count").textContent = employees.filter(x => x.status === "restricted").length;
  renderEmployees();
}
function renderEmployees() {
  const q = $("search").value.trim().toLocaleLowerCase();
  const filtered = employees.filter(e => [e.full_name,e.email,e.username].some(v => (v || "").toLocaleLowerCase().includes(q)));
  const tbody = $("employee-rows"); tbody.replaceChildren();
  if (!filtered.length) {
    const tr = document.createElement("tr"), td = document.createElement("td");
    td.colSpan = 5; td.className = "empty"; td.textContent = q ? "No hay coincidencias." : "Todavía no hay empleados registrados.";
    tr.append(td); tbody.append(tr); return;
  }
  for (const employee of filtered) {
    const tr = document.createElement("tr");
    for (const value of [employee.full_name,employee.email,employee.username]) { const td = document.createElement("td"); td.textContent = value; tr.append(td); }
    const status = document.createElement("td"), pill = document.createElement("span");
    pill.className = "status" + (employee.status === "restricted" ? " restricted" : "");
    pill.textContent = employee.status === "restricted" ? "Restringido" : "Activo"; status.append(pill); tr.append(status);
    const actions = document.createElement("td"), wrap = document.createElement("div"); wrap.className = "row-actions";
    const edit = document.createElement("button"); edit.className = "small-button"; edit.textContent = "Editar"; edit.addEventListener("click", () => openEmployee(employee));
    const toggle = document.createElement("button"); toggle.className = "small-button"; toggle.textContent = employee.status === "active" ? "Restringir" : "Reactivar"; toggle.addEventListener("click", () => toggleEmployee(employee));
    const remove = document.createElement("button"); remove.className = "small-button danger"; remove.textContent = "Eliminar"; remove.addEventListener("click", () => deleteEmployee(employee));
    wrap.append(edit,toggle,remove); actions.append(wrap); tr.append(actions); tbody.append(tr);
  }
}
function openEmployee(employee = null) {
  $("dialog-title").textContent = employee ? "Editar empleado" : "Añadir empleado";
  $("employee-id").value = employee?.id || "";
  $("employee-name").value = employee?.full_name || "";
  $("employee-email").value = employee?.email || "";
  $("employee-username").value = employee?.username || "";
  $("employee-status").value = employee?.status || "active";
  dialog.showModal();
}
async function audit(action, targetId, details = {}) {
  const { error } = await supabase.from("audit_events").insert({ actor_id: currentAdmin.id, action, target_id: targetId, details });
  if (error) console.error("No se pudo registrar auditoría:", error.message);
}
async function toggleEmployee(employee) {
  const status = employee.status === "active" ? "restricted" : "active";
  const { error } = await supabase.from("employees").update({ status }).eq("id", employee.id);
  if (error) { message("app-message", error.message, true); return; }
  await audit(status === "active" ? "employee_reactivated" : "employee_restricted", employee.id);
  message("app-message", "Estado actualizado."); await loadEmployees();
}
async function deleteEmployee(employee) {
  if (!confirm(`¿Eliminar el registro de ${employee.full_name}? Esta acción no se puede deshacer.`)) return;
  const { error } = await supabase.from("employees").delete().eq("id", employee.id);
  if (error) { message("app-message", error.message, true); return; }
  await audit("employee_deleted", employee.id); message("app-message", "Empleado eliminado."); await loadEmployees();
}
$("password-form").addEventListener("submit", async (event) => {
  event.preventDefault(); if (!supabase) return message("auth-message", "Primero configura Supabase.", true);
  const { error } = await supabase.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
  message("auth-message", error ? error.message : "Verificando acceso…", !!error);
});
$("otp-form").addEventListener("submit", async (event) => {
  event.preventDefault(); if (!supabase) return message("auth-message", "Primero configura Supabase.", true);
  const { error } = await supabase.auth.signInWithOtp({ email: $("otp-email").value.trim(), options: { shouldCreateUser: false } });
  message("auth-message", error ? error.message : "Si la cuenta existe, recibirás instrucciones de acceso por correo.", !!error);
});
$("reset-password").addEventListener("click", async () => {
  if (!supabase) return message("auth-message", "Primero configura Supabase.", true);
  const email = $("email").value.trim(); if (!email) return message("auth-message", "Escribe tu correo primero.", true);
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  message("auth-message", error ? error.message : "Si el correo está registrado, recibirás instrucciones para restablecer la contraseña.", !!error);
});
document.querySelectorAll("[data-auth]").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll("[data-auth]").forEach(x => x.classList.toggle("active", x === button));
  $("password-form").classList.toggle("hidden", button.dataset.auth !== "password");
  $("otp-form").classList.toggle("hidden", button.dataset.auth !== "otp");
  message("auth-message", "");
}));
$("add-employee").addEventListener("click", () => openEmployee());
$("close-dialog").addEventListener("click", () => dialog.close());
$("cancel-dialog").addEventListener("click", () => dialog.close());
$("search").addEventListener("input", renderEmployees);
$("employee-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = $("employee-id").value;
  const record = { full_name: $("employee-name").value.trim(), email: $("employee-email").value.trim().toLowerCase(), username: $("employee-username").value.trim(), status: $("employee-status").value };
  const result = id ? await supabase.from("employees").update(record).eq("id", id) : await supabase.from("employees").insert(record);
  if (result.error) { message("app-message", result.error.message, true); return; }
  await audit(id ? "employee_updated" : "employee_created", id || null, { username: record.username });
  dialog.close(); message("app-message", "Empleado guardado."); await loadEmployees();
});
$("signout").addEventListener("click", async () => { await supabase.auth.signOut(); });
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
start().catch(error => { showAuth(); message("auth-message", error.message, true); });