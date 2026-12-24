// الوظائف المشتركة بين جميع الصفحات: التنقل، واجهة المستخدم والتخزين المحلي.
const $ = id => document.getElementById(id);
const MAX_FILE = 10 * 1024 * 1024;
const PAGE = document.body.dataset.page;
const PAGES = {overview:"index.html",encryption:"encryption.html",hashing:"hashing.html",
  vault:"vault.html",files:"files.html",account:"account.html",guide:"guide.html"};
const PROFILE_SESSION = "pvault-active-profile";
let username = null;
let sessionReady = false;

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").classList.remove("show"), 3200);
}
function status(id, message, error = false) {
  $(id).textContent = message;
  $(id).classList.toggle("error", error);
}
$("menu").onclick = () => $("sidebar").classList.toggle("open");
// كل رابط يفتح مستند HTML مستقلاً، ولا يخزن مفتاح التشفير.
function go(name) { location.href = "./" + PAGES[name]; }

// المحافظة على الروابط القديمة ذات علامة # عند فتح الصفحة الرئيسية.
if (PAGE === "overview" && location.hash) {
  const oldPage = location.hash.slice(1);
  if (Object.hasOwn(PAGES, oldPage) && oldPage !== "overview") {
    location.replace("./" + PAGES[oldPage]);
  }
}

// منع النقر المتكرر أثناء العمليات البطيئة، وعرض الأخطاء بوضوح.
function onClick(id, action) {
  $(id).addEventListener("click", async () => {
    const button = $(id);
    if (button.disabled) return;
    button.disabled = true;
    try { await action(); }
    catch (error) { toast(error.message || "Operation failed."); }
    finally { button.disabled = false; }
  });
}
function requirePass(password) {
  if (password.length < 12 || password.length > 256) {
    throw new Error("Use a passphrase of 12–256 characters.");
  }
}
function download(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], {type: "application/octet-stream"}));
  const link = document.createElement("a");
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
async function copyText(text) {
  if (!text) return toast("Nothing to copy yet.");
  await navigator.clipboard.writeText(text);
  toast("Copied to clipboard.");
}
document.querySelectorAll("[data-copy]").forEach(button => {
  button.onclick = () => copyText($(button.dataset.copy).value ?? $(button.dataset.copy).textContent)
    .catch(() => toast("Clipboard unavailable."));
});

// ---------- بيانات الخزنة المشتركة ----------
const storageKey = name => "pvault-v1:" + name;
function readLocalVault(name) {
  const raw = localStorage.getItem(storageKey(name));
  return raw ? fromBase64(raw) : null;
}
function writeLocalVault(name, bytes) {
  localStorage.setItem(storageKey(name), toBase64(bytes));
}
async function readEntries(file, key) {
  const plain = await decryptBytes(file, key, "VAULT");
  try {
    const data = JSON.parse(decoder.decode(plain));
    if (!Array.isArray(data) || !data.every(item => item &&
      ["id", "site", "user", "password", "notes"].every(field => typeof item[field] === "string"))) {
      throw new Error("Invalid vault file.");
    }
    return data;
  } finally { plain.fill(0); }
}

// لا نخزن إلا اسم الملف الشخصي في Session Storage.
// الاسم ليس رمز مصادقة ولا مفتاحاً؛ يلزم إدخال عبارة المرور لفتح الخزنة في كل مرة.
function rememberProfile(name) {
  sessionStorage.setItem(PROFILE_SESSION, name);
  username = name;
}
function forgetProfile() {
  sessionStorage.removeItem(PROFILE_SESSION);
  username = null;
}
function refreshProfile() {
  const candidate = sessionStorage.getItem(PROFILE_SESSION);
  username = candidate && /^[a-z0-9_.-]{3,32}$/.test(candidate) &&
    localStorage.getItem(storageKey(candidate)) ? candidate : null;
  if (!username) sessionStorage.removeItem(PROFILE_SESSION);
  $("header-user").textContent = username || "Guest";
  $("side-user").textContent = username || "Guest";
  $("avatar").textContent = username ? username[0].toUpperCase() : "G";
  $("side-status").textContent = username ? "Local profile" : "Not signed in";
}
function start() {
  if (!window.crypto?.subtle) return toast("Use a secure browser context (HTTPS or localhost).");
  try {
    localStorage.setItem("pvault-check", "1");
    localStorage.removeItem("pvault-check");
    refreshProfile();
    sessionReady = true;
  } catch (error) { toast("Local storage unavailable: " + error.message); }
}
start();
// تحديث اسم الملف الشخصي عند الرجوع إلى صفحة سبق فتحها.
addEventListener("pageshow", event => {
  if (event.persisted && sessionReady) refreshProfile();
});
