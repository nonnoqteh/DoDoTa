<div align="center">

<img src="assets/icon.png" width="110" alt="DoDoTa Logo">

# DoDoTa 📒✨

[فارسی](README.md) | **English**

**A simple, fast, 100% offline personal & small-business accounting app for Windows, Android, and Linux**

![Version](https://img.shields.io/badge/version-1.4.5-10b981?style=flat-square)
![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Android%20%7C%20Linux-0d9488?style=flat-square)
![Offline](https://img.shields.io/badge/100%25-Offline-0f766e?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

Track your accounts, transactions, contacts, inventory, invoices, and installments in one place 💼📊

🇬🇧 English & 🇮🇷 Persian · 📅 Gregorian & Persian (Jalali) calendars · 🔒 App Lock & Encrypted Backups

</div>

---

## 📥 Download

| Device | File | Approx. Size |
|---|---|---|
| 🪟 Windows (Installer) | [Setup (`Setup.exe`)](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Windows-Setup.exe) | ~1.5 MB |
| 🪟 Windows (No install) | [Portable (`Portable.exe`)](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Windows-Portable.exe) | ~1.5 MB |
| 🤖 Android | [Android (`APK`)](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Android.apk) | ~10 MB |
| 🐧 Linux (Any distro) | [`AppImage`](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Linux-x86_64.AppImage) | ~80 MB |
| 🐧 Linux (Ubuntu / Debian) | [`.deb`](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Linux-amd64.deb) | ~2 MB |

📦 All versions & release notes: [Releases page](https://github.com/nonnoqteh/DoDoTa/releases)

---

## ✨ Features

### 💼 Accounting & Daily Finance
- ⚡ Fast income & expense logging with **receipt image attachments** (stored externally in `receipts/`)
- 🏦 **Accounts & Wallets**: track cash, bank cards, and balances automatically with **account-to-account transfers**
- 👤 **Contacts & Ledger**: manage customers/suppliers and view each contact's transaction ledger
- 📦 **Inventory & Catalog**: manage products/services, SKUs, low-stock alerts, and **automatic stock deduction** on paid invoices
- 🧾 **Simple Invoices**: create multi-item invoices with discounts & **tax (%)**, **Print / PDF**, and one-click payment recording
- 🔁 **Recurring Transactions**: schedule weekly, monthly, or yearly income/expenses
- 📅 **Installments, Checks, Debts/Receivables, Monthly Budgets, and Assets** with one-click transaction posting and due-date reminders

### 📊 Reports, Calendar & Security
- 🌐 **English** (LTR) and **Persian** (RTL) interface
- 🗓️ **Gregorian** or **Persian (Jalali)** calendar, independent of language
- 💰 Any currency (USD, EUR, GBP, Toman, Rial with automatic conversion, or custom label)
- 📈 Daily and monthly **charts**, yearly breakdown, and **custom date-range reports** with **Print / PDF**
- 🔐 **App Lock** via hashed numeric PIN, **Windows Hello** (Windows), and **Biometrics** (Android/iOS)
- 🛡️ **AES-GCM Encrypted Backups**, Excel (CSV) & JSON export/import + **automatic daily backup** (keeps last 14 days)
- ✈️ Fully **offline**: nothing is ever sent over the internet

---

## ⌨️ Keyboard Shortcuts (Desktop)

| Key | Action |
|---|---|
| `Ctrl` + `N` | ➕ New transaction |
| `Enter` | 💾 Save |
| `Esc` | ❌ Close modal |
| `Ctrl` + `F` | 🔍 Search (in Transactions) |

---

## 🛠️ For Developers

Built with [Tauri 2](https://tauri.app) (Rust) and plain HTML/CSS/JS with zero frontend framework or bundler.

```bash
npm install
npm test        # run unit tests
npm run dev     # run in development mode
npm run build   # build desktop binary
```

See [docs/BUILD.md](docs/BUILD.md) for packaging, Android signing, and CI builds.

---

## 🔐 Security, Changes & Credits

- 🛡️ Security policy: [SECURITY.md](SECURITY.md) · 📝 Changelog: [CHANGELOG.md](CHANGELOG.md)
- 🐛 Issues & feedback: [Issues](https://github.com/nonnoqteh/DoDoTa/issues)
- 🔤 Font: [Vazirmatn](https://github.com/rastikerdar/vazirmatn) ([OFL](ui/fonts/OFL.txt)) · 🗓️ Jalali calendar math adapted from [jalaali-js](https://github.com/jalaali/jalaali-js) (MIT)
- 📄 License: [MIT](LICENSE)
