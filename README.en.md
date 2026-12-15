<div align="center">

<img src="assets/icon.png" width="96" alt="DoDoTa icon">

# DoDoTa

[فارسی](README.md) | **English**

**A simple offline personal & small-business accounting app for Windows, Android, and Linux**

Track your accounts, transactions, contacts, invoices, and installments in one place—100% offline.

English and Persian · Gregorian and Persian (Jalali) calendars

<img src="docs/screenshot-en.png" alt="DoDoTa on desktop" height="360">&nbsp;&nbsp;<img src="docs/screenshot-mobile-en.png" alt="DoDoTa on Android" height="360">

</div>

---

## Download

| Device | File | Size |
|---|---|---|
| Windows | [Installer](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Windows-Setup.exe) | ~1.5 MB |
| Windows (no install) | [Portable](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Windows-Portable.exe) | ~1.5 MB |
| Android | [APK](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Android.apk) | ~10 MB |
| Linux (any distro) | [AppImage](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Linux-x86_64.AppImage) | ~80 MB |
| Linux (Ubuntu / Debian) | [.deb](https://github.com/nonnoqteh/DoDoTa/releases/latest/download/DoDoTa-Linux-amd64.deb) | ~2 MB |

All versions: [Releases page](https://github.com/nonnoqteh/DoDoTa/releases)

## Features

### Accounting & Daily Finance
- Fast income & expense logging with **receipt image attachments**
- **Accounts & Wallets**: track cash, bank cards, and balances automatically with **account-to-account transfers**
- **Contacts & Ledger**: manage customers/suppliers and view each contact's transaction ledger
- **Simple Invoices**: create multi-item invoices with discounts, **Print / PDF**, and one-click payment recording
- **Recurring Transactions**: schedule weekly, monthly, or yearly income/expenses
- **Installments, Checks, Debts/Receivables, Monthly Budgets, and Assets** with one-click transaction posting and due-date reminders

### Reports, Calendar & Security
- **English** and **Persian** interface (RTL/LTR)
- **Gregorian** or **Persian (Jalali)** calendar, independent of language
- Any currency (USD, EUR, GBP, Toman, Rial with automatic conversion, or custom label)
- Daily and monthly **charts**, yearly breakdown, and **custom date-range reports** with **Print / PDF**
- **App Lock** via hashed numeric PIN, **Windows Hello** (Windows), and **Biometrics** (Android/iOS)
- **Export & Import** Excel (CSV) and full JSON backups + **automatic daily backup** (keeps last 14 days)
- Fully **offline**: nothing is sent over the internet

## Keyboard shortcuts (desktop)

| Key | Action |
|---|---|
| `Ctrl` + `N` | New transaction |
| `Enter` | Save |
| `Esc` | Close modal |
| `Ctrl` + `F` | Search (in Transactions) |

## For developers

Built with [Tauri 2](https://tauri.app) (Rust) and plain HTML/CSS/JS with zero frontend framework or bundler.

```bash
npm install
npm test        # run unit tests
npm run dev     # run in development mode
npm run build   # build desktop binary
```

See [docs/BUILD.md](docs/BUILD.md) for packaging, Android signing, and CI builds.

## Security, changes & credits

- Security policy: [SECURITY.md](SECURITY.md) · Changelog: [CHANGELOG.md](CHANGELOG.md)
- Issues & feedback: [Issues](https://github.com/nonnoqteh/DoDoTa/issues)
- Font: [Vazirmatn](https://github.com/rastikerdar/vazirmatn) ([OFL](ui/fonts/OFL.txt)) · Jalali calendar math adapted from [jalaali-js](https://github.com/jalaali/jalaali-js) (MIT)
- License: [MIT](LICENSE)
