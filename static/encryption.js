// ---------- مختبر التشفير ----------
onClick("encrypt", async () => {
  const text = $("enc-text").value, password = $("enc-pass").value;
  if (!text) throw new Error("Enter a sample message.");
  requirePass(password);
  if (encoder.encode(text).length > 100000) throw new Error("Message too large.");
  const salted = $("enc-salt").checked;
  // تعطيل الملح يعني استخدام 16 بايت صفرية للتجربة فقط. لا يحدث ذلك في الخزنة.
  const salt = salted ? randomBytes(16) : new Uint8Array(16);
  const bytes = await encryptWithPassword(encoder.encode(text), password, salt, "TEXT");
  $("enc-out").value = toBase64(bytes);
  $("enc-detail").textContent = "Salt: " + toHex(salt) + (salted ? " (random)" : " (fixed zero salt — demo)") +
    "\nNonce: " + toHex(parsePackage(bytes).iv) + "\nKey: 256 bits · PBKDF2: " + ITERATIONS.toLocaleString() + " rounds";
  $("enc-pass").value = "";
  toast("Message encrypted.");
});
$("send-decrypt").onclick = () => { $("dec-in").value = $("enc-out").value; $("dec-pass").focus(); };
onClick("decrypt", async () => {
  $("dec-out").value = "";
  try {
    const bytes = fromBase64($("dec-in").value);
    const plaintext = await decryptWithPassword(bytes, $("dec-pass").value, "TEXT");
    $("dec-out").value = decoder.decode(plaintext);
    plaintext.fill(0);
    toast("Message decrypted.");
  } catch {
    throw new Error("Decryption rejected: wrong passphrase or damaged package.");
  } finally { $("dec-pass").value = ""; }
});

