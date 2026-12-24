// دوال التشفير المشتركة بين المختبر والخزنة والملفات.
// Web Crypto API مكتبة المتصفح القياسية؛ لا نكتب خوارزمية AES بأنفسنا.
const ITERATIONS = 600000;
const MAGIC = new TextEncoder().encode("PVLT01");
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", {fatal: true});
const HEADER_SIZE = 34; // 6 بايت للتعريف + 16 للملح + 12 للـ Nonce

function randomBytes(length) {
  return crypto.getRandomValues(new Uint8Array(length));
}
function joinBytes(...parts) {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}
function toBase64(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(text);
}
function fromBase64(text) {
  return Uint8Array.from(atob(text.trim()), ch => ch.charCodeAt(0));
}
function toHex(bytes) {
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

// PBKDF2 يحول عبارة المرور إلى مفتاح AES بطول 256 بت غير قابل للتصدير.
// نملأ مصفوفة البايتات بالصفر بعد استيرادها؛ هذا لا يمحو نسخ النص الأخرى من الذاكرة.
async function deriveKey(passphrase, salt) {
  const passwordBytes = encoder.encode(passphrase);
  let material;
  try {
    material = await crypto.subtle.importKey("raw", passwordBytes, "PBKDF2", false, ["deriveKey"]);
  } finally {
    passwordBytes.fill(0);
  }
  return crypto.subtle.deriveKey(
    {name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256"},
    material, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]
  );
}

// نستخدم نوعاً مختلفاً من البيانات المصادق عليها لكل أداة، لمنع خلط الحزم.
function authenticatedHeader(header, context) {
  return joinBytes(header, encoder.encode(context));
}

// شكل الملف: MAGIC | Salt | Nonce | Ciphertext + GCM Tag.
// كل عملية تشفير تولد Nonce جديداً حتى مع المفتاح نفسه.
async function encryptBytes(bytes, key, salt, context) {
  const iv = randomBytes(12);
  const header = joinBytes(MAGIC, salt, iv);
  const encrypted = await crypto.subtle.encrypt(
    {name: "AES-GCM", iv, additionalData: authenticatedHeader(header, context)},
    key, bytes
  );
  return joinBytes(header, new Uint8Array(encrypted));
}
function parsePackage(bytes) {
  if (bytes.length < HEADER_SIZE + 16 || !MAGIC.every((b, i) => bytes[i] === b)) {
    throw new Error("Invalid encrypted package.");
  }
  return {header: bytes.slice(0, HEADER_SIZE), salt: bytes.slice(6, 22),
          iv: bytes.slice(22, 34), ciphertext: bytes.subarray(34)};
}
async function decryptBytes(bytes, key, context) {
  const pack = parsePackage(bytes);
  return new Uint8Array(await crypto.subtle.decrypt(
    {name: "AES-GCM", iv: pack.iv, additionalData: authenticatedHeader(pack.header, context)},
    key, pack.ciphertext
  ));
}
async function encryptWithPassword(bytes, password, salt, context) {
  return encryptBytes(bytes, await deriveKey(password, salt), salt, context);
}
async function decryptWithPassword(bytes, password, context) {
  const pack = parsePackage(bytes);
  return decryptBytes(bytes, await deriveKey(password, pack.salt), context);
}
async function sha256(bytes) {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
}

// مولد كلمة المرور يستخدم أرقاماً عشوائية آمنة، ويتجنب الانحياز الناتج عن باقي القسمة.
function generatePassword(length = 20) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?";
  const limit = 256 - (256 % chars.length);
  let result = "";
  while (result.length < length) {
    for (const value of randomBytes(length)) {
      if (value < limit) result += chars[value % chars.length];
      if (result.length === length) break;
    }
  }
  return result;
}
