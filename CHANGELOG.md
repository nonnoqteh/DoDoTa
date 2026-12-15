# Changelog

## 1.4.5

- Stability hardening: chunked Base64 encoding for large encrypted backups, `flushSave` on app close/hide, full Rial/Toman conversion across accounts/transfers/recurring/products/invoices, strict Gregorian date validation, and DST-safe due-date reminders


## 1.4.4

- Custom DoDoTa accounting app logo and refreshed icons across Windows, Android, Linux, and iOS
- Inventory catalog (`products`) with SKU, low-stock alerts, and automatic stock deduction on paid invoices
- Invoice tax rate (`taxRate`) and product catalog quick-pick
- AES-GCM password-encrypted backup export & import
- External receipt image storage (`receipts/`) and bilingual Rust backend (`fa`/`en`)
- Fixed in-app update link opening via native browser opener


## 1.4.3

- Finance tools tab: installments, monthly category budgets, checks, receivables/payables, and asset tracking
- App lock with hashed numeric PIN, Windows Hello (Windows), and biometric authentication (Android/iOS)
- System due-date reminders for upcoming installments, checks, and debts
- In-app GitHub release update check
- Fixed startup PIN lock, biometric preference persistence, full backup restore/merge, monthly budget scoping, and asset `initialPrice` conversion


## 1.3.0

- Welcome screen on first run: pick your language, calendar and currency
- The calendar is now independent of the language (Persian or Gregorian with either language)
- Currency picker: toman, rial, a list of world currencies, or your own label
- Amounts with cents for currencies that use them (e.g. 12.50 USD)
- Imported backup and CSV files are validated before use
- Release builds: actions pinned to exact commits, least-privilege permissions

## 1.2.0

- English interface, alongside Persian (left-to-right layout in English)
- Gregorian calendar option
- Built-in categories are shown in the chosen language

## 1.1.0

- Android and Linux versions
- Phone layout: bottom tab bar, floating add button, bottom sheets, back-button support
- Import and export work with Android's file picker

## 1.0.0

- First release for Windows: daily income and expenses, categories, charts, yearly report, CSV and JSON export/import, daily automatic backups
