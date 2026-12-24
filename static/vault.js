// إدارة الخزنة: مفتاح التشفير وعناصر الخزنة المقروءة في الذاكرة فقط.
let vaultKey = null, vaultSalt = null, vaultFile = null;
let entries = [], editingId = null, vaultBusy = false;

// ---------- الخزنة ----------
function updateVaultUI() {
  $("vault-guest").hidden = Boolean(username);
  $("vault-unlock").hidden = !username || Boolean(vaultKey);
  $("vault-open").hidden = !username || !vaultKey;
  const exists = Boolean(vaultFile);
  $("unlock-title").textContent = exists ? "Unlock your vault" : "Create your encrypted vault";
  $("unlock-description").textContent = exists ? "Enter your master passphrase to unlock this page." :
    "Choose a master passphrase of at least 12 characters. There is no password recovery.";
  $("master-confirm-wrap").hidden = exists;
  $("master-confirm").required = !exists;
  $("unlock-submit").textContent = exists ? "Unlock vault" : "Create encrypted vault";
}
function closeEditor() {
  $("entry-form").reset();
  $("entry-pass").type = "password";
  $("toggle-entry").textContent = "Show";
  $("entry-editor").hidden = true;
  editingId = null;
}
function clearVault() {
  // هذه محاولة لتقليل بقاء البيانات المقروءة وليست ضماناً لمسح RAM بالكامل.
  vaultKey = null;
  vaultSalt = null;
  entries = [];
  $("entry-list").replaceChildren();
  $("search").value = "";
  $("unlock-form").reset();
  closeEditor();
}
async function saveEntries(nextEntries, key = vaultKey, salt = vaultSalt) {
  // نحول جميع العناصر إلى JSON ثم نشفرها في ملف ثنائي واحد.
  const plain = encoder.encode(JSON.stringify(nextEntries));
  let encrypted;
  try { encrypted = await encryptBytes(plain, key, salt, "VAULT"); }
  finally { plain.fill(0); }
  if (encrypted.length > 1024 * 1024) throw new Error("Vault exceeds the 1 MB demo limit.");
  writeLocalVault(username, encrypted);
  vaultFile = encrypted;
  entries = nextEntries;
}
$("unlock-form").onsubmit = async event => {
  event.preventDefault();
  if (!sessionReady || vaultBusy || !username) return;
  vaultBusy = true;
  $("unlock-submit").disabled = true;
  status("unlock-status", "Deriving encryption key…");
  try {
    const password = $("master-pass").value;
    requirePass(password);
    const creating = !vaultFile;
    if (creating && password !== $("master-confirm").value) throw new Error("Master passphrases do not match.");
    const salt = creating ? randomBytes(16) : parsePackage(vaultFile).salt;
    const key = await deriveKey(password, salt);
    if (creating) {
      await saveEntries([], key, salt);
    } else {
      entries = await readEntries(vaultFile, key);
    }
    vaultKey = key;
    vaultSalt = salt;
    $("unlock-form").reset();
    status("unlock-status", "");
    updateVaultUI();
    renderEntries();
    toast("Vault unlocked.");
  } catch (error) {
    clearVault();
    status("unlock-status", error.name === "OperationError" ? "Wrong master passphrase or damaged vault." : error.message, true);
  } finally {
    vaultBusy = false;
    $("unlock-submit").disabled = false;
  }
};
onClick("lock-vault", async () => {
  if (vaultBusy) throw new Error("Wait for the vault operation to finish.");
  clearVault(); updateVaultUI(); toast("Vault locked.");
});
onClick("export-vault", async () => {
  if (!vaultFile) throw new Error("No vault file.");
  download(vaultFile, username + ".pvault");
  toast("Encrypted vault downloaded.");
});

function openEditor(entry = null) {
  editingId = entry ? entry.id : null;
  $("entry-title").textContent = entry ? "Edit credential" : "Add credential";
  $("site").value = entry?.site || "";
  $("entry-user").value = entry?.user || "";
  $("entry-pass").value = entry?.password || "";
  $("notes").value = entry?.notes || "";
  $("entry-pass").type = "password";
  $("toggle-entry").textContent = "Show";
  $("entry-editor").hidden = false;
  $("site").focus();
}
$("add-entry").onclick = () => openEditor();
$("cancel-entry").onclick = closeEditor;
$("generate").onclick = () => {
  $("entry-pass").value = generatePassword();
  $("entry-pass").type = "text";
  $("toggle-entry").textContent = "Hide";
};
$("toggle-entry").onclick = () => {
  const input = $("entry-pass");
  input.type = input.type === "password" ? "text" : "password";
  $("toggle-entry").textContent = input.type === "password" ? "Show" : "Hide";
};
$("entry-form").onsubmit = async event => {
  event.preventDefault();
  if (vaultBusy || !vaultKey) return;
  vaultBusy = true;
  const submit = event.submitter;
  if (submit) submit.disabled = true;
  try {
    const item = {id: editingId || crypto.randomUUID(), site: $("site").value.trim(),
      user: $("entry-user").value.trim(), password: $("entry-pass").value, notes: $("notes").value.trim()};
    if (!item.site || !item.password) throw new Error("Enter a website and password.");
    const next = editingId ? entries.map(entry => entry.id === editingId ? item : entry) : [...entries, item];
    await saveEntries(next);
    closeEditor(); renderEntries(); toast("Saved to encrypted file.");
  } catch (error) { toast(error.message); }
  finally { vaultBusy = false; if (submit) submit.disabled = false; }
};
async function removeEntry(id) {
  if (vaultBusy || !confirm("Delete this credential?")) return;
  vaultBusy = true;
  try {
    await saveEntries(entries.filter(entry => entry.id !== id));
    closeEditor(); renderEntries(); toast("Credential deleted.");
  } catch (error) { toast(error.message); }
  finally { vaultBusy = false; }
}

// إنشاء عناصر DOM باستخدام textContent بدلاً من innerHTML لمنع تنفيذ نصوص المستخدم.
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}
function entryButton(label, action) {
  const button = makeElement("button", "btn secondary", label);
  button.onclick = action;
  return button;
}
function renderEntries() {
  const list = $("entry-list");
  list.replaceChildren();
  $("vault-count").textContent = entries.length;
  const query = $("search").value.toLowerCase();
  const filtered = entries.filter(entry => (entry.site + " " + entry.user).toLowerCase().includes(query));
  if (!filtered.length) {
    list.append(makeElement("div", "empty", entries.length ? "No matching credentials." : "No credentials yet. Add a sample password."));
    return;
  }
  for (const entry of filtered) {
    const row = makeElement("div", "entry-row", "");
    const description = makeElement("div", "", "");
    description.append(makeElement("div", "entry-name", entry.site), makeElement("div", "entry-user", entry.user || "No username"));
    const secret = makeElement("div", "entry-secret", "••••••••");
    const buttons = makeElement("div", "entry-buttons", "");
    let revealed = false;
    const reveal = entryButton("Show", () => {
      revealed = !revealed;
      secret.textContent = revealed ? entry.password : "••••••••";
      reveal.textContent = revealed ? "Hide" : "Show";
    });
    buttons.append(reveal, entryButton("Copy", () => copyText(entry.password).catch(() => toast("Clipboard unavailable."))),
      entryButton("Edit", () => openEditor(entry)), entryButton("Delete", () => removeEntry(entry.id)));
    row.append(description, secret, buttons);
    list.append(row);
  }
}
$("search").oninput = renderEntries;


// عند فتح صفحة الخزنة نحمل الملف المشفر فقط دون فك تشفيره.
function startVault() {
  try {
    vaultFile = username ? readLocalVault(username) : null;
  } catch (error) { toast("Cannot read local vault: " + error.message); }
  updateVaultUI();
}
startVault();
// تصفير المراجع قبل الانتقال إلى صفحة HTML أخرى، حتى عند حفظ الصفحة مؤقتاً في المتصفح.
addEventListener("pagehide", () => {
  clearVault();
  updateVaultUI();
});
addEventListener("pageshow", event => {
  if (event.persisted) { clearVault(); startVault(); }
});
