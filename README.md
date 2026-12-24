# CIPHERX

A simple educational password vault web application built using **HTML, CSS, and JavaScript**. The project demonstrates browser-based encryption, password hashing, and secure local data handling.

## Features

- **AES-256-GCM Encryption:** Encrypts sensitive data directly in the browser.
- **PBKDF2 Key Derivation:** Derives encryption keys from user passphrases.
- **SHA-256 Hashing:** Demonstrates cryptographic hashing.
- **Password Vault:** Stores encrypted password entries locally.
- **File Encryption:** Encrypts files and allows downloading encrypted binary files.
- **Local Profiles:** Supports creating and importing local vault profiles.
- **Responsive Design:** Dark cybersecurity-themed interface.

## Project Structure

```text
CIPHERX/
│
├── index.html
├── encryption.html
├── hashing.html
├── vault.html
├── files.html
├── account.html
├── guide.html
│
└── static/
    ├── style.css
    ├── crypto.js
    ├── app.js
    ├── encryption.js
    ├── hashing.js
    ├── vault.js
    ├── files.js
    └── account.js
```

## Getting Started

No Python, Node.js, or backend installation is required.

1. Download or clone the repository.
2. Open the project folder in Visual Studio Code.
3. Install the **Live Server** extension.
4. Right-click `index.html`.
5. Select **Open with Live Server**.

The application runs directly in your browser.

## Security Implementation

- Encryption is performed locally using the Web Crypto API.
- AES-256-GCM provides authenticated encryption.
- PBKDF2 is used for password-based key derivation.
- SHA-256 is used for hashing demonstrations.
- Encryption keys and passphrases are not stored between pages.
- Session Storage is used only to preserve the local profile name during navigation.
- Encrypted vault data can be exported as a binary file and imported later.

## Important Security Notice

**This is an educational project and has not undergone a professional security audit.**

- Do not store real passwords or sensitive personal information.
- There is no real server-side authentication system.
- Local browser storage is not a substitute for a professionally audited password manager.
- Use HTTPS when hosting the application.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Web Crypto API
- AES-256-GCM
- PBKDF2
- SHA-256
- Session Storage

## References

- [MDN – Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [OWASP – Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

---

**CIPHERX** — An educational project exploring browser-based cryptography and password security.
