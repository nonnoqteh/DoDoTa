// Shared pure helpers for DoDoTa (usable in browser via window.DoDoTaCore and in Node tests)
(function () {
  const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
  const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
  const HEX = /^#[0-9a-fA-F]{6}$/;
  const SAFE_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{1,420000}$/;
  const SAFE_RECEIPT_FILE = /^[A-Za-z0-9_-]{1,64}\.(jpg|jpeg|png|webp)$/;

  const isIsoCurrency = c => /^[A-Z]{3}$/.test(c);
  const cleanLabel = v => String(v ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, 10);
  const cleanIcon = v => (typeof v === 'string' && v.length <= 12 && !/[<>&"'`]/.test(v) && v.trim() ? v : '✨');
  const isValidReceipt = v => typeof v === 'string' && (SAFE_IMG.test(v) || SAFE_RECEIPT_FILE.test(v));
  function isValidIsoDate(s) {
    if (typeof s !== 'string' || !ISO_DATE.test(s)) return false;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d;
  }

  function csvCell(v) {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function calcAccountBalance(acc, transactions = [], transfers = []) {
    let bal = Number(acc?.balance) || 0;
    for (const tx of transactions) {
      if (tx.accountId === acc.id) bal += tx.type === 'income' ? Number(tx.amount) : -Number(tx.amount);
    }
    for (const tr of transfers) {
      if (tr.toId === acc.id) bal += Number(tr.amount) || 0;
      if (tr.fromId === acc.id) bal -= Number(tr.amount) || 0;
    }
    return bal;
  }

  function calcInvoiceTotal(items = [], discount = 0, taxRate = 0) {
    const sub = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
    const afterDisc = Math.max(0, sub - Math.max(0, Number(discount) || 0));
    const rate = Math.max(0, Math.min(100, Number(taxRate) || 0));
    const tax = afterDisc * (rate / 100);
    return Math.round((afterDisc + tax) * 100) / 100;
  }

  function calcTotalBalance(transactions = [], openingBalance = 0) {
    const base = Number.isFinite(Number(openingBalance)) && Number(openingBalance) >= 0 ? Number(openingBalance) : 0;
    return transactions.reduce((sum, tx) => sum + (tx.type === 'income' ? Number(tx.amount) || 0 : -(Number(tx.amount) || 0)), base);
  }

  function normalizeDigits(str) {
    return String(str ?? '')
      .replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))
      .replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  }

  function parseBankSms(raw, appCurrency = 'toman') {
    const text = normalizeDigits(raw).trim();
    if (!text) return null;

    const isIncome = /(واریز|افزایش موجودی|دریافت وجه|سود سپرده|برگشت وجه|بستانکار|deposit|credited)/i.test(text);
    const isExpense = /(برداشت|کسر از حساب|پرداخت|خرید|انتقال وجه|کارت به کارت|کارمزد|بدهکار|withdraw|debited|purchase)/i.test(text);
    if (!isIncome && !isExpense) return null;
    const type = isIncome && !isExpense ? 'income' : isExpense && !isIncome ? 'expense' : (text.indexOf('واریز') >= 0 && (text.indexOf('برداشت') < 0 || text.indexOf('واریز') < text.indexOf('برداشت')) ? 'income' : 'expense');

    // Match amount next to currency/keywords or signed +/- lines (e.g. "مبلغ: 1,250,000 ریال" or "+250,000" or "برداشت 500,000 تومان")
    let amount = 0;
    let smsUnit = null;
    const amtPatterns = [
      /(?:مبلغ|واریز|برداشت|پرداخت|خرید|انتقال|amount)\s*[:\-]?\s*[+\-−]?\s*([\d,٬.]+)\s*(ریال|تومان|IRR|IRT)?/i,
      /[+\-−]\s*([\d,٬.]{3,})\s*(ریال|تومان)?/i,
      /([\d,٬.]{3,})\s*(ریال|تومان)/i,
    ];
    for (const re of amtPatterns) {
      const m = text.match(re);
      if (m) {
        const val = Number(m[1].replace(/[,٬]/g, ''));
        if (Number.isFinite(val) && val > 0) {
          amount = val;
          smsUnit = m[2] ? (/تومان|IRT/i.test(m[2]) ? 'toman' : 'rial') : null;
          break;
        }
      }
    }
    if (!amount) return null;

    if (!smsUnit) {
      if (/ریال|IRR/i.test(text)) smsUnit = 'rial';
      else if (/تومان|IRT/i.test(text)) smsUnit = 'toman';
    }
    if (smsUnit === 'rial' && appCurrency === 'toman') amount = Math.round((amount / 10) * 100) / 100;
    else if (smsUnit === 'toman' && appCurrency === 'rial') amount = Math.round(amount * 10 * 100) / 100;

    const banks = ['ملت', 'ملی', 'صادرات', 'تجارت', 'سپه', 'پاسارگاد', 'سامان', 'پارسیان', 'کشاورزی', 'رفاه', 'بلوبانک', 'بلو', 'رسالت', 'شهر', 'آینده', 'مسکن', 'پست بانک', 'اقتصاد نوین', 'سینا'];
    const bank = banks.find(b => text.includes(b)) || '';
    const cardMatch = text.match(/(?:کارت|حساب|شماره)\s*[:\-]?\s*[\d*xX]*(\d{4})/);
    const cardLast4 = cardMatch ? cardMatch[1] : '';
    const noteParts = [bank ? `بانک ${bank}` : 'پیامک بانکی', cardLast4 ? `(${cardLast4})` : ''].filter(Boolean);

    return { type, amount, smsUnit, bank, cardLast4, note: noteParts.join(' ') };
  }

  function detectCsvColumns(rawHead = []) {
    const head = rawHead.map(h => String(h ?? '').trim().toLowerCase());
    const col = keys => head.findIndex(h => keys.some(k => h.includes(k)));
    const debit = col(['بدهکار', 'برداشت', 'debit', 'withdraw']);
    const credit = col(['بستانکار', 'واریز', 'credit', 'deposit']);
    const amount = col(['مبلغ', 'amount', 'مقدار']);
    const isRial = [debit, credit, amount].some(i => i >= 0 && /ریال|\birr\b/i.test(head[i]));
    return {
      date: col(['تاریخ', 'date']),
      type: col(['نوع', 'type']),
      cat: col(['دسته', 'category']),
      amount,
      debit,
      credit,
      note: col(['توضیح', 'note', 'شرح', 'بابت', 'description']),
      isRial,
    };
  }

  function parseCsvRowAmount(row, ci, appCurrency = 'toman') {
    const toNum = v => {
      const s = normalizeDigits(v || '').replace(/[٫]/g, '.').replace(/[^\d.\-]/g, '');
      const n = Number(s);
      return Number.isFinite(n) ? n : 0;
    };
    let amt = 0, type = null;
    if (ci.debit >= 0 || ci.credit >= 0) {
      const deb = ci.debit >= 0 ? Math.abs(toNum(row[ci.debit])) : 0;
      const cred = ci.credit >= 0 ? Math.abs(toNum(row[ci.credit])) : 0;
      if (cred > 0 && deb === 0) { amt = cred; type = 'income'; }
      else if (deb > 0) { amt = deb; type = 'expense'; }
    }
    if (!amt && ci.amount >= 0) {
      const rawAmt = toNum(row[ci.amount]);
      if (rawAmt) {
        const tv = ci.type >= 0 ? String(row[ci.type] || '').trim().toLowerCase() : '';
        if (ci.type >= 0) type = /درآمد|income|دریافت|واریز|بستانکار/.test(tv) ? 'income' : 'expense';
        else type = rawAmt > 0 ? 'income' : 'expense';
        amt = Math.abs(rawAmt);
      }
    }
    if (!amt || amt > 1e15) return null;
    if (ci.isRial && appCurrency === 'toman') amt = Math.round((amt / 10) * 100) / 100;
    return { amount: amt, type: type || 'expense' };
  }

  function cleanData(d, defaultCats = {}, makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.categories) || !Array.isArray(d.transactions)) return null;
    const s = d.settings && typeof d.settings === 'object' ? d.settings : {};
    const cur = String(s.currency ?? 'toman');
    const settings = {
      currency: ['toman', 'rial', 'custom', ''].includes(cur) || isIsoCurrency(cur) ? cur : cur === 'تومان' ? 'toman' : cur === 'ریال' ? 'rial' : 'toman',
      currencyLabel: cleanLabel(s.currencyLabel),
      theme: s.theme === 'light' ? 'light' : 'dark',
      lang: s.lang === 'en' ? 'en' : s.lang === 'fa' ? 'fa' : undefined,
      calendar: s.calendar === 'gregorian' ? 'gregorian' : s.calendar === 'jalali' ? 'jalali' : undefined,
      onboarded: typeof s.onboarded === 'boolean' ? s.onboarded : undefined,
      pinSalt: typeof s.pinSalt === 'string' ? s.pinSalt.slice(0, 200) : undefined,
      pinHash: typeof s.pinHash === 'string' ? s.pinHash.slice(0, 200) : undefined,
      biometricEnabled: typeof s.biometricEnabled === 'boolean' ? s.biometricEnabled : undefined,
      openingBalance: Number.isFinite(Number(s.openingBalance)) && Number(s.openingBalance) >= 0 && Number(s.openingBalance) <= 1e15 ? Number(s.openingBalance) : 0,
    };
    const ids = new Set();
    const categories = [];
    for (const c of d.categories) {
      if (!c || typeof c !== 'object' || !SAFE_ID.test(String(c.id)) || ids.has(String(c.id))) continue;
      ids.add(String(c.id));
      const cat = { id: String(c.id), name: String(c.name ?? '').slice(0, 40), type: c.type === 'income' ? 'income' : 'expense', icon: cleanIcon(c.icon), color: HEX.test(c.color) ? c.color : '#a3a9b8' };
      if (typeof c.key === 'string' && defaultCats[c.key]) cat.key = c.key;
      categories.push(cat);
    }
    const txIds = new Set();
    const transactions = [];
    for (const x of d.transactions) {
      if (!x || typeof x !== 'object' || !SAFE_ID.test(String(x.id)) || txIds.has(String(x.id))) continue;
      const amount = Number(x.amount);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1e15) continue;
      if (!isValidIsoDate(x.date)) continue;
      txIds.add(String(x.id));
      const tx = {
        id: String(x.id), type: x.type === 'income' ? 'income' : 'expense', amount, date: x.date,
        categoryId: SAFE_ID.test(String(x.categoryId)) ? String(x.categoryId) : '',
        note: String(x.note ?? '').slice(0, 200),
        createdAt: Number.isFinite(Number(x.createdAt)) ? Number(x.createdAt) : 0,
      };
      if (SAFE_ID.test(String(x.accountId || ''))) tx.accountId = String(x.accountId);
      if (SAFE_ID.test(String(x.contactId || ''))) tx.contactId = String(x.contactId);
      if (isValidReceipt(x.receipt)) tx.receipt = x.receipt;
      transactions.push(tx);
    }
    const safeRows = key => Array.isArray(d[key]) ? d[key].filter(x => x && typeof x === 'object').slice(0, 5000).map(x => {
      const row = { id: SAFE_ID.test(String(x.id)) ? String(x.id) : makeId() };
      for (const k of ['title', 'name', 'sku', 'due', 'date', 'nextDate', 'kind', 'role', 'phone', 'freq', 'status', 'unit', 'categoryId', 'accountId', 'fromId', 'toId', 'contactId', 'note', 'number', 'color']) {
        if (typeof x[k] === 'string') row[k] = x[k].slice(0, 200);
      }
      for (const k of ['total', 'count', 'paid', 'limit', 'amount', 'balance', 'quantity', 'stock', 'minStock', 'price', 'initialPrice', 'discount', 'taxRate', 'createdAt']) {
        if (Number.isFinite(Number(x[k])) && Number(x[k]) >= -1e15 && Number(x[k]) <= 1e15) row[k] = Number(x[k]);
      }
      if (typeof x.active === 'boolean') row.active = x.active;
      if (Array.isArray(x.items)) row.items = x.items.slice(0, 100).filter(it => it && typeof it === 'object').map(it => ({
        name: String(it.name ?? '').slice(0, 120),
        qty: Math.max(0, Number(it.qty) || 0),
        price: Math.max(0, Number(it.price) || 0),
      }));
      return row;
    }) : [];
    return {
      version: 1, settings, categories, transactions,
      installments: safeRows('installments'), budgets: safeRows('budgets'),
      checks: safeRows('checks'), debts: safeRows('debts'), assets: safeRows('assets'),
      accounts: safeRows('accounts'), transfers: safeRows('transfers'),
      contacts: safeRows('contacts'), recurring: safeRows('recurring'), invoices: safeRows('invoices'),
      products: safeRows('products'),
    };
  }

  window.DoDoTaCore = {
    ISO_DATE, SAFE_ID, HEX, SAFE_IMG, SAFE_RECEIPT_FILE,
    isIsoCurrency, cleanLabel, cleanIcon, isValidReceipt,
    csvCell, calcAccountBalance, calcInvoiceTotal, calcTotalBalance, cleanData, parseBankSms,
    detectCsvColumns, parseCsvRowAmount,
  };
})();
