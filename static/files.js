// ---------- تشفير الملفات ----------
onClick("file-enc-go", async () => {
  const file = $("file-encrypt").files[0], password = $("file-enc-pass").value;
  status("file-enc-status", "");
  if (!file || file.size > MAX_FILE) throw new Error("Choose a file up to 10 MB.");
  requirePass(password);
  const plain = new Uint8Array(await file.arrayBuffer());
  try {
    const encrypted = await encryptWithPassword(plain, password, randomBytes(16), "FILE");
    download(encrypted, file.name + ".pvault");
    status("file-enc-status", "Encrypted file downloaded.");
  } finally { plain.fill(0); $("file-enc-pass").value = ""; }
});
onClick("file-dec-go", async () => {
  const file = $("file-decrypt").files[0];
  status("file-dec-status", "");
  if (!file || file.size > MAX_FILE + HEADER_SIZE + 16) throw new Error("Choose a valid encrypted file.");
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const plain = await decryptWithPassword(bytes, $("file-dec-pass").value, "FILE");
    download(plain, file.name.replace(/\.pvault$/i, "") || "restored.bin");
    plain.fill(0);
    status("file-dec-status", "Original file restored.");
  } catch {
    status("file-dec-status", "Decryption rejected: wrong passphrase or damaged file.", true);
  } finally { $("file-dec-pass").value = ""; }
});

