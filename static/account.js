// الحساب المحلي: تسجيل الدخول، إنشاء ملف شخصي واستيراد نسخة مشفرة.
let registerMode = false, vaultBusy = false;
function setAuthMode(register) {
  registerMode = register;
  $("login-tab").classList.toggle("selected", !register);
  $("register-tab").classList.toggle("selected", register);
  $("auth-title").textContent = register ? "Create local profile" : "Welcome back";
  $("auth-submit").textContent = register ? "Create profile" : "Sign in";
  $("confirm-wrap").hidden = !register;
  $("account-confirm").required = register;
  $("account-pass").autocomplete = register ? "new-password" : "current-password";
  status("auth-status", "");
}
$("login-tab").onclick = () => setAuthMode(false);
$("register-tab").onclick = () => setAuthMode(true);
function updateAccountUI() {
  $("auth-panel").hidden = Boolean(username);
  $("signed-panel").hidden = !username;
  $("signed-name").textContent = username ? "Local profile: " + username : "";
}
$("auth-form").onsubmit = async event => {
  event.preventDefault();
  if (!sessionReady || vaultBusy) return;
  const button = $("auth-submit");
  button.disabled = true;
  vaultBusy = true;
  status("auth-status", "Deriving encryption key…");
  try {
    const name = $("username").value.trim().toLowerCase();
    const password = $("account-pass").value;
    if (!/^[a-z0-9_.-]{3,32}$/.test(name)) throw new Error("Use 3–32 letters, numbers, dots, underscores or hyphens.");
    requirePass(password);
    let file = readLocalVault(name);
    if (registerMode && file) throw new Error("This local profile already exists.");
    if (!registerMode && !file) throw new Error("Profile not found. Create one first or import a backup.");
    if (registerMode && password !== $("account-confirm").value) throw new Error("Passphrases do not match.");
    const salt = file ? parsePackage(file).salt : randomBytes(16);
    const key = await deriveKey(password, salt);
    if (file) await readEntries(file, key);
    else {
      file = await encryptBytes(encoder.encode("[]"), key, salt, "VAULT");
      writeLocalVault(name, file);
    }
    rememberProfile(name);
    $("auth-form").reset();
    status("auth-status", "");
    // ننتقل إلى المستند الآخر من دون تخزين المفتاح أو كلمة المرور.
    go("vault");
  } catch (error) {
    status("auth-status", error.name === "OperationError" ? "Wrong master passphrase or damaged vault." : error.message, true);
  } finally { button.disabled = false; vaultBusy = false; }
};
onClick("logout", async () => {
  if (vaultBusy) throw new Error("Wait for the vault operation to finish.");
  forgetProfile();
  go("overview");
});

// استيراد نسخة مشفرة بعد التحقق من عبارة المرور. لا نستبدل حساباً موجوداً تلقائياً.
$("import-form").onsubmit = async event => {
  event.preventDefault();
  if (!sessionReady || vaultBusy) return;
  vaultBusy = true;
  const button = $("import-submit");
  button.disabled = true;
  try {
    const name = $("import-name").value.trim().toLowerCase();
    const file = $("import-file").files[0];
    const password = $("import-pass").value;
    if (!/^[a-z0-9_.-]{3,32}$/.test(name)) throw new Error("Choose a valid profile name.");
    if (readLocalVault(name)) throw new Error("Choose a new profile name; existing vaults are not overwritten.");
    if (!file || file.size > 1024 * 1024) throw new Error("Choose an encrypted vault file up to 1 MB.");
    requirePass(password);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const salt = parsePackage(bytes).salt;
    const key = await deriveKey(password, salt);
    await readEntries(bytes, key);
    writeLocalVault(name, bytes);
    rememberProfile(name);
    $("import-form").reset();
    status("import-status", "");
    go("vault");
  } catch (error) {
    status("import-status", error.name === "OperationError" ? "Wrong passphrase or invalid vault backup." : error.message, true);
  } finally { button.disabled = false; vaultBusy = false; }
};


updateAccountUI();
addEventListener("pageshow", event => {
  if (event.persisted) updateAccountUI();
});
