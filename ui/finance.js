/* DoDoTa finance tools */
(() => {
  const $ = s => document.querySelector(s);
  let ctx, active = 'accounts', reminderTimer = null;
  let searchQ = '', statusFilter = 'all';

  const STR = {
    fa: {
      nav: 'امور مالی', eyebrow: 'DODOTA FINANCE', title: 'مدیریت مالی و حسابداری',
      sub: 'حساب‌ها، طرف‌حساب‌ها، فاکتورها، تکرارشونده‌ها، اقساط، بودجه، چک و دارایی', local: 'ذخیره‌سازی محلی',
      tabs: {
        accounts: 'حساب‌ها', contacts: 'طرف‌حساب‌ها', products: 'کالا و انبار', invoices: 'فاکتورها', recurring: 'تکرارشونده‌ها',
        goals: 'اهداف پس‌انداز', installments: 'اقساط', budgets: 'بودجه‌بندی', checks: 'چک‌ها', debts: 'طلب و بدهی', assets: 'دارایی‌ها',
      },
      hints: {
        accounts: 'موجودی هر حساب بر اساس تراکنش‌ها و انتقال‌های ثبت‌شده به‌طور خودکار محاسبه می‌شود.',
        contacts: 'مشتریان و تأمین‌کنندگان را ثبت کنید و گردش حساب (کاردکس) هرکدام را ببینید.',
        products: 'کالاها و خدمات را با قیمت و موجودی انبار ثبت کنید؛ با وصول فاکتور موجودی خودکار کم می‌شود.',
        goals: 'اهداف پس‌انداز خود را تعریف کنید و با هر واریز پیشرفت به سمت هدف را ببینید.',
        invoices: 'فاکتور فروش یا خدمات با تخفیف و مالیات صادر کنید، چاپ بگیرید و با یک کلیک وصول را ثبت کنید.',
        recurring: 'درآمدها و هزینه‌های دوره‌ای مثل اجاره و حقوق را با یک کلیک در تاریخ سررسید ثبت کنید.',
        assets: 'قیمت خرید و قیمت روز را ثبت کنید تا سود و زیان محاسبه شود.',
        budgets: 'هر بودجه به یک دسته هزینه در ماه جاری متصل است.',
        default: 'اطلاعات را ثبت کنید و هر زمان خواستید ویرایش یا تسویه کنید.',
      },
      fields: {
        title: 'عنوان / شرح', name: 'نام', total: 'مبلغ کل', count: 'تعداد اقساط', paid: 'پرداخت‌شده', due: 'سررسید',
        categoryId: 'دسته‌بندی', limit: 'سقف بودجه ماهانه', amount: 'مبلغ', kind: 'نوع',
        status: 'وضعیت', quantity: 'مقدار', unit: 'واحد', initialPrice: 'قیمت خرید هر واحد', price: 'قیمت فعلی هر واحد',
        balance: 'موجودی اولیه', phone: 'تلفن', role: 'نقش', note: 'توضیحات',
        type: 'نوع تراکنش', accountId: 'حساب', freq: 'دوره تکرار', nextDate: 'تاریخ بعدی',
        fromId: 'از حساب', toId: 'به حساب', date: 'تاریخ',
        sku: 'کد کالا (اختیاری)', stock: 'موجودی فعلی', minStock: 'حداقل هشدار موجودی',
        target: 'مبلغ هدف', saved: 'پس‌انداز فعلی',
      },
      statLabels: ['موجودی کل حساب‌ها', 'اقساط فعال', 'چک و حساب باز', 'ارزش دارایی‌ها'],
      netWorthLabel: 'دارایی خالص کل', loanCalcBtn: '🧮 ماشین‌حساب وام',
      addBtn: '＋ افزودن', transferBtn: '⇄ انتقال وجه', edit: 'ویرایش', del: 'حذف', cancel: 'انصراف', save: 'ذخیره تغییرات',
      emptyTitle: 'هنوز موردی ثبت نشده است', emptySub: 'برای شروع، اولین مورد را اضافه کنید.',
      noMatch: 'موردی با این فیلتر پیدا نشد.',
      searchPh: 'جستجو…', fAll: 'همه', fOpen: 'باز / فعال', fDone: 'تکمیل / تسویه',
      todayBtn: 'امروز', badDate: 'تاریخ معتبر نیست (مثلاً ۱۴۰۵/۰۹/۲۴ یا 2026-12-15).',
      badNum: 'مقادیر عددی باید معتبر و غیرمنفی باشند.', needCat: 'برای بودجه حتماً یک دسته‌بندی انتخاب کنید.',
      badPaid: 'تعداد اقساط پرداخت‌شده نمی‌تواند بیشتر از کل اقساط باشد.',
      sameAcc: 'حساب مبدأ و مقصد نمی‌توانند یکسان باشند.', needAccs: 'ابتدا حداقل دو حساب بسازید.',
      saved: 'ذخیره شد.', deleted: 'حذف شد.', delTitle: 'حذف مورد', delText: 'این مورد حذف شود؟',
      payInst: 'ثبت پرداخت قسط', markPaid: 'پاس / وصول شد', settleDebt: 'تسویه شد',
      runRec: 'ثبت این دوره', payInv: 'وصول و ثبت درآمد', printInv: 'چاپ فاکتور', ledgerBtn: 'کاردکس', goalDep: '＋ واریز به هدف', goalRem: 'مانده تا هدف',
      txRecorded: 'در تراکنش‌ها ثبت شد.',
      kindIn: 'دریافتی', kindOut: 'پرداختی', kindRec: 'طلب', kindPay: 'بدهی',
      accCash: 'نقد / صندوق', accBank: 'کارت / حساب بانکی', accOther: 'سایر',
      roleCust: 'مشتری', roleSup: 'تأمین‌کننده', roleOther: 'سایر',
      freqMonth: 'ماهانه', freqWeek: 'هفتگی', freqYear: 'سالانه',
      txExp: 'هزینه', txInc: 'درآمد',
      stOpen: 'باز', stPaid: 'پرداخت‌شده', stSettled: 'تسویه‌شده', stUnpaid: 'پرداخت‌نشده',
      catDeleted: 'دسته حذف‌شده', pickCat: 'انتخاب دسته‌بندی', untitled: 'بدون عنوان', generalAcc: '— عمومی —',
      curBalance: 'موجودی فعلی', initBalance: 'اولیه', transfersTitle: 'انتقال‌های اخیر',
      received: 'دریافتی', paidOut: 'پرداختی', netLedger: 'تراز',
      spentMonth: 'هزینه‌شده این ماه', remaining: 'مانده بودجه',
      curVal: 'ارزش فعلی', pnl: 'سود / زیان', roi: 'بازده', noBuyPrice: 'قیمت خرید ثبت نشده',
      invNum: 'شماره فاکتور', invContact: 'طرف‌حساب', invDiscount: 'تخفیف', invTax: 'مالیات (٪)', invItems: 'اقلام فاکتور',
      invAddItem: '＋ ردیف جدید', invItemName: 'شرح کالا / خدمات', invQty: 'تعداد', invPrice: 'فی', invTotal: 'جمع کل', lowStock: 'موجودی کم!',
      lockTitle: 'دودوتا قفل است', lockSub: 'برای ادامه، هویت خود را تأیید کنید.',
      bioUnlock: 'باز کردن با اثر انگشت / بیومتریک', helloUnlock: 'ورود با Windows Hello',
      orPin: 'یا با رمز ورود ادامه دهید:', pinPh: 'رمز عددی', unlockBtn: 'باز کردن قفل',
      wrongPin: 'رمز اشتباه است.', setPinFirst: 'ابتدا رمز برنامه را تنظیم کنید.',
      secTitle: 'امنیت و قفل برنامه', secSub: 'رمز عددی هش‌شده و ورود بیومتریک دستگاه',
      pinSetBtn: 'تنظیم / تغییر رمز', pinLockBtn: 'قفل همین حالا', pinRemoveBtn: 'حذف رمز',
      bioEnableBtn: 'فعال‌سازی بیومتریک', bioDisableBtn: 'غیرفعال‌سازی بیومتریک',
      remTitle: 'یادآوری سررسیدها', remSub: 'اقساط، چک‌ها و طلب/بدهی‌های نزدیک',
      notifyBtn: 'فعال‌سازی اعلان‌های سیستم', noDue: 'سررسیدی در ۳۰ روز آینده وجود ندارد.',
      updTitle: 'به‌روزرسانی برنامه', updSub: 'بررسی آخرین نسخه منتشرشده در GitHub',
      updHint: 'برای بررسی نسخه جدید به اینترنت نیاز است.', updBtn: 'بررسی نسخه جدید',
      today: 'امروز', daysLeft: d => `${d} روز دیگر`,
    },
    en: {
      nav: 'Finance', eyebrow: 'DODOTA FINANCE', title: 'Finance & Accounting',
      sub: 'Accounts, contacts, invoices, recurring, installments, budgets, checks & assets', local: 'Local Storage',
      tabs: {
        accounts: 'Accounts', contacts: 'Contacts', products: 'Inventory', invoices: 'Invoices', recurring: 'Recurring',
        goals: 'Goals', installments: 'Installments', budgets: 'Budgets', checks: 'Checks', debts: 'Debts', assets: 'Assets',
      },
      hints: {
        accounts: 'Account balances update automatically from transactions and transfers.',
        contacts: 'Manage customers & suppliers and view each contact’s ledger.',
        products: 'Track products/services and stock levels; paid invoices deduct stock automatically.',
        goals: 'Set savings targets and track your progress with every deposit.',
        invoices: 'Create invoices with discounts & tax, print/PDF them, and record payment in one click.',
        recurring: 'Track periodic income/expenses like rent and salary and post them on schedule.',
        assets: 'Enter buy price and current price to track profit & loss.',
        budgets: 'Each budget tracks an expense category for the selected month.',
        default: 'Add records and edit or settle them anytime.',
      },
      fields: {
        title: 'Title / Note', name: 'Name', total: 'Total Amount', count: 'Installments', paid: 'Paid Count', due: 'Due Date',
        categoryId: 'Category', limit: 'Monthly Limit', amount: 'Amount', kind: 'Type',
        status: 'Status', quantity: 'Quantity', unit: 'Unit', initialPrice: 'Buy Price / Unit', price: 'Current Price / Unit',
        balance: 'Opening Balance', phone: 'Phone', role: 'Role', note: 'Note',
        type: 'Transaction Type', accountId: 'Account', freq: 'Frequency', nextDate: 'Next Date',
        fromId: 'From Account', toId: 'To Account', date: 'Date',
        sku: 'SKU (optional)', stock: 'Current Stock', minStock: 'Low-stock Alert',
        target: 'Target Amount', saved: 'Saved So Far',
      },
      statLabels: ['Total Accounts Balance', 'Active Installments', 'Open Checks & Debts', 'Assets Value'],
      netWorthLabel: 'Total Net Worth', loanCalcBtn: '🧮 Loan Calculator',
      addBtn: '+ Add', transferBtn: '⇄ Transfer', edit: 'Edit', del: 'Delete', cancel: 'Cancel', save: 'Save Changes',
      emptyTitle: 'No records yet', emptySub: 'Add your first item to get started.',
      noMatch: 'No items match this filter.',
      searchPh: 'Search…', fAll: 'All', fOpen: 'Open / Active', fDone: 'Done / Settled',
      todayBtn: 'Today', badDate: 'Invalid date (e.g. 2026-12-15 or 1405/09/24).',
      badNum: 'Numeric values must be valid and non-negative.', needCat: 'Please select a category for the budget.',
      badPaid: 'Paid count cannot exceed total installments.',
      sameAcc: 'Source and destination accounts cannot be the same.', needAccs: 'Create at least two accounts first.',
      saved: 'Saved.', deleted: 'Deleted.', delTitle: 'Delete Item', delText: 'Delete this item?',
      payInst: 'Pay Installment', markPaid: 'Mark Paid', settleDebt: 'Settle',
      runRec: 'Post Due', payInv: 'Mark Paid & Record', printInv: 'Print', ledgerBtn: 'Ledger', goalDep: '+ Deposit', goalRem: 'Remaining',
      txRecorded: 'Recorded in transactions.',
      kindIn: 'Receivable', kindOut: 'Payable', kindRec: 'Receivable', kindPay: 'Payable',
      accCash: 'Cash', accBank: 'Bank / Card', accOther: 'Other',
      roleCust: 'Customer', roleSup: 'Supplier', roleOther: 'Other',
      freqMonth: 'Monthly', freqWeek: 'Weekly', freqYear: 'Yearly',
      txExp: 'Expense', txInc: 'Income',
      stOpen: 'Open', stPaid: 'Paid', stSettled: 'Settled', stUnpaid: 'Unpaid',
      catDeleted: 'Deleted category', pickCat: 'Select category', untitled: 'Untitled', generalAcc: '— General —',
      curBalance: 'Current Balance', initBalance: 'Opening', transfersTitle: 'Recent Transfers',
      received: 'Received', paidOut: 'Paid', netLedger: 'Net',
      spentMonth: 'Spent this month', remaining: 'Remaining',
      curVal: 'Current Value', pnl: 'Profit / Loss', roi: 'Return', noBuyPrice: 'No buy price',
      invNum: 'Invoice #', invContact: 'Contact', invDiscount: 'Discount', invTax: 'Tax (%)', invItems: 'Line Items',
      invAddItem: '+ Add Item', invItemName: 'Item / Service', invQty: 'Qty', invPrice: 'Unit Price', invTotal: 'Total', lowStock: 'Low stock!',
      lockTitle: 'DoDoTa is Locked', lockSub: 'Verify your identity to continue.',
      bioUnlock: 'Unlock with Biometrics', helloUnlock: 'Sign in with Windows Hello',
      orPin: 'Or continue with your PIN:', pinPh: 'Numeric PIN', unlockBtn: 'Unlock',
      wrongPin: 'Incorrect PIN.', setPinFirst: 'Please set a PIN first.',
      secTitle: 'Security & App Lock', secSub: 'Hashed numeric PIN and device biometrics',
      pinSetBtn: 'Set / Change PIN', pinLockBtn: 'Lock Now', pinRemoveBtn: 'Remove PIN',
      bioEnableBtn: 'Enable Biometrics', bioDisableBtn: 'Disable Biometrics',
      remTitle: 'Upcoming Due Dates', remSub: 'Installments, checks, and debts due soon',
      notifyBtn: 'Enable System Notifications', noDue: 'No due dates in the next 30 days.',
      updTitle: 'App Updates', updSub: 'Check latest release on GitHub',
      updHint: 'Internet connection is required to check for updates.', updBtn: 'Check for Updates',
      today: 'Today', daysLeft: d => `in ${d}d`,
    },
  };

  const lang = () => (ctx?.lang === 'en' ? 'en' : 'fa');
  const T = () => STR[lang()];
  const numericFields = ['total', 'count', 'paid', 'limit', 'amount', 'balance', 'quantity', 'stock', 'minStock', 'price', 'initialPrice', 'target', 'saved'];
  const dateFields = ['due', 'nextDate', 'date'];
  const fieldOrder = {
    accounts: ['name', 'kind', 'balance'],
    contacts: ['name', 'phone', 'role', 'note'],
    products: ['name', 'sku', 'price', 'stock', 'minStock', 'unit'],
    goals: ['title', 'target', 'saved', 'due'],
    recurring: ['title', 'type', 'amount', 'categoryId', 'accountId', 'freq', 'nextDate'],
    installments: ['title', 'total', 'count', 'paid', 'due'],
    budgets: ['categoryId', 'limit'],
    checks: ['title', 'amount', 'due', 'kind', 'status'],
    debts: ['title', 'amount', 'due', 'kind', 'status'],
    assets: ['title', 'quantity', 'unit', 'initialPrice', 'price'],
  };

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const arr = key => ctx.data[key] || (ctx.data[key] = []);
  const fmtNum = n => new Intl.NumberFormat(lang() === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 2 }).format(Number(n) || 0);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tauri = () => window.__TAURI__;
  async function invoke(command, args) {
    const fn = tauri()?.core?.invoke;
    if (!fn) throw new Error('Native bridge unavailable.');
    return fn(command, args);
  }
  function notify(msg, error = false) { if (ctx?.toast) ctx.toast(msg, { error }); else alert(msg); }
  async function askConfirm(title, text, okLabel = T().del, cls = 'danger') {
    if (ctx?.confirm) return await ctx.confirm(title, text, [{ label: T().cancel, value: false }, { label: okLabel, value: true, cls }]);
    return confirm(text);
  }
  function save() { ctx.persist(); ctx.render(); }

  const fmtDate = iso => (iso ? (ctx?.formatDate ? ctx.formatDate(iso) : iso) : '—');
  const parseDateInput = val => {
    const s = String(val || '').trim();
    if (!s) return '';
    if (window.J?.parse) return window.J.parse(s);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
  };

  function accountBalance(acc) {
    return window.DoDoTaCore.calcAccountBalance(acc, ctx.data.transactions || [], ctx.data.transfers || []);
  }

  function advanceDate(iso, freq) {
    if (!window.J?.addDays) return iso;
    if (freq === 'weekly') return window.J.addDays(iso, 7);
    if (freq === 'yearly') {
      if (window.Cal?.kind === 'jalali') {
        const j = window.J.toJ(iso);
        const d = Math.min(j.jd, window.J.monthLength(j.jy + 1, j.jm));
        return window.J.toISO(j.jy + 1, j.jm, d);
      }
      const [y, m, d] = iso.split('-').map(Number);
      return `${y + 1}-${String(m).padStart(2, '0')}-${String(Math.min(d, 28)).padStart(2, '0')}`;
    }
    // monthly
    if (window.Cal?.kind === 'jalali') {
      const j = window.J.toJ(iso);
      let ny = j.jy, nm = j.jm + 1;
      if (nm > 12) { nm = 1; ny++; }
      return window.J.toISO(ny, nm, Math.min(j.jd, window.J.monthLength(ny, nm)));
    }
    const [y, m, d] = iso.split('-').map(Number);
    let ny = y, nm = m + 1;
    if (nm > 12) { nm = 1; ny++; }
    const maxD = new Date(ny, nm, 0).getDate();
    return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, maxD)).padStart(2, '0')}`;
  }

  function mount() {
    const nav = $('.nav'); if (!nav || $('#view-finance')) return;
    const b = document.createElement('button');
    b.className = 'nav-item'; b.dataset.view = 'finance';
    b.innerHTML = '<span>▦</span><span id="financeNavLabel"></span>';
    nav.insertBefore(b, nav.querySelector('[data-view="settings"]'));

    const section = document.createElement('section');
    section.className = 'view'; section.id = 'view-finance';
    section.innerHTML = `<div class="card finance-shell">
      <div class="finance-heading">
        <div><span class="finance-eyebrow" id="finEyebrow"></span><h2 id="finTitle"></h2><p class="muted" id="finSub"></p></div>
        <span class="finance-local" id="finLocal"></span>
      </div>
      <div class="finance-overview" id="financeOverview"></div>
      <div class="seg finance-tabs" id="financeTabs"></div>
      <div id="financePanel" style="margin-top:18px"></div>
    </div>`;
    $('.main').appendChild(section);

    const lockScreen = document.createElement('div');
    lockScreen.id = 'financeLockScreen';
    lockScreen.innerHTML = `<div class="card">
      <div class="finance-lock-mark">⌑</div>
      <h2 id="lockTitle"></h2><p id="lockSub"></p>
      <button class="btn primary" id="financeBioUnlock" style="display:none"></button>
      <button class="btn soft" id="financeHelloUnlock" style="display:none"></button>
      <p id="financeHelloError" class="muted"></p>
      <div class="muted" id="lockOrPin" style="margin:8px 0"></div>
      <input id="financePinInput" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="current-password">
      <button class="btn primary" id="financeUnlock"></button>
      <p id="financePinError" class="muted"></p>
    </div>`;
    document.body.appendChild(lockScreen);

    $('#financeUnlock').onclick = unlock;
    $('#financePinInput').addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); });
    initWindowsHello();
    initBiometricUnlock();
    b.onclick = () => ctx.go('finance');

    Object.keys(T().tabs).forEach(k => {
      const x = document.createElement('button');
      x.dataset.tab = k;
      $('#financeTabs').appendChild(x);
      x.onclick = () => { searchQ = ''; statusFilter = 'all'; show(k); };
    });
    syncChromeText();
  }

  function syncChromeText() {
    const t = T();
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('#financeNavLabel', t.nav);
    set('#finEyebrow', t.eyebrow);
    set('#finTitle', t.title);
    set('#finSub', t.sub);
    set('#finLocal', t.local);
    set('#lockTitle', t.lockTitle);
    set('#lockSub', t.lockSub);
    set('#financeBioUnlock', t.bioUnlock);
    set('#financeHelloUnlock', t.helloUnlock);
    set('#lockOrPin', t.orPin);
    set('#financeUnlock', t.unlockBtn);
    const pinInp = $('#financePinInput'); if (pinInp) pinInp.placeholder = t.pinPh;
    $('#financeTabs')?.querySelectorAll('button').forEach(btn => { btn.textContent = t.tabs[btn.dataset.tab] || btn.dataset.tab; });
  }

  function categoryOptions(selected = '', filterType = 'expense') {
    const t = T();
    const cats = (ctx.data.categories || []).filter(c => !filterType || c.type === filterType);
    const nameOf = c => (ctx.catName ? ctx.catName(c) : c.name);
    return `<option value="">${esc(t.pickCat)}</option>` + cats.map(c => `<option value="${esc(c.id)}" ${c.id === selected ? 'selected' : ''}>${esc(nameOf(c))}</option>`).join('');
  }

  function accountOptions(selected = '', includeEmpty = true) {
    const t = T();
    const accs = arr('accounts');
    return (includeEmpty ? `<option value="">${esc(t.generalAcc)}</option>` : '') + accs.map(a => `<option value="${esc(a.id)}" ${a.id === selected ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  }

  function inputFor(key, field, old) {
    const t = T();
    const label = t.fields[field] || field;
    if (field === 'categoryId') return `<div class="field"><label>${esc(label)}</label><select name="${field}" ${key === 'budgets' ? 'required' : ''}>${categoryOptions(old?.categoryId || '', key === 'budgets' ? 'expense' : '')}</select></div>`;
    if (field === 'accountId') return `<div class="field"><label>${esc(label)}</label><select name="${field}">${accountOptions(old?.accountId || '')}</select></div>`;
    if (field === 'kind') {
      const opts = key === 'checks' ? [['in', t.kindIn], ['out', t.kindOut]]
        : key === 'accounts' ? [['bank', t.accBank], ['cash', t.accCash], ['other', t.accOther]]
        : [['receivable', t.kindRec], ['payable', t.kindPay]];
      return `<div class="field"><label>${esc(label)}</label><select name="${field}">${opts.map(([v, txt]) => `<option value="${v}" ${(old?.[field] || opts[0][0]) === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></div>`;
    }
    if (field === 'role') {
      const opts = [['customer', t.roleCust], ['supplier', t.roleSup], ['other', t.roleOther]];
      return `<div class="field"><label>${esc(label)}</label><select name="${field}">${opts.map(([v, txt]) => `<option value="${v}" ${(old?.[field] || 'customer') === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></div>`;
    }
    if (field === 'type') {
      const opts = [['expense', t.txExp], ['income', t.txInc]];
      return `<div class="field"><label>${esc(label)}</label><select name="${field}">${opts.map(([v, txt]) => `<option value="${v}" ${(old?.[field] || 'expense') === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></div>`;
    }
    if (field === 'freq') {
      const opts = [['monthly', t.freqMonth], ['weekly', t.freqWeek], ['yearly', t.freqYear]];
      return `<div class="field"><label>${esc(label)}</label><select name="${field}">${opts.map(([v, txt]) => `<option value="${v}" ${(old?.[field] || 'monthly') === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></div>`;
    }
    if (field === 'status') {
      const opts = key === 'checks' ? [['open', t.stOpen], ['paid', t.stPaid]] : [['open', t.stOpen], ['settled', t.stSettled]];
      return `<div class="field"><label>${esc(label)}</label><select name="${field}">${opts.map(([v, txt]) => `<option value="${v}" ${(old?.[field] || 'open') === v ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></div>`;
    }
    if (dateFields.includes(field)) {
      const shown = old?.[field] ? fmtDate(old[field]) : (window.Cal ? window.Cal.format(window.Cal.todayISO()) : '');
      const ph = window.Cal ? window.Cal.format(window.Cal.todayISO()) : '2026-12-15';
      return `<div class="field"><label>${esc(label)}</label><div style="display:flex;gap:6px"><input name="${field}" type="text" value="${esc(shown)}" placeholder="${esc(ph)}" style="flex:1" required /><button type="button" class="btn soft" data-today="${field}">${esc(t.todayBtn)}</button></div></div>`;
    }
    const numeric = numericFields.includes(field), integer = ['count', 'paid'].includes(field), value = old?.[field] ?? (field === 'balance' ? 0 : '');
    const optional = ['phone', 'note', 'sku'].includes(field);
    return `<div class="field"><label>${esc(label)}</label><input name="${field}" ${numeric ? `type="number" inputmode="decimal" ${field === 'balance' ? '' : 'min="0"'} step="${integer ? '1' : 'any'}"` : 'type="text"'} value="${esc(value)}" ${optional ? '' : 'required'} /></div>`;
  }

  function edit(key, id = null) {
    if (key === 'invoices') return openInvoiceModal(id);
    const t = T();
    const old = id ? arr(key).find(x => x.id === id) : null;
    const modal = document.createElement('div');
    modal.className = 'overlay open'; modal.style.zIndex = '1000';
    const inputs = fieldOrder[key].map(f => inputFor(key, f, old)).join('');
    modal.innerHTML = `<div class="modal small-modal finance-editor"><div class="modal-head"><div><span class="finance-eyebrow">${esc(t.eyebrow)}</span><h3>${esc(old ? t.edit : t.addBtn.replace('＋ ', '').replace('+ ', ''))} ${esc(t.tabs[key])}</h3></div><button class="icon-btn" data-x>×</button></div><form id="financeEditor"><div class="finance-form-grid">${inputs}</div><div class="modal-foot"><button type="button" class="btn soft" data-x>${esc(t.cancel)}</button><button class="btn primary" type="submit">${esc(t.save)}</button></div></form></div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
    modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
    modal.querySelectorAll('[data-today]').forEach(btn => {
      btn.onclick = () => {
        const inp = modal.querySelector(`[name="${btn.dataset.today}"]`);
        if (inp && window.Cal) inp.value = window.Cal.format(window.Cal.todayISO());
      };
    });
    modal.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const vals = {};
      for (const f of fieldOrder[key]) {
        const el = modal.querySelector(`[name="${f}"]`);
        if (dateFields.includes(f)) {
          const iso = parseDateInput(el.value);
          if (!iso) { notify(t.badDate, true); el.focus(); return; }
          vals[f] = iso;
        } else {
          vals[f] = numericFields.includes(f) ? Number(el.value) : el.value.trim();
        }
      }
      if (Object.entries(vals).some(([k, v]) => numericFields.includes(k) && (!Number.isFinite(v) || (k !== 'balance' && v < 0)))) { notify(t.badNum, true); return; }
      if (key === 'budgets' && !vals.categoryId) { notify(t.needCat, true); return; }
      if (key === 'budgets' && arr('budgets').some(b => b.categoryId === vals.categoryId && b !== old)) {
        notify(lang() === 'en' ? 'A budget for this category already exists.' : 'برای این دسته‌بندی قبلاً بودجه ثبت شده است.', true);
        return;
      }
      if (key === 'installments' && vals.paid > vals.count) { notify(t.badPaid, true); return; }
      if (old) Object.assign(old, vals);
      else arr(key).push({ id: uid(), ...vals });
      save(); close(); show(key); notify(t.saved);
    };
    modal.querySelector('input,select')?.focus();
  }

  function openTransferModal() {
    const t = T();
    const accs = arr('accounts');
    if (accs.length < 2) { notify(t.needAccs, true); return; }
    const modal = document.createElement('div');
    modal.className = 'overlay open'; modal.style.zIndex = '1000';
    const ph = window.Cal ? window.Cal.format(window.Cal.todayISO()) : '2026-12-15';
    modal.innerHTML = `<div class="modal small-modal finance-editor"><div class="modal-head"><div><span class="finance-eyebrow">${esc(t.eyebrow)}</span><h3>${esc(t.transferBtn)}</h3></div><button class="icon-btn" data-x>×</button></div><form id="transferForm"><div class="finance-form-grid">
      <div class="field"><label>${esc(t.fields.fromId)}</label><select name="fromId" required>${accountOptions(accs[0]?.id, false)}</select></div>
      <div class="field"><label>${esc(t.fields.toId)}</label><select name="toId" required>${accountOptions(accs[1]?.id, false)}</select></div>
      <div class="field"><label>${esc(t.fields.amount)}</label><input name="amount" type="number" inputmode="decimal" min="0.01" step="any" required /></div>
      <div class="field"><label>${esc(t.fields.date)}</label><input name="date" type="text" value="${esc(ph)}" required /></div>
      <div class="field"><label>${esc(t.fields.note)}</label><input name="note" type="text" /></div>
    </div><div class="modal-foot"><button type="button" class="btn soft" data-x>${esc(t.cancel)}</button><button class="btn primary" type="submit">${esc(t.save)}</button></div></form></div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
    modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
    modal.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const fromId = modal.querySelector('[name="fromId"]').value;
      const toId = modal.querySelector('[name="toId"]').value;
      const amount = Number(modal.querySelector('[name="amount"]').value);
      const date = parseDateInput(modal.querySelector('[name="date"]').value);
      const note = modal.querySelector('[name="note"]').value.trim();
      if (fromId === toId) { notify(t.sameAcc, true); return; }
      if (!Number.isFinite(amount) || amount <= 0) { notify(t.badNum, true); return; }
      if (!date) { notify(t.badDate, true); return; }
      arr('transfers').push({ id: uid(), fromId, toId, amount, date, note, createdAt: Date.now() });
      save(); close(); show('accounts'); notify(t.saved);
    };
  }

  function openInvoiceModal(id = null) {
    const t = T();
    const old = id ? arr('invoices').find(x => x.id === id) : null;
    const cons = arr('contacts');
    const prods = arr('products');
    const items = (old?.items?.length ? old.items : [{ name: '', qty: 1, price: 0 }]).map(x => ({ ...x }));
    const nextNum = old?.number || `INV-${1001 + arr('invoices').length}`;
    const defDate = old?.date ? fmtDate(old.date) : (window.Cal ? window.Cal.format(window.Cal.todayISO()) : '2026-12-15');
    const modal = document.createElement('div');
    modal.className = 'overlay open'; modal.style.zIndex = '1000';
    modal.innerHTML = `<div class="modal finance-editor"><div class="modal-head"><div><span class="finance-eyebrow">${esc(t.eyebrow)}</span><h3>${esc(old ? t.edit : t.addBtn.replace('＋ ', '').replace('+ ', ''))} ${esc(t.tabs.invoices)}</h3></div><button class="icon-btn" data-x>×</button></div><form id="invForm">
      <div class="row-2">
        <div class="field"><label>${esc(t.invNum)}</label><input name="number" value="${esc(nextNum)}" required /></div>
        <div class="field"><label>${esc(t.fields.date)}</label><input name="date" value="${esc(defDate)}" required /></div>
      </div>
      <div class="row-2" style="grid-template-columns:1fr 1fr 1fr">
        <div class="field"><label>${esc(t.invContact)}</label><select name="contactId"><option value="">—</option>${cons.map(c => `<option value="${esc(c.id)}" ${old?.contactId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label>${esc(t.invDiscount)}</label><input name="discount" type="number" min="0" step="any" value="${esc(old?.discount ?? 0)}" /></div>
        <div class="field"><label>${esc(t.invTax)}</label><input name="taxRate" type="number" min="0" max="100" step="any" value="${esc(old?.taxRate ?? 0)}" /></div>
      </div>
      <datalist id="invProdList">${prods.map(p => `<option value="${esc(p.name)}"></option>`).join('')}</datalist>
      <div class="field"><label>${esc(t.invItems)}</label><div id="invItemsHost" style="display:grid;gap:8px"></div><button type="button" class="btn soft" id="invAddItem" style="margin-top:6px">${esc(t.invAddItem)}</button></div>
      <div class="field"><label>${esc(t.fields.note)}</label><input name="note" value="${esc(old?.note || '')}" /></div>
      <div class="modal-foot"><strong id="invLiveTotal"></strong><div class="spacer"></div><button type="button" class="btn soft" data-x>${esc(t.cancel)}</button><button class="btn primary" type="submit">${esc(t.save)}</button></div>
    </form></div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
    modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });

    const host = modal.querySelector('#invItemsHost');
    const calcTotal = () => {
      const total = window.DoDoTaCore.calcInvoiceTotal(items, modal.querySelector('[name="discount"]').value, modal.querySelector('[name="taxRate"]').value);
      modal.querySelector('#invLiveTotal').textContent = `${t.invTotal}: ${fmtNum(total)}`;
    };
    const drawItems = () => {
      host.innerHTML = items.map((it, i) => `<div style="display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:6px;align-items:center">
        <input data-i="${i}" data-k="name" list="invProdList" placeholder="${esc(t.invItemName)}" value="${esc(it.name)}" required />
        <input data-i="${i}" data-k="qty" type="number" min="0" step="any" placeholder="${esc(t.invQty)}" value="${esc(it.qty)}" required />
        <input data-i="${i}" data-k="price" type="number" min="0" step="any" placeholder="${esc(t.invPrice)}" value="${esc(it.price)}" required />
        <button type="button" class="icon-btn" data-rm="${i}">×</button>
      </div>`).join('');
      host.querySelectorAll('input').forEach(inp => inp.oninput = () => {
        const it = items[+inp.dataset.i], k = inp.dataset.k;
        it[k] = k === 'name' ? inp.value : Number(inp.value);
        if (k === 'name') {
          const match = prods.find(p => p.name === inp.value);
          if (match) {
            it.price = Number(match.price) || 0;
            const priceEl = host.querySelector(`input[data-i="${inp.dataset.i}"][data-k="price"]`);
            if (priceEl) priceEl.value = String(it.price);
          }
        }
        calcTotal();
      });
      host.querySelectorAll('[data-rm]').forEach(btn => btn.onclick = () => { if (items.length > 1) { items.splice(+btn.dataset.rm, 1); drawItems(); } });
      calcTotal();
    };
    drawItems();
    modal.querySelector('[name="discount"]').oninput = calcTotal;
    modal.querySelector('[name="taxRate"]').oninput = calcTotal;
    modal.querySelector('#invAddItem').onclick = () => { items.push({ name: '', qty: 1, price: 0 }); drawItems(); };

    modal.querySelector('#invForm').onsubmit = e => {
      e.preventDefault();
      const number = modal.querySelector('[name="number"]').value.trim();
      const date = parseDateInput(modal.querySelector('[name="date"]').value);
      const contactId = modal.querySelector('[name="contactId"]').value;
      const discount = Math.max(0, Number(modal.querySelector('[name="discount"]').value) || 0);
      const taxRate = Math.max(0, Math.min(100, Number(modal.querySelector('[name="taxRate"]').value) || 0));
      const note = modal.querySelector('[name="note"]').value.trim();
      if (!date) { notify(t.badDate, true); return; }
      const cleanItems = items.filter(it => String(it.name).trim()).map(it => ({ name: String(it.name).trim(), qty: Math.max(0, Number(it.qty) || 0), price: Math.max(0, Number(it.price) || 0) }));
      if (!cleanItems.length) { notify(t.badNum, true); return; }
      const rec = { number, date, contactId, discount, taxRate, note, items: cleanItems, status: old?.status || 'unpaid' };
      if (old) Object.assign(old, rec);
      else arr('invoices').push({ id: uid(), ...rec });
      save(); close(); show('invoices'); notify(t.saved);
    };
  }

  function showLedgerModal(contactId) {
    const t = T();
    const c = arr('contacts').find(x => x.id === contactId);
    if (!c) return;
    const txs = (ctx.data.transactions || []).filter(x => x.contactId === contactId).sort((a, b) => b.date.localeCompare(a.date));
    const inc = txs.filter(x => x.type === 'income').reduce((s, x) => s + Number(x.amount), 0);
    const exp = txs.filter(x => x.type === 'expense').reduce((s, x) => s + Number(x.amount), 0);
    const modal = document.createElement('div');
    modal.className = 'overlay open'; modal.style.zIndex = '1000';
    modal.innerHTML = `<div class="modal finance-editor"><div class="modal-head"><div><span class="finance-eyebrow">${esc(t.ledgerBtn)}</span><h3>${esc(c.name)}</h3></div><button class="icon-btn" data-x>×</button></div>
      <div class="finance-overview" style="margin-bottom:12px">
        <div class="finance-stat"><span>${esc(t.received)}</span><strong>${fmtNum(inc)}</strong></div>
        <div class="finance-stat"><span>${esc(t.paidOut)}</span><strong>${fmtNum(exp)}</strong></div>
        <div class="finance-stat"><span>${esc(t.netLedger)}</span><strong>${fmtNum(inc - exp)}</strong></div>
      </div>
      <div style="max-height:50vh;overflow:auto">${txs.length ? `<table class="table"><thead><tr><th>${esc(t.fields.date)}</th><th>${esc(t.fields.note)}</th><th>${esc(t.fields.amount)}</th></tr></thead><tbody>${txs.map(x => `<tr><td>${esc(fmtDate(x.date))}</td><td>${esc(x.note || '—')}</td><td class="${x.type === 'income' ? 'up' : 'down'}">${x.type === 'income' ? '+' : '−'}${fmtNum(x.amount)}</td></tr>`).join('')}</tbody></table>` : `<p class="muted">${esc(t.emptyTitle)}</p>`}</div>
    </div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('[data-x]').onclick = close;
    modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
  }

  function printInvoice(id) {
    const t = T();
    const inv = arr('invoices').find(x => x.id === id);
    if (!inv) return;
    const c = arr('contacts').find(x => x.id === inv.contactId);
    const sub = (inv.items || []).reduce((s, it) => s + it.qty * it.price, 0);
    const total = window.DoDoTaCore.calcInvoiceTotal(inv.items || [], inv.discount, inv.taxRate);
    const taxAmt = Math.max(0, total - Math.max(0, sub - (Number(inv.discount) || 0)));
    const modal = document.createElement('div');
    modal.className = 'overlay open print-modal'; modal.style.zIndex = '1200';
    modal.innerHTML = `<div class="modal finance-editor"><div class="modal-head no-print"><h3>${esc(t.invNum)}: ${esc(inv.number)}</h3><div style="display:flex;gap:6px"><button class="btn primary" id="doPrintInv">${esc(t.printInv)}</button><button class="icon-btn" data-x>×</button></div></div>
      <div style="padding:8px 0">
        <p><strong>${esc(t.invNum)}:</strong> ${esc(inv.number)} · <strong>${esc(t.fields.date)}:</strong> ${esc(fmtDate(inv.date))}</p>
        ${c ? `<p><strong>${esc(t.invContact)}:</strong> ${esc(c.name)} ${c.phone ? `(${esc(c.phone)})` : ''}</p>` : ''}
        <table class="table" style="margin-top:10px"><thead><tr><th>${esc(t.invItemName)}</th><th>${esc(t.invQty)}</th><th>${esc(t.invPrice)}</th><th>${esc(t.invTotal)}</th></tr></thead>
        <tbody>${(inv.items || []).map(it => `<tr><td>${esc(it.name)}</td><td>${fmtNum(it.qty)}</td><td>${fmtNum(it.price)}</td><td>${fmtNum(it.qty * it.price)}</td></tr>`).join('')}</tbody></table>
        <div style="margin-top:12px;text-align:end"><div>${esc(t.invDiscount)}: ${fmtNum(inv.discount || 0)}</div>${inv.taxRate ? `<div>${esc(t.invTax)} (${fmtNum(inv.taxRate)}%): ${fmtNum(taxAmt)}</div>` : ''}<strong style="font-size:16px">${esc(t.invTotal)}: ${fmtNum(total)}</strong></div>
        ${inv.note ? `<p class="muted small" style="margin-top:8px">${esc(inv.note)}</p>` : ''}
      </div>
    </div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('[data-x]').onclick = close;
    modal.querySelector('#doPrintInv').onclick = () => window.print();
  }

  function add(key) { edit(key); }
  async function remove(key, id) {
    const t = T();
    if (!await askConfirm(t.delTitle, t.delText, t.del)) return;
    ctx.data[key] = arr(key).filter(x => x.id !== id);
    save(); show(key); notify(t.deleted);
  }

  function recordAction(key, id) {
    const t = T();
    const item = arr(key).find(x => x.id === id);
    if (!item) return;
    if (key === 'installments') {
      const count = Number(item.count) || 0, paid = Number(item.paid) || 0;
      if (paid >= count) return;
      item.paid = paid + 1;
      const amt = count > 0 ? Math.round((Number(item.total) / count) * 100) / 100 : 0;
      if (amt > 0 && ctx.addTx) ctx.addTx({ type: 'expense', amount: amt, categoryKey: 'loans', note: `${t.tabs.installments}: ${item.title} (${item.paid}/${count})` });
    } else if (key === 'checks') {
      if (item.status === 'paid') return;
      item.status = 'paid';
      const amt = Number(item.amount) || 0;
      if (amt > 0 && ctx.addTx) ctx.addTx({ type: item.kind === 'in' ? 'income' : 'expense', amount: amt, categoryKey: 'other', note: `${t.tabs.checks}: ${item.title}` });
    } else if (key === 'debts') {
      if (item.status === 'settled') return;
      item.status = 'settled';
      const amt = Number(item.amount) || 0;
      if (amt > 0 && ctx.addTx) ctx.addTx({ type: item.kind === 'receivable' ? 'income' : 'expense', amount: amt, categoryKey: 'other', note: `${t.tabs.debts}: ${item.title}` });
    } else if (key === 'recurring') {
      const amt = Number(item.amount) || 0;
      if (amt > 0 && ctx.addTx) ctx.addTx({ type: item.type, amount: amt, categoryId: item.categoryId, accountId: item.accountId, date: item.nextDate, note: item.title });
      item.nextDate = advanceDate(item.nextDate || (window.Cal ? window.Cal.todayISO() : localDay()), item.freq);
    } else if (key === 'invoices') {
      if (item.status === 'paid') return;
      item.status = 'paid';
      const total = window.DoDoTaCore.calcInvoiceTotal(item.items || [], item.discount, item.taxRate);
      if (total > 0 && ctx.addTx) ctx.addTx({ type: 'income', amount: total, categoryKey: 'sales', contactId: item.contactId, note: `${t.tabs.invoices} ${item.number}` });
      const prods = arr('products');
      for (const it of (item.items || [])) {
        const p = prods.find(x => x.name === it.name);
        if (p && Number.isFinite(Number(p.stock))) p.stock = Math.max(0, Number(p.stock) - (Number(it.qty) || 0));
      }
    } else if (key === 'goals') {
      const modal = document.createElement('div');
      modal.className = 'overlay open'; modal.style.zIndex = '1000';
      modal.innerHTML = `<div class="modal small-modal finance-editor"><div class="modal-head"><h3>${esc(t.goalDep)}: ${esc(item.title)}</h3><button class="icon-btn" data-x>×</button></div><form><div class="field"><label>${esc(t.fields.amount)}</label><input name="amt" type="number" min="0.01" step="any" required /></div><div class="modal-foot"><button type="button" class="btn soft" data-x>${esc(t.cancel)}</button><button type="submit" class="btn primary">${esc(t.save)}</button></div></form></div>`;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
      modal.querySelector('form').onsubmit = e => {
        e.preventDefault();
        const amt = Number(modal.querySelector('[name="amt"]').value);
        if (!Number.isFinite(amt) || amt <= 0) return;
        item.saved = (Number(item.saved) || 0) + amt;
        save(); close(); show('goals'); notify(t.saved);
      };
      modal.querySelector('input').focus();
      return;
    }
    save(); show(key); notify(t.txRecorded);
  }

  function isDone(key, x) {
    if (key === 'installments') return Number(x.count) > 0 && Number(x.paid) >= Number(x.count);
    if (key === 'checks' || key === 'invoices') return x.status === 'paid';
    if (key === 'debts') return x.status === 'settled';
    return false;
  }

  function assetResult(x) {
    const t = T();
    const qty = Number(x.quantity) || 0, now = Number(x.price) || 0, buy = Number(x.initialPrice) || 0;
    const value = qty * now, gain = buy > 0 ? (now - buy) * qty : null, pct = buy > 0 ? (now / buy - 1) * 100 : null;
    return `<div class="asset-result"><div><span>${esc(t.curVal)}</span><strong>${fmtNum(value)}</strong></div><div><span>${esc(t.pnl)}</span><strong class="${gain === null ? '' : gain >= 0 ? 'positive' : 'negative'}">${gain === null ? esc(t.noBuyPrice) : (gain >= 0 ? '+' : '') + fmtNum(gain)}</strong></div><div><span>${esc(t.roi)}</span><strong class="${pct === null ? '' : pct >= 0 ? 'positive' : 'negative'}">${pct === null ? '—' : (pct >= 0 ? '+' : '') + fmtNum(pct) + '%'}</strong></div></div>`;
  }

  function recordsView(key) {
    const t = T();
    const allRows = arr(key);
    const q = searchQ.trim().toLowerCase();
    const catNameOf = id => {
      const c = (ctx.data.categories || []).find(x => x.id === id);
      return c ? (ctx.catName ? ctx.catName(c) : c.name) : t.catDeleted;
    };
    const accNameOf = id => arr('accounts').find(a => a.id === id)?.name || t.generalAcc;
    const conNameOf = id => arr('contacts').find(c => c.id === id)?.name || '—';

    if (!allRows.length) return `<div class="finance-empty"><span>◇</span><b>${esc(t.emptyTitle)}</b><p>${esc(t.emptySub)}</p></div>`;

    let rows = allRows.filter(x => {
      const title = (key === 'budgets' ? catNameOf(x.categoryId) : key === 'invoices' ? `${x.number || ''} ${conNameOf(x.contactId)}` : (x.title || x.name || '')).toLowerCase();
      if (q && !title.includes(q)) return false;
      if (statusFilter === 'open' && isDone(key, x)) return false;
      if (statusFilter === 'done' && !isDone(key, x)) return false;
      return true;
    });

    if (['installments', 'checks', 'debts'].includes(key)) {
      rows = rows.slice().sort((a, b) => Number(isDone(key, a)) - Number(isDone(key, b)) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
    } else if (key === 'recurring') {
      rows = rows.slice().sort((a, b) => String(a.nextDate || '9999').localeCompare(String(b.nextDate || '9999')));
    } else if (key === 'invoices') {
      rows = rows.slice().sort((a, b) => Number(isDone(key, a)) - Number(isDone(key, b)) || String(b.date || '').localeCompare(String(a.date || '')));
    }

    if (!rows.length) return `<div class="finance-empty"><span>◇</span><b>${esc(t.noMatch)}</b></div>`;

    const cards = rows.map(x => {
      if (key === 'accounts') {
        const curBal = accountBalance(x);
        const kindTxt = x.kind === 'cash' ? t.accCash : x.kind === 'bank' ? t.accBank : t.accOther;
        return `<article class="finance-record"><div class="finance-record-head"><div><h4>${esc(x.name)}</h4><small>${esc(kindTxt)}</small></div><span class="finance-record-icon">🏦</span></div><div class="finance-record-details"><div><span>${esc(t.curBalance)}</span><b class="${curBal >= 0 ? 'positive' : 'negative'}">${fmtNum(curBal)}</b></div><div><span>${esc(t.initBalance)}</span><b>${fmtNum(x.balance || 0)}</b></div></div><div class="finance-record-actions"><button class="btn soft" data-edit="${esc(x.id)}">${esc(t.edit)}</button><button class="btn danger" data-del="${esc(x.id)}">${esc(t.del)}</button></div></article>`;
      }
      if (key === 'contacts') {
        const txs = (ctx.data.transactions || []).filter(tx => tx.contactId === x.id);
        const inc = txs.filter(tx => tx.type === 'income').reduce((s, tx) => s + Number(tx.amount), 0);
        const exp = txs.filter(tx => tx.type === 'expense').reduce((s, tx) => s + Number(tx.amount), 0);
        const roleTxt = x.role === 'customer' ? t.roleCust : x.role === 'supplier' ? t.roleSup : t.roleOther;
        return `<article class="finance-record"><div class="finance-record-head"><div><h4>${esc(x.name)}</h4><small>${esc(roleTxt)}${x.phone ? ` · ${esc(x.phone)}` : ''}</small></div><span class="finance-record-icon">👤</span></div><div class="finance-record-details"><div><span>${esc(t.received)}</span><b>${fmtNum(inc)}</b></div><div><span>${esc(t.paidOut)}</span><b>${fmtNum(exp)}</b></div><div><span>${esc(t.netLedger)}</span><b>${fmtNum(inc - exp)}</b></div></div><div class="finance-record-actions"><button class="btn primary" data-ledger="${esc(x.id)}">${esc(t.ledgerBtn)}</button><button class="btn soft" data-edit="${esc(x.id)}">${esc(t.edit)}</button><button class="btn danger" data-del="${esc(x.id)}">${esc(t.del)}</button></div></article>`;
      }
      if (key === 'products') {
        const low = Number(x.minStock) > 0 && Number(x.stock) <= Number(x.minStock);
        return `<article class="finance-record"><div class="finance-record-head"><div><h4>${esc(x.name)}</h4><small>${x.sku ? `SKU: ${esc(x.sku)}` : esc(t.tabs.products)}${low ? ` · <span style="color:var(--danger,#ff5d7a)">${esc(t.lowStock)}</span>` : ''}</small></div><span class="finance-record-icon">📦</span></div><div class="finance-record-details"><div><span>${esc(t.fields.price)}</span><b>${fmtNum(x.price)}</b></div><div><span>${esc(t.fields.stock)}</span><b class="${low ? 'negative' : ''}">${fmtNum(x.stock)} ${esc(x.unit || '')}</b></div></div><div class="finance-record-actions"><button class="btn soft" data-edit="${esc(x.id)}">${esc(t.edit)}</button><button class="btn danger" data-del="${esc(x.id)}">${esc(t.del)}</button></div></article>`;
      }
      if (key === 'invoices') {
        const total = window.DoDoTaCore.calcInvoiceTotal(x.items || [], x.discount, x.taxRate);
        return `<article class="finance-record"><div class="finance-record-head"><div><h4>${esc(x.number)} · ${esc(conNameOf(x.contactId))}</h4><small>${esc(fmtDate(x.date))}</small></div><span class="finance-record-icon">🧾</span></div><div class="finance-record-details"><div><span>${esc(t.invTotal)}</span><b>${fmtNum(total)}</b></div><div><span>${esc(t.fields.status)}</span><b>${esc(x.status === 'paid' ? t.stPaid : t.stUnpaid)}</b></div></div><div class="finance-record-actions">${x.status !== 'paid' ? `<button class="btn primary" data-act="${esc(x.id)}">${esc(t.payInv)}</button>` : ''}<button class="btn soft" data-print="${esc(x.id)}">${esc(t.printInv)}</button><button class="btn soft" data-edit="${esc(x.id)}">${esc(t.edit)}</button><button class="btn danger" data-del="${esc(x.id)}">${esc(t.del)}</button></div></article>`;
      }

      const title = key === 'budgets' ? catNameOf(x.categoryId) : x.title;
      const details = fieldOrder[key].filter(f => !['title', 'categoryId'].includes(f)).map(f => {
        const l = t.fields[f] || f;
        let val = x[f] ?? '—';
        if (dateFields.includes(f)) val = fmtDate(x[f]);
        else if (f === 'kind') val = x[f] === 'in' ? t.kindIn : x[f] === 'out' ? t.kindOut : x[f] === 'receivable' ? t.kindRec : t.kindPay;
        else if (f === 'type') val = x[f] === 'income' ? t.txInc : t.txExp;
        else if (f === 'freq') val = x[f] === 'weekly' ? t.freqWeek : x[f] === 'yearly' ? t.freqYear : t.freqMonth;
        else if (f === 'accountId') val = accNameOf(x[f]);
        else if (f === 'status') val = x[f] === 'open' ? t.stOpen : x[f] === 'paid' ? t.stPaid : t.stSettled;
        else if (numericFields.includes(f)) val = fmtNum(x[f]);
        return `<div><span>${esc(l)}</span><b>${esc(val)}</b></div>`;
      }).join('');

      let extra = '';
      if (key === 'assets') extra = assetResult(x);
      if (key === 'budgets') {
        const monthList = ctx.monthTx ? ctx.monthTx() : (ctx.data.transactions || []);
        const spent = monthList.filter(tx => tx.type === 'expense' && tx.categoryId === x.categoryId).reduce((s, tx) => s + Number(tx.amount), 0);
        const limit = Number(x.limit) || 0, p = limit ? Math.min(100, spent / limit * 100) : 0;
        extra = `<div class="budget-progress"><div><span>${esc(t.spentMonth)}</span><b>${fmtNum(spent)} / ${fmtNum(limit)}</b></div><div class="progress-track"><i style="width:${p}%"></i></div><small>${fmtNum(limit - spent)} ${esc(t.remaining)}</small></div>`;
      }

      if (key === 'goals') {
        const target = Number(x.target) || 0, cur = Number(x.saved) || 0;
        const p = target ? Math.min(100, (cur / target) * 100) : 0;
        extra = `<div class="budget-progress"><div><span>${esc(t.fields.saved)}</span><b>${fmtNum(cur)} / ${fmtNum(target)} (${fmtNum(Math.round(p))}%)</b></div><div class="progress-track"><i style="width:${p}%"></i></div><small>${fmtNum(Math.max(0, target - cur))} ${esc(t.goalRem)}</small></div>`;
      }

      let actionBtn = '';
      if (key === 'installments' && !isDone(key, x)) actionBtn = `<button class="btn primary" data-act="${esc(x.id)}">${esc(t.payInst)}</button>`;
      if (key === 'checks' && !isDone(key, x)) actionBtn = `<button class="btn primary" data-act="${esc(x.id)}">${esc(t.markPaid)}</button>`;
      if (key === 'debts' && !isDone(key, x)) actionBtn = `<button class="btn primary" data-act="${esc(x.id)}">${esc(t.settleDebt)}</button>`;
      if (key === 'recurring') actionBtn = `<button class="btn primary" data-act="${esc(x.id)}">${esc(t.runRec)}</button>`;
      if (key === 'goals') actionBtn = `<button class="btn primary" data-act="${esc(x.id)}">${esc(t.goalDep)}</button>`;

      const icon = key === 'assets' ? '◇' : key === 'budgets' ? '◫' : key === 'checks' ? '▤' : key === 'debts' ? '⇄' : key === 'recurring' ? '↻' : key === 'goals' ? '🎯' : '◷';
      return `<article class="finance-record"><div class="finance-record-head"><div><h4>${esc(title || t.untitled)}</h4><small>${esc(t.tabs[key])}</small></div><span class="finance-record-icon">${icon}</span></div><div class="finance-record-details">${details}</div>${extra}<div class="finance-record-actions">${actionBtn}<button class="btn soft" data-edit="${esc(x.id)}">${esc(t.edit)}</button><button class="btn danger" data-del="${esc(x.id)}">${esc(t.del)}</button></div></article>`;
    }).join('');

    let transfersHtml = '';
    if (key === 'accounts' && arr('transfers').length) {
      const trs = arr('transfers').slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 10);
      transfersHtml = `<div style="margin-top:20px"><h4 style="margin-bottom:8px">${esc(t.transfersTitle)}</h4><div class="table-wrap"><table class="table"><thead><tr><th>${esc(t.fields.date)}</th><th>${esc(t.fields.fromId)}</th><th>${esc(t.fields.toId)}</th><th>${esc(t.fields.amount)}</th><th></th></tr></thead><tbody>${trs.map(tr => `<tr><td>${esc(fmtDate(tr.date))}</td><td>${esc(accNameOf(tr.fromId))}</td><td>${esc(accNameOf(tr.toId))}</td><td>${fmtNum(tr.amount)}</td><td><button class="btn danger" data-deltr="${esc(tr.id)}">${esc(t.del)}</button></td></tr>`).join('')}</tbody></table></div></div>`;
    }

    return `<div class="finance-record-grid">${cards}</div>${transfersHtml}`;
  }

  function reminders() {
    const t = T();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const all = [
      ...arr('installments').filter(x => !isDone('installments', x)).map(x => ({ ...x, kindLabel: t.tabs.installments })),
      ...arr('checks').filter(x => x.status !== 'paid').map(x => ({ ...x, kindLabel: t.tabs.checks })),
      ...arr('debts').filter(x => x.status !== 'settled').map(x => ({ ...x, kindLabel: t.tabs.debts })),
    ];
    return all.filter(x => x.due).map(x => {
      const d = new Date(x.due + 'T00:00:00'), days = Math.round((d - today) / 86400000);
      return { ...x, days };
    }).filter(x => x.days >= 0 && x.days <= 30).sort((a, b) => a.days - b.days);
  }

  function openLoanCalcModal() {
    const isFa = ctx.lang === 'fa';
    const Core = window.DoDoTaCore;
    const m = document.createElement('div');
    m.className = 'overlay open';
    m.style.zIndex = '1100';
    m.innerHTML = `<div class="modal small-modal">
      <div class="modal-head"><h3>${isFa ? 'ماشین‌حساب وام و اقساط' : 'Loan & Installment Calculator'}</h3><button class="icon-btn" data-x>×</button></div>
      <div class="form-grid" style="display:grid;gap:10px;margin-top:8px">
        <label>${isFa ? 'عنوان وام (اختیاری)' : 'Loan Title (optional)'}<input id="lcTitle" type="text" placeholder="${isFa ? 'مثلاً وام خودرو' : 'e.g. Car Loan'}" /></label>
        <label>${isFa ? 'مبلغ اصل وام' : 'Principal Amount'}<input id="lcPrincipal" type="number" min="0" value="100000000" /></label>
        <label>${isFa ? 'نرخ سود سالانه (٪)' : 'Annual Interest Rate (%)'}<input id="lcRate" type="number" min="0" step="0.5" value="23" /></label>
        <label>${isFa ? 'مدت بازپرداخت (ماه)' : 'Duration (months)'}<input id="lcMonths" type="number" min="1" max="360" value="12" /></label>
      </div>
      <div id="lcResult" class="card" style="margin-top:12px;padding:12px;background:var(--surface-2);border-radius:12px"></div>
      <div class="modal-foot" style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
        <button type="button" class="btn soft" data-x>${esc(T().cancel)}</button>
        <button type="button" class="btn primary" id="lcSave">${isFa ? 'ذخیره در اقساط' : 'Save as Installment'}</button>
      </div>
    </div>`;
    document.body.appendChild(m);
    const close = () => m.remove();
    m.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
    m.addEventListener('mousedown', e => { if (e.target === m) close(); });

    const calc = () => {
      const p = Number(m.querySelector('#lcPrincipal').value) || 0;
      const r = Number(m.querySelector('#lcRate').value) || 0;
      const n = Math.max(1, Math.round(Number(m.querySelector('#lcMonths').value) || 1));
      const res = Core.calcLoanSchedule(p, r, n);
      m.querySelector('#lcResult').innerHTML = isFa
        ? `<div style="display:grid;gap:6px;font-size:13px"><div>قسط ماهانه: <b>${fmtNum(res.monthly)}</b></div><div>مجموع بازپرداخت: <b>${fmtNum(res.totalPayment)}</b></div><div>کل سود: <b class="down">${fmtNum(res.totalInterest)}</b></div></div>`
        : `<div style="display:grid;gap:6px;font-size:13px"><div>Monthly Payment: <b>${fmtNum(res.monthly)}</b></div><div>Total Payment: <b>${fmtNum(res.totalPayment)}</b></div><div>Total Interest: <b class="down">${fmtNum(res.totalInterest)}</b></div></div>`;
      return { res, n };
    };
    ['#lcPrincipal', '#lcRate', '#lcMonths'].forEach(sel => m.querySelector(sel).addEventListener('input', calc));
    calc();

    m.querySelector('#lcSave').onclick = () => {
      const { res, n } = calc();
      if (!res.totalPayment) return ctx.toast(T().badNum, { error: true });
      const title = m.querySelector('#lcTitle').value.trim() || (isFa ? 'وام جدید' : 'New Loan');
      const d = new Date(); d.setMonth(d.getMonth() + 1);
      const due = d.toISOString().slice(0, 10);
      arr('installments').push({ id: uid(), title, total: res.totalPayment, count: n, paid: 0, due });
      ctx.persist();
      close();
      show('installments');
      ctx.toast(T().saved);
    };
  }

  function renderOverview() {
    const el = $('#financeOverview'); if (!el) return;
    const t = T();
    const totalAcc = arr('accounts').reduce((s, a) => s + accountBalance(a), 0);
    const assets = arr('assets').reduce((s, x) => s + Number(x.quantity || 0) * Number(x.price || 0), 0);
    const open = arr('checks').filter(x => x.status !== 'paid').length + arr('debts').filter(x => x.status !== 'settled').length;
    const netWorth = window.DoDoTaCore?.calcNetWorth ? window.DoDoTaCore.calcNetWorth(ctx.data) : (totalAcc + assets);
    const stats = [
      [t.statLabels[0], fmtNum(totalAcc)],
      [t.statLabels[1], fmtNum(arr('installments').filter(x => !isDone('installments', x)).length)],
      [t.statLabels[2], fmtNum(open)],
      [t.statLabels[3], fmtNum(assets)],
      [t.netWorthLabel, fmtNum(netWorth)],
    ];
    el.innerHTML = stats.map(([a, b]) => `<div class="finance-stat"><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`).join('');
  }

  function show(key) {
    active = key;
    const t = T();
    $('#financeTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.tab === key));
    const panel = $('#financePanel');
    const hint = t.hints[key] || t.hints.default;
    const showStatusFilter = ['installments', 'checks', 'debts', 'invoices'].includes(key);
    const filterHtml = `<div class="finance-toolbar" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
      <input id="finSearch" type="search" value="${esc(searchQ)}" placeholder="${esc(t.searchPh)}" style="flex:1;min-width:180px;padding:8px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface-2);color:var(--text)" />
      ${showStatusFilter ? `<div class="seg" id="finStatusFilter">
        <button data-st="all" class="${statusFilter === 'all' ? 'on' : ''}">${esc(t.fAll)}</button>
        <button data-st="open" class="${statusFilter === 'open' ? 'on' : ''}">${esc(t.fOpen)}</button>
        <button data-st="done" class="${statusFilter === 'done' ? 'on' : ''}">${esc(t.fDone)}</button>
      </div>` : ''}
    </div>`;

    panel.innerHTML = `<div class="finance-panel-head"><div><h3>${esc(t.tabs[key])}</h3><p class="muted">${esc(hint)}</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${key === 'accounts' ? `<button class="btn soft" id="financeTransfer">${esc(t.transferBtn)}</button>` : ''}${key === 'installments' ? `<button class="btn soft" id="financeLoanCalc">${esc(t.loanCalcBtn)}</button>` : ''}<button class="btn primary" id="financeAdd">${esc(t.addBtn)}</button></div></div>${filterHtml}<div id="finRecords">${recordsView(key)}</div>`;
    $('#financeAdd').onclick = () => add(key);
    $('#financeTransfer')?.addEventListener('click', openTransferModal);
    $('#financeLoanCalc')?.addEventListener('click', openLoanCalcModal);
    $('#finSearch').oninput = e => { searchQ = e.target.value; $('#finRecords').innerHTML = recordsView(key); bindRecordButtons(key); };
    $('#finStatusFilter')?.querySelectorAll('button').forEach(b => b.onclick = () => { statusFilter = b.dataset.st; show(key); });
    bindRecordButtons(key);
    renderOverview();
  }

  function bindRecordButtons(key) {
    const panel = $('#financePanel');
    panel.querySelectorAll('[data-act]').forEach(b => b.onclick = () => recordAction(key, b.dataset.act));
    panel.querySelectorAll('[data-ledger]').forEach(b => b.onclick = () => showLedgerModal(b.dataset.ledger));
    panel.querySelectorAll('[data-print]').forEach(b => b.onclick = () => printInvoice(b.dataset.print));
    panel.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => edit(key, b.dataset.edit));
    panel.querySelectorAll('[data-del]').forEach(b => b.onclick = () => remove(key, b.dataset.del));
    panel.querySelectorAll('[data-deltr]').forEach(b => b.onclick = () => remove('transfers', b.dataset.deltr));
  }

  const isWindows = /Windows/i.test(navigator.userAgent);
  async function initWindowsHello() {
    const button = $('#financeHelloUnlock'); if (!button || !isWindows) return;
    try {
      if (await invoke('windows_hello_available')) {
        button.style.display = 'inline-flex';
        button.onclick = async () => {
          button.disabled = true; $('#financeHelloError').textContent = 'در انتظار تأیید Windows Hello…';
          try { if (await invoke('windows_hello_verify', { lang: lang() })) unlockSuccess(); else $('#financeHelloError').textContent = 'تأیید انجام نشد؛ با رمز ورود ادامه دهید.'; }
          catch (e) { $('#financeHelloError').textContent = 'Windows Hello در دسترس نیست.'; }
          finally { button.disabled = false; }
        };
      }
    } catch (e) {}
  }
  async function initBiometricUnlock() {
    const button = $('#financeBioUnlock'); if (!button) return;
    try {
      const available = await invoke('biometric_available');
      if (available && ctx.data.settings.biometricEnabled) {
        button.style.display = 'inline-flex';
        button.onclick = async () => {
          button.disabled = true; $('#financeHelloError').textContent = 'در انتظار تأیید بیومتریک…';
          try { if (await invoke('biometric_verify', { lang: lang() })) unlockSuccess(); else $('#financeHelloError').textContent = 'تأیید انجام نشد؛ با رمز ادامه دهید.'; }
          catch (e) { $('#financeHelloError').textContent = 'بیومتریک ناموفق بود؛ با رمز ادامه دهید.'; }
          finally { button.disabled = false; }
        };
      }
    } catch (e) {}
  }
  function unlockSuccess() { $('#financeLockScreen').classList.remove('visible'); $('#financePinError').textContent = ''; $('#financeHelloError').textContent = ''; }
  async function verifyPin(pin) {
    const s = ctx.data.settings; if (!s.pinHash || !/^\d{4,12}$/.test(pin)) return false;
    const salt = new Uint8Array(s.pinSalt.split(',').map(Number));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
    return Array.from(new Uint8Array(bits)).join(',') === s.pinHash;
  }
  async function lock() {
    if (!ctx.data.settings.pinHash) { notify(T().setPinFirst, true); return; }
    $('#financeLockScreen').classList.add('visible'); $('#financePinInput').value = ''; $('#financePinInput').focus(); initBiometricUnlock();
  }
  async function unlock() {
    if (await verifyPin($('#financePinInput').value)) unlockSuccess();
    else { $('#financePinError').textContent = T().wrongPin; $('#financePinInput').value = ''; }
  }

  function compareVersions(a, b) {
    const x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number);
    for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
    return 0;
  }
  async function checkForUpdates() {
    const status = $('#updateStatus'), button = $('#checkUpdate');
    const en = lang() === 'en';
    if (button) button.disabled = true;
    if (status) status.textContent = en ? 'Checking latest release…' : 'در حال بررسی نسخه منتشرشده…';
    const openLink = url => {
      let link = $('#openLatestRelease');
      if (!link) {
        link = document.createElement('button');
        link.type = 'button'; link.id = 'openLatestRelease'; link.className = 'btn soft';
        status?.parentElement?.appendChild(link);
      }
      link.textContent = en ? 'Open Releases' : 'صفحه انتشارها / دانلود';
      link.onclick = () => {
        if (window.api?.openUrl) window.api.openUrl(url).catch(() => window.open(url, '_blank', 'noopener,noreferrer'));
        else window.open(url, '_blank', 'noopener,noreferrer');
      };
    };
    try {
      const response = await fetch('https://api.github.com/repos/nonnoqteh/DoDoTa/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const release = await response.json(), latest = String(release.tag_name || '').replace(/^v/, ''), current = '1.4.5';
      if (!/^\d+\.\d+\.\d+$/.test(latest)) throw new Error('Invalid version');
      const url = release.html_url || 'https://github.com/nonnoqteh/DoDoTa/releases/latest';
      if (compareVersions(latest, current) > 0) {
        if (status) status.textContent = en ? `New version ${latest} is available!` : `نسخه جدید ${latest} منتشر شده است.`;
        openLink(url);
      } else {
        if (status) status.textContent = en ? `Up to date (v${current}).` : `برنامه به‌روز است. نسخه فعلی: ${current}`;
        openLink(url);
      }
    } catch (e) {
      if (status) status.textContent = en ? `Update check failed (${e.message || 'network error'}).` : `بررسی به‌روزرسانی ناموفق بود (${e.message || 'خطای شبکه'}).`;
      openLink('https://github.com/nonnoqteh/DoDoTa/releases/latest');
    } finally { if (button) button.disabled = false; }
  }

  function localDay() { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); }
  async function sendReminder(item) {
    const api = tauri()?.notification;
    if (api) { const granted = await api.isPermissionGranted(); if (!granted) throw new Error('اجازه اعلان داده نشده است.'); api.sendNotification({ title: 'یادآوری دودوتا', body: `${item.kindLabel} · ${item.title} · ${fmtDate(item.due)}` }); return; }
    if ('Notification' in window && Notification.permission === 'granted') { new Notification('یادآوری دودوتا', { body: `${item.kindLabel} · ${item.title} · ${fmtDate(item.due)}` }); return; }
    throw new Error('اعلان سیستم در این دستگاه در دسترس نیست.');
  }
  async function notifyDueItems() {
    if (localStorage.getItem('dodota-reminders-enabled') !== '1' && localStorage.getItem('daftar-reminders-enabled') !== '1') return;
    const today = localDay();
    for (const item of reminders().filter(x => x.days <= 3)) {
      const key = 'dodota-notified:' + today + ':' + item.id; if (localStorage.getItem(key)) continue;
      try { await sendReminder(item); localStorage.setItem(key, '1'); } catch (e) { console.warn('DoDoTa reminder:', e); break; }
    }
  }
  async function enableNotifications() {
    const api = tauri()?.notification;
    try {
      if (api) { let granted = await api.isPermissionGranted(); if (!granted) granted = (await api.requestPermission()) === 'granted'; if (!granted) throw new Error('اجازه اعلان داده نشد.'); }
      else if ('Notification' in window) { const p = await Notification.requestPermission(); if (p !== 'granted') throw new Error('اجازه اعلان داده نشد.'); }
      else throw new Error('اعلان سیستم در این دستگاه پشتیبانی نمی‌شود.');
      localStorage.setItem('dodota-reminders-enabled', '1');
      $('#reminderStatus').textContent = 'یادآوری‌ها فعال هستند؛ اعلان سررسیدهای سه روز آینده نمایش داده می‌شود.';
      await notifyDueItems();
    } catch (e) { $('#reminderStatus').textContent = String(e.message || e); }
  }
  async function configureBiometric() {
    const status = $('#biometricStatus'); status.textContent = 'در حال بررسی حسگر…';
    try {
      const available = await invoke('biometric_available');
      if (!available) { status.textContent = 'حسگر بیومتریک در این دستگاه در دسترس نیست.'; return; }
      await invoke('biometric_verify', { lang: lang() }); ctx.data.settings.biometricEnabled = true; save();
      status.textContent = 'ورود بیومتریک فعال شد؛ رمز عددی همچنان به‌عنوان راه جایگزین باقی می‌ماند.';
      initBiometricUnlock();
    } catch (e) { status.textContent = 'فعال‌سازی بیومتریک لغو شد یا در دسترس نیست.'; }
  }

  function renderSettingsTools() {
    const t = T();
    const reminderHost = $('#settingsReminders');
    if (reminderHost) {
      const items = reminders();
      reminderHost.innerHTML = items.length
        ? items.map(x => `<div class="reminder-row"><div><b>${esc(x.title)}</b><small>${esc(x.kindLabel)} · ${esc(fmtDate(x.due))}</small></div><strong>${x.days === 0 ? esc(t.today) : esc(t.daysLeft(fmtNum(x.days)))}</strong></div>`).join('')
        : `<p class="muted">${esc(t.noDue)}</p>`;
    }
    const status = $('#reminderStatus');
    if (status && (localStorage.getItem('dodota-reminders-enabled') === '1' || localStorage.getItem('daftar-reminders-enabled') === '1')) status.textContent = 'یادآوری‌ها فعال هستند.';
  }

  function openPinModal() {
    const t = T();
    const modal = document.createElement('div'); modal.className = 'overlay open'; modal.style.zIndex = '1000';
    modal.innerHTML = `<div class="modal small-modal finance-editor"><div class="modal-head"><div><span class="finance-eyebrow">SECURITY</span><h3>${esc(t.pinSetBtn)}</h3></div><button class="icon-btn" data-x>×</button></div><form id="pinSetForm"><div class="field"><label>${esc(t.pinPh)} (4-12)</label><input id="pinSetInput" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="12" autocomplete="new-password" required /></div><p id="pinSetErr" class="muted small" style="color:var(--danger,#ff5d7a)"></p><div class="modal-foot"><button type="button" class="btn soft" data-x>${esc(t.cancel)}</button><button class="btn primary" type="submit">${esc(t.save)}</button></div></form></div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
    modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
    modal.querySelector('#pinSetForm').onsubmit = async e => {
      e.preventDefault();
      const raw = modal.querySelector('#pinSetInput').value.trim();
      const pin = raw.replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
      if (!/^\d{4,12}$/.test(pin)) { modal.querySelector('#pinSetErr').textContent = lang() === 'en' ? 'PIN must be 4 to 12 digits.' : 'رمز باید ۴ تا ۱۲ رقم باشد.'; return; }
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
      ctx.data.settings.pinSalt = Array.from(salt).join(',');
      ctx.data.settings.pinHash = Array.from(new Uint8Array(bits)).join(',');
      save(); close(); notify(t.saved);
    };
    modal.querySelector('#pinSetInput')?.focus();
  }

  function mountSettingsTools() {
    const host = $('#financeSettingsTools'); if (!host || host.dataset.ready) return; host.dataset.ready = '1';
    const t = T();
    host.innerHTML = `<div class="card settings-tool-card"><div class="card-head"><div><h3 id="secTitle">${esc(t.secTitle)}</h3><p class="muted small" id="secSub">${esc(t.secSub)}</p></div><span class="settings-tool-icon">⌑</span></div><div class="settings-tool-actions"><button class="btn primary" id="pinSet">${esc(t.pinSetBtn)}</button><button class="btn soft" id="pinLock">${esc(t.pinLockBtn)}</button><button class="btn danger" id="pinRemove">${esc(t.pinRemoveBtn)}</button><button class="btn soft" id="biometricEnable">${esc(t.bioEnableBtn)}</button><button class="btn soft" id="biometricDisable">${esc(t.bioDisableBtn)}</button></div><p class="muted small" id="biometricStatus"></p><div id="windowsHelloSettings"></div></div><div class="card settings-tool-card"><div class="card-head"><div><h3 id="remTitle">${esc(t.remTitle)}</h3><p class="muted small" id="remSub">${esc(t.remSub)}</p></div><span class="settings-tool-icon">◷</span></div><div id="settingsReminders"></div><div class="settings-tool-actions"><button class="btn primary" id="notifyEnable">${esc(t.notifyBtn)}</button></div><p class="muted small" id="reminderStatus"></p></div><div class="card settings-tool-card"><div class="card-head"><div><h3 id="updTitle">${esc(t.updTitle)}</h3><p class="muted small" id="updSub">${esc(t.updSub)}</p></div><span class="settings-tool-icon">↻</span></div><p class="muted small" id="updateStatus">${esc(t.updHint)}</p><div class="settings-tool-actions"><button class="btn primary" id="checkUpdate">${esc(t.updBtn)}</button></div></div>`;
    setupWindowsHelloSettings();
    $('#pinSet').onclick = openPinModal;
    $('#pinLock').onclick = () => lock();
    $('#pinRemove').onclick = async () => {
      if (!ctx.data.settings.pinHash) return notify('رمزی تنظیم نشده است.', true);
      if (await askConfirm(t.pinRemoveBtn, 'رمز برنامه حذف شود؟', t.pinRemoveBtn)) {
        delete ctx.data.settings.pinHash; delete ctx.data.settings.pinSalt; ctx.data.settings.biometricEnabled = false;
        save(); notify('رمز و ورود بیومتریک حذف شدند.');
      }
    };
    $('#biometricEnable').onclick = configureBiometric;
    $('#biometricDisable').onclick = () => { ctx.data.settings.biometricEnabled = false; save(); $('#biometricStatus').textContent = 'ورود بیومتریک غیرفعال شد.'; };
    $('#notifyEnable').onclick = enableNotifications;
    $('#checkUpdate').onclick = checkForUpdates;
    renderSettingsTools();
  }

  async function setupWindowsHelloSettings() {
    const host = $('#windowsHelloSettings'); if (!host || !isWindows) return;
    try {
      const available = await invoke('windows_hello_available');
      host.innerHTML = available
        ? '<p class="muted small">Windows Hello روی این دستگاه آماده است.</p><button class="btn soft" id="helloTest">آزمایش Windows Hello</button><p class="muted small" id="helloTestStatus"></p>'
        : '<p class="muted small">Windows Hello در این دستگاه در دسترس نیست.</p>';
      $('#helloTest')?.addEventListener('click', async () => {
        const s = $('#helloTestStatus'); s.textContent = 'در انتظار تأیید…';
        try { s.textContent = (await invoke('windows_hello_verify', { lang: lang() })) ? 'تأیید موفق بود.' : 'تأیید لغو شد.'; }
        catch (e) { s.textContent = 'خطا در اجرای Windows Hello.'; }
      });
    } catch (e) { host.innerHTML = '<p class="muted small">امکان بررسی Windows Hello وجود ندارد.</p>'; }
  }

  function render() {
    syncChromeText();
    renderOverview();
    if (ctx.view === 'settings') { renderSettingsTools(); return; }
    show(active); notifyDueItems();
  }

  function init(context) {
    ctx = context; mount(); mountSettingsTools(); renderOverview(); notifyDueItems();
    if (ctx.data?.settings?.pinHash) lock();
    if (!reminderTimer) reminderTimer = setInterval(notifyDueItems, 30 * 60 * 1000);
  }

  window.DoDoTaFinance = { init, render };
})();
