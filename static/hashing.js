// ---------- مختبر SHA-256 ----------
onClick("hash-go", async () => {
  const a = $("hash-in").value, b = $("hash-compare").value;
  if (!a) throw new Error("Enter text A.");
  const salt = $("hash-salt").checked ? randomBytes(16) : new Uint8Array();
  const first = await sha256(joinBytes(salt, encoder.encode(a)));
  const second = b ? await sha256(joinBytes(salt, encoder.encode(b))) : "";
  $("hash-a").textContent = first;
  $("hash-b").textContent = second || "No second input";
  $("hash-match").textContent = second ? (first === second ? "✓ Hashes match." : "Hashes are different.") : "";
  $("hash-detail").textContent = salt.length ? "Salt: " + toHex(salt) : "Salt: disabled";
});

