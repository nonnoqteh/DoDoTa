/* DoDoTa — renderer */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const api = window.api || { // browser fallback (for previewing outside the app)
    load: async () => JSON.parse(localStorage.getItem('dodota') || localStorage.getItem('daftar') || 'null'),
    save: async d => localStorage.setItem('dodota', JSON.stringify(d)),
    exportFile: async ({ content, defaultName }) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([content])); a.download = defaultName; a.click();
      return { ok: true, filePath: defaultName };
    },
    importFile: () => new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.csv';
      i.onchange = async () => { const f = i.files[0]; if (!f) return res({ ok: false }); res({ ok: true, name: f.name, ext: '.' + f.name.split('.').pop().toLowerCase(), content: await f.text() }); };
      i.click();
    }),
    openDataFolder: async () => {},
  };

  // ---------- language ----------
  let lang = 'fa';
  const t = (key, ...args) => {
    const v = (I18N[lang] && I18N[lang][key]) ?? I18N.fa[key] ?? key;
    return typeof v === 'function' ? v(...args) : v;
  };
  const isFa = () => lang === 'fa';

  // ---------- helpers ----------
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const faDigits = s => String(s).replace(/\d/g, d => FA[d]);
  const dg = s => (isFa() ? faDigits(s) : String(s));          // digits in the current language
  const toEn = s => String(s).replace(/[۰-۹]/g, c => FA.indexOf(c)).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  const locale = () => (isFa() ? 'fa-IR' : 'en-US');
  const roundTo = (n, d) => Math.round(n * 10 ** d) / 10 ** d;
  // amounts: whole numbers for toman/rial/yen..., cents only when there are cents
  const decs = () => curInfo().dec;
  const fmtNum = (n, d = decs()) => {
    const r = roundTo(n, d);
    return new Intl.NumberFormat(locale(), { minimumFractionDigits: d && !Number.isInteger(r) ? d : 0, maximumFractionDigits: d }).format(r);
  };
  const num = n => fmtNum(n);
  const pct = n => dg(n) + t('pct');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // ---------- currencies ----------
  // toman/rial are shown as words after the number; ISO currencies use the locale's symbol and placement
  const CURRENCIES = {
    local: [['toman', 0], ['rial', 0]],
    world: [['USD', 2], ['EUR', 2], ['GBP', 2], ['AED', 2], ['TRY', 2], ['CAD', 2], ['AUD', 2], ['CHF', 2], ['SEK', 2], ['NOK', 2],
      ['DKK', 2], ['JPY', 0], ['CNY', 2], ['INR', 2], ['RUB', 2], ['SAR', 2], ['QAR', 2], ['KWD', 3], ['IQD', 0], ['AFN', 2], ['AMD', 2], ['GEL', 2]],
  };
  const CUR_DEC = Object.fromEntries([...CURRENCIES.local, ...CURRENCIES.world]);
  function curInfo() {
    const s = state.data.settings, c = s.currency;
    if (c === 'custom') return { code: c, dec: 2, label: s.currencyLabel || '' };
    if (c === 'toman' || c === 'rial') return { code: c, dec: 0, label: t('cur.' + c) };
    if (isIso(c)) {
      let label = c;
      try { label = new Intl.NumberFormat(locale(), { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find(p => p.type === 'currency').value; } catch (e) { /* unknown code */ }
      return { code: c, dec: CUR_DEC[c] ?? 2, label };
    }
    return { code: '', dec: 0, label: '' };
  }
  const curName = c => {
    if (c === 'toman' || c === 'rial' || c === 'custom') return t('cur.' + c);
    if (!c) return t('cur.none');
    try { return `${new Intl.DisplayNames([locale()], { type: 'currency' }).of(c)} (${c})`; } catch (e) { return c; }
  };
  const unit = () => curInfo().label;
  function moneyParts(n) {
    const ci = curInfo();
    if (isIso(ci.code)) {
      try {
        const r = roundTo(n, ci.dec);
        return new Intl.NumberFormat(locale(), { style: 'currency', currency: ci.code, currencyDisplay: 'narrowSymbol', minimumFractionDigits: ci.dec && !Number.isInteger(r) ? ci.dec : 0, maximumFractionDigits: ci.dec }).formatToParts(r);
      } catch (e) { /* fall through */ }
    }
    const parts = [{ type: 'number', value: num(n) }];
    if (ci.label) parts.push({ type: 'literal', value: ' ' }, { type: 'currency', value: ci.label });
    return parts;
  }
  const money = (n, withUnit = true) => (withUnit ? moneyParts(n).map(p => p.value).join('') : num(n));
  const moneyHTML = n => moneyParts(n).map(p => (p.type === 'currency' ? `<small>${esc(p.value)}</small>` : esc(p.value))).join('');
  function fillCurrencySelect(sel, value) {
    const opt = c => `<option value="${c}" ${c === value ? 'selected' : ''}>${esc(curName(c))}</option>`;
    sel.innerHTML = `<optgroup label="${esc(t('cur.groupLocal'))}">${CURRENCIES.local.map(([c]) => opt(c)).join('')}</optgroup>`
      + `<optgroup label="${esc(t('cur.groupWorld'))}">${CURRENCIES.world.map(([c]) => opt(c)).join('')}</optgroup>`
      + `<optgroup label="—">${opt('custom')}${opt('')}</optgroup>`;
  }
  function bindCurrencyPicker(selId, inputId, onChange) {
    const sel = $(selId), inp = $(inputId);
    const sync = () => {
      const s = state.data.settings;
      fillCurrencySelect(sel, s.currency);
      inp.classList.toggle('show', s.currency === 'custom');
      inp.value = s.currencyLabel || '';
    };
    sel.onchange = () => {
      const previous = state.data.settings.currency;
      const next = sel.value;
      if (previous !== next && ['toman', 'rial'].includes(previous) && ['toman', 'rial'].includes(next)) {
        const factor = previous === 'rial' ? 0.1 : 10;
        const round2 = v => Math.round(v * factor * 100) / 100;
        const monetaryKeys = new Set(['amount', 'total', 'limit', 'price', 'initialPrice', 'balance', 'target', 'saved']);
        for (const key of ['transactions', 'installments', 'budgets', 'checks', 'debts', 'assets', 'accounts', 'transfers', 'recurring', 'products', 'templates', 'goals']) {
          for (const row of (state.data[key] || [])) {
            for (const field of monetaryKeys) {
              if (typeof row[field] === 'number' && Number.isFinite(row[field])) row[field] = round2(row[field]);
            }
          }
        }
        for (const inv of (state.data.invoices || [])) {
          if (typeof inv.discount === 'number' && Number.isFinite(inv.discount)) inv.discount = round2(inv.discount);
          for (const it of (inv.items || [])) {
            if (typeof it.price === 'number' && Number.isFinite(it.price)) it.price = round2(it.price);
          }
        }
        if (typeof state.data.settings.openingBalance === 'number' && Number.isFinite(state.data.settings.openingBalance)) {
          state.data.settings.openingBalance = round2(state.data.settings.openingBalance);
        }
        toast(next === 'toman' ? 'همه مبالغ از ریال به تومان تبدیل شدند.' : 'همه مبالغ از تومان به ریال تبدیل شدند.');
      }
      state.data.settings.currency = next;
      inp.classList.toggle('show', next === 'custom');
      if (next === 'custom') inp.focus();
      onChange();
    };
    inp.oninput = () => { state.data.settings.currencyLabel = cleanLabel(inp.value); onChange(); };
    return sync;
  }
  const compact = n => {
    const a = Math.abs(n);
    if (isFa()) {
      if (a >= 1e9) return dg(+(n / 1e9).toFixed(1)) + ' میلیارد';
      if (a >= 1e6) return dg(+(n / 1e6).toFixed(1)) + ' م';
      if (a >= 1e3) return dg(+(n / 1e3).toFixed(0)) + ' هـ';
      return dg(Math.round(n));
    }
    if (a >= 1e9) return +(n / 1e9).toFixed(1) + 'B';
    if (a >= 1e6) return +(n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return +(n / 1e3).toFixed(0) + 'K';
    return String(Math.round(n));
  };
  // dates
  const monthYear = (y, m) => t('monthYear', Cal.monthName(m), dg(y));
  const dateLong = iso => { const p = Cal.split(iso); return t('dateLong', Cal.weekdayName(iso), dg(p.d), Cal.monthName(p.m), dg(p.y)); };
  const dateMid = iso => { const p = Cal.split(iso); return t('dateMid', dg(p.d), Cal.monthName(p.m), dg(p.y)); };
  const shortDate = iso => dg(Cal.format(iso));

  function wordsFa(n) {
    const ones = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
    const teens = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
    const tens = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
    const hundreds = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
    const scales = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد'];
    const three = x => {
      const p = [];
      const h = Math.floor(x / 100), r = x % 100;
      if (h) p.push(hundreds[h]);
      if (r >= 10 && r < 20) p.push(teens[r - 10]);
      else { if (Math.floor(r / 10)) p.push(tens[Math.floor(r / 10)]); if (r % 10) p.push(ones[r % 10]); }
      return p.join(' و ');
    };
    const parts = []; let i = 0;
    while (n > 0 && i < scales.length) {
      const c = n % 1000;
      if (c) parts.unshift(three(c) + (scales[i] ? ' ' + scales[i] : ''));
      n = Math.floor(n / 1000); i++;
    }
    return parts.join(' و ');
  }
  function wordsEn(n) {
    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const scales = ['', 'thousand', 'million', 'billion', 'trillion'];
    const three = x => {
      const p = [];
      const h = Math.floor(x / 100), r = x % 100;
      if (h) p.push(ones[h] + ' hundred');
      if (r) p.push(r < 20 ? ones[r] : tens[Math.floor(r / 10)] + (r % 10 ? '-' + ones[r % 10] : ''));
      return p.join(' ');
    };
    const parts = []; let i = 0;
    while (n > 0 && i < scales.length) {
      const c = n % 1000;
      if (c) parts.unshift(three(c) + (scales[i] ? ' ' + scales[i] : ''));
      n = Math.floor(n / 1000); i++;
    }
    return parts.join(' ');
  }
  const words = n => { n = Math.floor(n); return n ? (isFa() ? wordsFa(n) : wordsEn(n)) : ''; };

  // ---------- default data ----------
  const PALETTE = ['#ff5d7a', '#ff8a4c', '#ffb547', '#f5d547', '#9be15d', '#2fd189', '#1ec8b0', '#2ec5e8', '#5b9dff', '#7c6cff', '#b26cff', '#ef6cd5', '#a3a9b8'];
  const EMOJIS = ['🛒', '🍔', '☕', '🚕', '⛽', '🚗', '💡', '🏠', '💊', '👕', '🎬', '📚', '📱', '🎁', '💳', '✈️', '🏋️', '🐾', '👶', '💇', '🔧', '🧾', '🎮', '🍎', '🏦', '💼', '💻', '📈', '🛍️', '💰', '🪙', '🏆', '🤝', '🎓', '🧹', '🚌', '🍕', '🎵', '❤️', '✨'];
  const DEFAULTS = [
    ['groceries', 'expense', '🛒', '#2fd189'], ['dining', 'expense', '🍔', '#ff8a4c'], ['transport', 'expense', '🚕', '#f5d547'],
    ['car', 'expense', '⛽', '#ffb547'], ['bills', 'expense', '💡', '#2ec5e8'], ['housing', 'expense', '🏠', '#5b9dff'],
    ['health', 'expense', '💊', '#ff5d7a'], ['clothing', 'expense', '👕', '#ef6cd5'], ['fun', 'expense', '🎬', '#b26cff'],
    ['education', 'expense', '📚', '#1ec8b0'], ['phone', 'expense', '📱', '#7c6cff'], ['loans', 'expense', '💳', '#9be15d'],
    ['gift', 'expense', '🎁', '#ff8a4c'], ['other', 'expense', '✨', '#a3a9b8'],
    ['salary', 'income', '💼', '#2fd189'], ['freelance', 'income', '💻', '#5b9dff'], ['sales', 'income', '🛍️', '#ffb547'],
    ['invest', 'income', '📈', '#7c6cff'], ['gift', 'income', '🎁', '#ef6cd5'], ['other', 'income', '✨', '#a3a9b8'],
  ];
  const systemLang = () => ((navigator.languages || [navigator.language || '']).some(l => /^fa\b|^fa-/i.test(l)) ? 'fa' : 'en');
  const defaultData = () => ({
    version: 1,
    settings: (() => { const l = systemLang(); return { currency: l === 'fa' ? 'toman' : 'USD', currencyLabel: '', theme: 'dark', lang: l, calendar: l === 'fa' ? 'jalali' : 'gregorian', onboarded: false }; })(),
    categories: DEFAULTS.map(([key, type, icon, color]) => ({ id: uid(), key, name: DEFAULT_CATS[key].fa, type, icon, color })),
    transactions: [],
  });
  // older data: Persian currency labels, default categories without a key
  function migrate(d) {
    const s = d.settings = { currency: 'toman', theme: 'dark', ...(d.settings || {}) };
    if (s.currency === 'تومان') s.currency = 'toman';
    if (s.currency === 'ریال') s.currency = 'rial';
    if (!s.lang) s.lang = 'fa';
    if (!s.calendar) s.calendar = s.lang === 'en' ? 'gregorian' : 'jalali';
    if (s.onboarded === undefined) s.onboarded = true;   // existing users skip the welcome screen
    d.categories.forEach(c => {
      if (c.key) return;
      const key = Object.keys(DEFAULT_CATS).find(k => DEFAULT_CATS[k].fa === c.name || DEFAULT_CATS[k].en === c.name);
      if (key) c.key = key;
    });
    return d;
  }

  const Core = window.DoDoTaCore;
  const { ISO_DATE, isIsoCurrency: isIso, cleanLabel, csvCell } = Core;
  const cleanData = d => Core.cleanData(d, DEFAULT_CATS, uid);

  // ---------- state ----------
  const state = {
    data: null,
    view: 'dashboard',
    month: { y: 0, m: 0 },
    year: 0,
    filter: { q: '', type: 'all', cat: '', all: false, tag: '' },
  };
  const TD = () => Cal.today();
  const resetToToday = () => { const d = TD(); state.month = { y: d.y, m: d.m }; state.year = d.y; };
  let saveTimer;
  const persist = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { saveTimer = null; api.save(state.data); }, 150); };
  const flushSave = () => { if (saveTimer && state.data) { clearTimeout(saveTimer); saveTimer = null; api.save(state.data); } };
  window.addEventListener('beforeunload', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
  const catName = c => (c.key && DEFAULT_CATS[c.key] ? DEFAULT_CATS[c.key][lang] : c.name);
  const catById = id => state.data.categories.find(c => c.id === id) || { name: t('uncategorized'), icon: '❔', color: '#a3a9b8', type: 'expense' };

  const inMonth = (tx, y, m) => { const p = Cal.split(tx.date); return p.y === y && p.m === m; };
  const monthTx = (y = state.month.y, m = state.month.m) => state.data.transactions.filter(tx => inMonth(tx, y, m));
  const sum = (arr, type) => arr.reduce((a, tx) => a + (tx.type === type ? tx.amount : 0), 0);
  const sortTx = arr => arr.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  const typeName = tp => t(tp === 'income' ? 'income' : 'expense');

  // ---------- toasts & confirm ----------
  function toast(msg, opts = {}) {
    const el = document.createElement('div');
    el.className = 'toast' + (opts.error ? ' err' : '');
    el.innerHTML = `<span class="ti">${opts.error ? '!' : '✓'}</span><span>${esc(msg)}</span>`;
    if (opts.action) {
      const b = document.createElement('button'); b.textContent = opts.action.label;
      b.onclick = () => { opts.action.fn(); close(); };
      el.appendChild(b);
    }
    $('#toasts').appendChild(el);
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
    setTimeout(close, opts.action ? 5000 : 2600);
  }
  let confirmResolve = null;
  function confirmBox(title, text, buttons) {
    return new Promise(res => {
      if (confirmResolve) confirmResolve(false);
      confirmResolve = res;
      $('#cfTitle').textContent = title;
      $('#cfText').textContent = text;
      const box = $('#cfButtons'); box.innerHTML = '<div class="spacer"></div>';
      buttons.forEach(b => {
        const el = document.createElement('button');
        el.className = 'btn ' + (b.cls || 'soft'); el.textContent = b.label;
        el.onclick = () => { const fn = confirmResolve; confirmResolve = null; closeModal('#confirmModal'); fn && fn(b.value); };
        box.appendChild(el);
      });
      openModal('#confirmModal');
    });
  }
  // Modals and views use browser history so the Android back button
  // closes the open sheet first, then returns to the dashboard.
  const modalStack = [];
  let skipPop = 0;
  function openModal(sel) {
    $(sel).classList.add('open');
    modalStack.push(sel);
    history.pushState({ modal: sel }, '');
  }
  function closeModal(sel) {
    if (sel === '#confirmModal' && confirmResolve) { const fn = confirmResolve; confirmResolve = null; fn(false); }
    $(sel).classList.remove('open');
    const i = modalStack.lastIndexOf(sel);
    if (i < 0) return;
    modalStack.splice(i, 1);
    skipPop++; history.back();
  }
  window.addEventListener('popstate', () => {
    if (skipPop) { skipPop--; return; }
    const top = modalStack.pop();
    if (top) { $(top).classList.remove('open'); return; }
    if (state.view !== 'dashboard') go('dashboard', true);
  });
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) document.documentElement.classList.add('is-mobile');
  $$('.overlay').forEach(o => {
    o.addEventListener('mousedown', e => { if (e.target === o) closeModal('#' + o.id); });
    o.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeModal('#' + o.id));
  });

  // ---------- language & calendar ----------
  function applyLang() {
    const s = state.data.settings;
    lang = s.lang === 'en' ? 'en' : 'fa';
    Cal.set(s.calendar, lang);
    api.setLang?.(lang);
    const root = document.documentElement;
    root.lang = lang;
    root.dir = isFa() ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    $$('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
    $('#langToggle').textContent = isFa() ? 'EN' : 'فا';
    $('#txAmount').placeholder = dg(0);
    $('#txIntro').textContent = isFa() ? 'جزئیات تراکنش را وارد کنید؛ اطلاعات به‌صورت خودکار ذخیره می‌شود.' : 'Add the details below. Your changes are saved automatically.';
    $('#txAmountCaption').textContent = isFa() ? 'مبلغ تراکنش' : 'Transaction amount';
    $('#txCategoryHint').textContent = isFa() ? 'یک دسته را انتخاب کنید' : 'Choose a category';
    if ($('#expEncTitle')) $('#expEncTitle').textContent = isFa() ? 'پشتیبان رمزنگاری‌شده' : 'Encrypted Backup';
    if ($('#expEncHint')) $('#expEncHint').textContent = isFa() ? 'فایل JSON قفل‌شده با رمز عبور (AES-GCM)' : 'Password-protected JSON backup (AES-GCM)';
    if ($('#sOpeningLabel')) $('#sOpeningLabel').textContent = isFa() ? 'دارایی / موجودی اولیه (اختیاری)' : 'Opening Balance (optional)';
    if ($('#sOpeningHint')) $('#sOpeningHint').textContent = isFa() ? 'موجودی شروع کار قبل از ثبت تراکنش‌ها (خالی = ۰)' : 'Starting balance before transactions (empty = 0)';
    if ($('#wOpeningLabel')) $('#wOpeningLabel').textContent = isFa() ? 'دارایی / موجودی اولیه (اختیاری)' : 'Opening Balance (optional)';
  }
  function setLang(l) {
    const s = state.data.settings;
    if (s.lang === l) return;
    s.lang = l;
    applyLang(); persist(); go(state.view, true);
  }
  function setCalendar(c) {
    state.data.settings.calendar = c;
    applyLang(); resetToToday(); persist(); render();
  }
  $('#langToggle').onclick = () => setLang(isFa() ? 'en' : 'fa');
  const syncPrivacy = () => {
    const on = localStorage.getItem('dodota-privacy') === '1';
    document.body.classList.toggle('privacy-mode', on);
    if ($('#privacyToggle')) $('#privacyToggle').textContent = on ? '🙈' : '👁️';
  };
  $('#privacyToggle')?.addEventListener('click', () => {
    localStorage.setItem('dodota-privacy', localStorage.getItem('dodota-privacy') === '1' ? '0' : '1');
    syncPrivacy();
  });
  syncPrivacy();

  // ---------- navigation ----------
  const TITLES = { finance: 'امور مالی', dashboard: 'nav.dashboard', transactions: 'nav.transactions', categories: 'nav.categories', reports: 'nav.reports', settings: 'nav.settings' };
  function go(view, fromHistory = false) {
    if (!fromHistory && view !== state.view) {
      if (state.view === 'dashboard') history.pushState({ view }, '');
      else if (view === 'dashboard' && history.state && history.state.view) { skipPop++; history.back(); }
    }
    state.view = view;
    $('.main').scrollTop = 0;
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    $('#pageTitle').textContent = t(TITLES[view]);
    $('#monthNav').classList.toggle('off', !['dashboard', 'transactions', 'categories'].includes(view));
    render();
  }
  $$('.nav-item').forEach(b => b.onclick = () => go(b.dataset.view));
  $$('[data-goto]').forEach(b => b.onclick = () => go(b.dataset.goto));

  function shiftMonth(d) {
    let { y, m } = state.month;
    m += d; if (m > 12) { m = 1; y++; } if (m < 1) { m = 12; y--; }
    state.month = { y, m }; render();
  }
  $('#prevMonth').onclick = () => shiftMonth(-1);
  $('#nextMonth').onclick = () => shiftMonth(1);
  $('#monthLabel').onclick = () => { const d = TD(); state.month = { y: d.y, m: d.m }; render(); };
  $('#prevYear').onclick = () => { state.year--; renderReports(); };
  $('#nextYear').onclick = () => { state.year++; renderReports(); };

  // ---------- theme ----------
  function applyTheme() { document.documentElement.dataset.theme = state.data.settings.theme; }
  $('#themeToggle').onclick = () => {
    state.data.settings.theme = state.data.settings.theme === 'dark' ? 'light' : 'dark';
    applyTheme(); persist(); render();
  };

  // ---------- rendering ----------
  const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function render() {
    const { y, m } = state.month;
    const today = TD();
    $('#monthLabel').textContent = monthYear(y, m);
    const all = state.data.transactions;
    const bal = Core.calcTotalBalance(all, state.data.settings.openingBalance);
    $('#sideBalance').innerHTML = `<span class="${bal < 0 ? 'down' : ''}">${money(bal)}</span>`;
    const isCur = y === today.y && m === today.m;
    $('#pageSub').textContent = state.view === 'dashboard' || state.view === 'transactions'
      ? (isCur ? t('todaySub', Cal.weekdayName(Cal.todayISO()), dg(today.d), Cal.monthName(today.m)) : t('otherMonth'))
      : '';
    if (state.view === 'dashboard') renderDashboard();
    if (state.view === 'transactions') renderTransactions();
    if (state.view === 'categories') renderCategories();
    if (state.view === 'reports') renderReports();
    if (state.view === 'settings') renderSettings();
    if (state.view === 'finance' || state.view === 'settings') window.DoDoTaFinance?.render();
  }

  function renderNoteHTML(note) {
    if (!note) return `<span style="opacity:.5">${t('noNote')}</span>`;
    return esc(note).replace(/#([a-zA-Z0-9_\u0600-\u06FF-]+)/g, (_, tag) =>
      `<button type="button" data-tag="#${tag}" style="background:var(--accent-soft,rgba(99,102,241,.14));color:var(--accent);border:0;border-radius:999px;padding:1px 7px;font-size:11.5px;cursor:pointer;font-family:inherit">#${tag}</button>`);
  }
  function txRow(tx, showDate = true) {
    const c = catById(tx.categoryId);
    const acc = tx.accountId ? (state.data.accounts || []).find(a => a.id === tx.accountId) : null;
    const con = tx.contactId ? (state.data.contacts || []).find(p => p.id === tx.contactId) : null;
    const meta = [acc ? `🏦 ${esc(acc.name)}` : '', con ? `👤 ${esc(con.name)}` : ''].filter(Boolean).join(' · ');
    return `<div class="tx" data-id="${tx.id}">
      <div class="tx-ic" style="background:${c.color}22">${c.icon}</div>
      <div class="tx-main">
        <div class="tx-cat">${esc(catName(c))}${meta ? ` <span class="muted small" style="font-weight:400">· ${meta}</span>` : ''}</div>
        <div class="tx-note">${renderNoteHTML(tx.note)}</div>
      </div>
      ${showDate ? `<div class="tx-date">${shortDate(tx.date)}</div>` : ''}
      <div class="tx-amt ${tx.type}">${tx.type === 'income' ? '+' : '−'}${num(tx.amount)}</div>
      <div class="tx-actions">
        ${tx.receipt ? `<button class="icon-btn" data-act="receipt" title="رسید / Receipt">🧾</button>` : ''}
        <button class="icon-btn" data-act="dup" title="${esc(t('dup'))}"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button>
        <button class="icon-btn del" data-act="del" title="${esc(t('delete'))}"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button>
      </div>
    </div>`;
  }
  async function resolveReceipt(val) {
    if (!val) return '';
    if (val.startsWith('data:image/')) return val;
    if (api.loadReceipt) return (await api.loadReceipt(val).catch(() => null)) || '';
    return '';
  }
  async function showReceiptModal(srcOrFile) {
    const src = await resolveReceipt(srcOrFile);
    if (!src) return toast(isFa() ? 'فایل رسید پیدا نشد.' : 'Receipt file not found.', { error: true });
    const m = document.createElement('div');
    m.className = 'overlay open'; m.style.zIndex = '1100';
    m.innerHTML = `<div class="modal small-modal"><div class="modal-head"><h3>${isFa() ? 'تصویر رسید' : 'Receipt Image'}</h3><button class="icon-btn" data-x>×</button></div><img alt="receipt" style="width:100%;max-height:70vh;object-fit:contain;border-radius:10px" /></div>`;
    m.querySelector('img').src = src;
    document.body.appendChild(m);
    const close = () => m.remove();
    m.querySelector('[data-x]').onclick = close;
    m.addEventListener('mousedown', e => { if (e.target === m) close(); });
  }
  function bindRows(root) {
    root.querySelectorAll('.tx').forEach(r => {
      r.onclick = e => {
        const tagEl = e.target.closest('[data-tag]');
        if (tagEl) {
          e.stopPropagation();
          state.filter.tag = tagEl.dataset.tag;
          go('transactions');
          return;
        }
        const id = r.dataset.id;
        const act = e.target.closest('[data-act]')?.dataset.act;
        const tx = state.data.transactions.find(x => x.id === id);
        if (act === 'receipt' && tx?.receipt) return showReceiptModal(tx.receipt);
        if (act === 'del') return deleteTx(id);
        if (act === 'dup') {
          state.data.transactions.push({ ...tx, id: uid(), date: Cal.todayISO(), createdAt: Date.now() });
          persist(); render(); return toast(t('dupDone'));
        }
        openTxModal(tx);
      };
    });
  }
  const emptyHTML = msg => `<div class="empty"><div class="big">🗒️</div><div>${msg}</div><button class="btn primary js-add">${t('firstTx')}</button></div>`;

  function renderDashboard() {
    const { y, m } = state.month;
    const today = TD();
    const tx = monthTx();
    const inc = sum(tx, 'income'), exp = sum(tx, 'expense');
    let py = y, pm = m - 1; if (pm < 1) { pm = 12; py--; }
    const ptx = monthTx(py, pm);
    const pinc = sum(ptx, 'income'), pexp = sum(ptx, 'expense');
    $('#stIncome').innerHTML = moneyHTML(inc);
    $('#stExpense').innerHTML = moneyHTML(exp);
    $('#stNet').innerHTML = `<span class="${inc - exp < 0 ? 'down' : ''}">${moneyHTML(inc - exp)}</span>`;
    const cmp = (cur, prev, goodUp) => {
      if (!prev) return `<span class="muted">${t('prevNone')}</span>`;
      const p = Math.round(((cur - prev) / prev) * 100);
      const good = goodUp ? p >= 0 : p <= 0;
      return `<span class="${good ? 'up' : 'down'}">${p >= 0 ? '▲' : '▼'} ${pct(Math.abs(p))}</span> ${t('vs', Cal.monthName(pm))}`;
    };
    $('#stIncomeCmp').innerHTML = cmp(inc, pinc, true);
    $('#stExpenseCmp').innerHTML = cmp(exp, pexp, false);
    $('#stNetFoot').innerHTML = inc ? t('saved', pct(Math.max(0, Math.round(((inc - exp) / inc) * 100)))) : t('txThisMonth', dg(tx.length));
    const days = Cal.monthLength(y, m);
    const isCur = y === today.y && m === today.m;
    const passed = isCur ? today.d : days;
    $('#stAvg').innerHTML = moneyHTML(exp / passed);
    $('#stAvgFoot').textContent = isCur ? t('forecast', money((exp / passed) * days)) : t('overDays', dg(days));

    // daily chart
    const di = Array(days).fill(0), de = Array(days).fill(0);
    tx.forEach(x => { const d = Cal.split(x.date).d - 1; (x.type === 'income' ? di : de)[d] += x.amount; });
    Charts.bars($('#dailyChart'), {
      labels: Array.from({ length: days }, (_, i) => dg(i + 1)),
      series: [{ name: t('income'), values: di, color: cssVar('--income') }, { name: t('expense'), values: de, color: cssVar('--expense') }],
      fmtAxis: compact,
      fmtTip: (s, v) => `${s.name}: ${money(v)}`,
      tipTitle: i => dateLong(Cal.join(y, m, i + 1)),
      labelEvery: days > 20 ? 3 : 1,
      rtl: isFa(),
    });

    // donut
    const byCat = {};
    tx.filter(x => x.type === 'expense').forEach(x => byCat[x.categoryId] = (byCat[x.categoryId] || 0) + x.amount);
    const items = Object.entries(byCat).map(([id, v]) => ({ c: catById(id), value: v })).sort((a, b) => b.value - a.value);
    $('#donutTotal').textContent = money(exp);
    $('#donutLabel').textContent = t('donut.total');
    $('#donutLegend').innerHTML = items.length
      ? items.map((it, i) => `<div class="lg-row" data-i="${i}"><span class="sw" style="background:${it.c.color}"></span><span class="nm">${it.c.icon} ${esc(catName(it.c))}</span><span>${money(it.value, false)}</span><span class="pc">${pct(Math.round((it.value / exp) * 100))}</span></div>`).join('')
      : `<div class="muted small" style="text-align:center">${t('noExpMonth')}</div>`;
    Charts.donut($('#donutChart'), items.map(it => ({ value: it.value, color: it.c.color })), i => {
      $$('#donutLegend .lg-row').forEach(r => r.classList.toggle('hl', +r.dataset.i === i));
      $('#donutTotal').textContent = i >= 0 ? money(items[i].value) : money(exp);
      $('#donutLabel').textContent = i >= 0 ? catName(items[i].c) : t('donut.total');
    });

    const recent = sortTx(tx).slice(0, 7);
    $('#recentList').innerHTML = recent.length ? recent.map(x => txRow(x)).join('') : emptyHTML(t('noTxMonth'));
    bindRows($('#recentList'));

    // Quick templates bar
    const qt = $('#quickTemplates');
    const tpls = state.data.templates || [];
    if (qt) {
      qt.innerHTML = tpls.map(tp => {
        const c = catById(tp.categoryId);
        return `<button class="chip" data-tpl="${esc(tp.id)}" style="--c:${c.color}">${c.icon} ${esc(tp.title)} <span class="muted small">(${num(tp.amount)})</span></button>`;
      }).join('');
      qt.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => {
        const tp = tpls.find(x => x.id === b.dataset.tpl);
        if (!tp) return;
        const row = { id: uid(), createdAt: Date.now(), type: tp.type, amount: Number(tp.amount), categoryId: tp.categoryId, date: Cal.todayISO(), note: tp.title };
        if (tp.accountId) row.accountId = tp.accountId;
        state.data.transactions.push(row);
        persist(); render();
        toast(t('added', typeName(tp.type), money(tp.amount)), { action: { label: t('undo'), fn: () => { state.data.transactions = state.data.transactions.filter(x => x.id !== row.id); persist(); render(); } } });
      });
    }

    // Monthly insights & 80% budget alerts
    const ins = $('#dashInsights');
    if (ins) {
      const notes = [];
      if (items.length && exp > 0) {
        const topItem = items[0];
        const share = Math.round((topItem.value / exp) * 100);
        notes.push(isFa() ? `📊 بیشترین خرج این ماه: <b>${esc(catName(topItem.c))}</b> (${dg(share)}٪)` : `📊 Top expense this month: <b>${esc(catName(topItem.c))}</b> (${share}%)`);
      }
      if (pexp > 0 && exp > 0) {
        const diff = Math.round(((exp - pexp) / pexp) * 100);
        if (diff !== 0) notes.push(isFa() ? (diff < 0 ? `📉 هزینه‌ها <b>${dg(Math.abs(diff))}٪ کمتر</b> از ماه قبل است.` : `📈 هزینه‌ها <b>${dg(diff)}٪ بیشتر</b> از ماه قبل است.`) : (diff < 0 ? `📉 Spending is <b>${Math.abs(diff)}% lower</b> than last month.` : `📈 Spending is <b>${diff}% higher</b> than last month.`));
      }
      for (const b of (state.data.budgets || [])) {
        const lim = Number(b.limit) || 0;
        if (!lim) continue;
        const spent = byCat[b.categoryId] || 0;
        const ratio = Math.round((spent / lim) * 100);
        if (ratio >= 80) {
          const bc = catById(b.categoryId);
          notes.push(isFa() ? `⚠️ بودجه <b>${esc(catName(bc))}</b> به <b>${dg(ratio)}٪</b> رسید!` : `⚠️ Budget for <b>${esc(catName(bc))}</b> is at <b>${ratio}%</b>!`);
        }
      }
      const todayISO = Cal.todayISO(), endISO = J.addDays(todayISO, 30);
      const cf = Core.calcCashflowForecast(state.data, todayISO, endISO);
      if (cf.expectedIn > 0 || cf.expectedOut > 0) {
        notes.push(isFa()
          ? `🔮 پیش‌بینی ۳۰ روز آینده: دریافتی <b>${money(cf.expectedIn)}</b> · پرداختی <b>${money(cf.expectedOut)}</b> · مانده احتمالی <b>${money(cf.projected)}</b>`
          : `🔮 30-day forecast: In <b>${money(cf.expectedIn)}</b> · Out <b>${money(cf.expectedOut)}</b> · Projected <b>${money(cf.projected)}</b>`);
      }
      if (notes.length) { ins.style.display = 'block'; ins.innerHTML = `<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13px">${notes.map(n => `<span>${n}</span>`).join('')}</div>`; }
      else ins.style.display = 'none';
    }
  }

  function filteredTx() {
    const f = state.filter;
    let arr = f.all ? state.data.transactions : monthTx();
    if (f.type !== 'all') arr = arr.filter(x => x.type === f.type);
    if (f.cat) arr = arr.filter(x => x.categoryId === f.cat);
    if (f.tag) arr = arr.filter(x => Core.extractHashtags(x.note).includes(f.tag));
    if (f.q) {
      const q = toEn(f.q.trim()).replace(/[,٬]/g, '').toLowerCase();
      arr = arr.filter(x => (x.note || '').toLowerCase().includes(q) || catName(catById(x.categoryId)).toLowerCase().includes(q) || String(x.amount).includes(q));
    }
    return sortTx(arr);
  }
  function renderTransactions() {
    const sel = $('#fCat');
    const cur = state.filter.cat;
    sel.innerHTML = `<option value="">${t('allCats')}</option>` +
      ['expense', 'income'].map(tp => `<optgroup label="${typeName(tp)}">` +
        state.data.categories.filter(c => c.type === tp).map(c => `<option value="${c.id}" ${c.id === cur ? 'selected' : ''}>${c.icon} ${esc(catName(c))}</option>`).join('') + '</optgroup>').join('');
    const tagBar = $('#txTagsBar');
    if (tagBar) {
      const tagSet = new Set();
      state.data.transactions.forEach(x => Core.extractHashtags(x.note).forEach(tg => tagSet.add(tg)));
      const tags = [...tagSet];
      if (state.filter.tag && !tagSet.has(state.filter.tag)) state.filter.tag = '';
      if (tags.length) {
        tagBar.innerHTML = `<button type="button" class="chip ${!state.filter.tag ? 'on' : ''}" data-ftag="">${isFa() ? 'همه برچسب‌ها' : 'All tags'}</button>` +
          tags.map(tg => `<button type="button" class="chip ${state.filter.tag === tg ? 'on' : ''}" data-ftag="${esc(tg)}">${esc(tg)}</button>`).join('');
        tagBar.querySelectorAll('[data-ftag]').forEach(b => b.onclick = () => {
          state.filter.tag = state.filter.tag === b.dataset.ftag ? '' : b.dataset.ftag;
          renderTransactions();
        });
      } else tagBar.innerHTML = '';
    }
    const arr = filteredTx();
    const inc = sum(arr, 'income'), exp = sum(arr, 'expense');
    $('#txSummary').innerHTML = `<span>${t('txCount', dg(arr.length))}</span><span>${t('income')} <b class="income">${money(inc)}</b></span><span>${t('expense')} <b class="expense">${money(exp)}</b></span><span>${t('balance')} <b>${money(inc - exp)}</b></span>`;
    if (!arr.length) {
      $('#txList').innerHTML = state.data.transactions.length ? `<div class="card empty"><div class="big">🔍</div>${t('noMatch')}</div>` : `<div class="card">${emptyHTML(t('noTxYet'))}</div>`;
      return;
    }
    const groups = new Map();
    arr.forEach(x => { if (!groups.has(x.date)) groups.set(x.date, []); groups.get(x.date).push(x); });
    const todayISO = Cal.todayISO(), yISO = Cal.addDays(todayISO, -1);
    let html = '';
    for (const [date, list] of groups) {
      const gi = sum(list, 'income'), ge = sum(list, 'expense');
      const label = date === todayISO ? t('today') : date === yISO ? t('yesterday') : Cal.weekdayName(date);
      html += `<div class="day-group"><div class="day-head"><div class="d">${label}<span>${dateMid(date)}</span></div>
        <div class="t">${ge ? `<span class="down">−${num(ge)}</span>` : ''}${gi ? `<span class="up">+${num(gi)}</span>` : ''}</div></div>
        ${list.map(x => txRow(x, false)).join('')}</div>`;
    }
    $('#txList').innerHTML = html;
    bindRows($('#txList'));
  }
  $('#fSearch').oninput = e => { state.filter.q = e.target.value; renderTransactions(); };
  $('#fCat').onchange = e => { state.filter.cat = e.target.value; renderTransactions(); };
  $('#fAllTime').onchange = e => { state.filter.all = e.target.checked; renderTransactions(); };
  $$('#fType button').forEach(b => b.onclick = () => {
    $$('#fType button').forEach(x => x.classList.toggle('on', x === b));
    state.filter.type = b.dataset.v; renderTransactions();
  });

  function renderCategories() {
    const tx = monthTx();
    ['expense', 'income'].forEach(tp => {
      const box = $(tp === 'expense' ? '#catExpense' : '#catIncome');
      box.innerHTML = state.data.categories.filter(c => c.type === tp).map(c => {
        const list = tx.filter(x => x.categoryId === c.id);
        const total = state.data.transactions.filter(x => x.categoryId === c.id).length;
        return `<div class="cat-row" data-id="${c.id}">
          <div class="tx-ic" style="background:${c.color}22">${c.icon}</div>
          <div style="flex:1"><div class="nm">${esc(catName(c))}</div><div class="ct">${t('txTotal', dg(total))}</div></div>
          <div class="sm">${list.length ? money(sum(list, tp)) : '<span class="muted">—</span>'}</div>
          <button class="cat-edit" type="button" data-edit-cat="${c.id}" aria-label="${esc(t('editCat'))}">✎ <span>${esc(t('editCat'))}</span></button>
        </div>`;
      }).join('');
      box.querySelectorAll('.cat-row').forEach(r => {
        r.onclick = e => { if (e.target.closest('.cat-edit')) return; openCatModal(state.data.categories.find(c => c.id === r.dataset.id)); };
      });
      box.querySelectorAll('[data-edit-cat]').forEach(b => b.onclick = e => {
        e.stopPropagation();
        openCatModal(state.data.categories.find(c => c.id === b.dataset.editCat));
      });
    });
    $('#pageSub').textContent = t('catSub', monthYear(state.month.y, state.month.m));
  }
  $$('[data-addcat]').forEach(b => b.onclick = () => openCatModal(null, b.dataset.addcat));

  function renderReports() {
    const y = state.year;
    const today = TD();
    const MONTHS = Cal.months();
    $('#yearLabel').textContent = dg(y);
    $('#yearTitle').textContent = t('yearTitle', dg(y));
    const ti = Array(12).fill(0), te = Array(12).fill(0);
    const catSum = {};
    state.data.transactions.forEach(x => {
      const p = Cal.split(x.date); if (p.y !== y) return;
      if (x.type === 'income') ti[p.m - 1] += x.amount;
      else { te[p.m - 1] += x.amount; catSum[x.categoryId] = (catSum[x.categoryId] || 0) + x.amount; }
    });
    Charts.bars($('#yearChart'), {
      labels: isFa() ? MONTHS : MONTHS.map(n => n.slice(0, 3)),
      series: [{ name: t('income'), values: ti, color: cssVar('--income') }, { name: t('expense'), values: te, color: cssVar('--expense') }],
      fmtAxis: compact,
      fmtTip: (s, v) => `${s.name}: ${money(v)}`,
      tipTitle: i => `${monthYear(y, i + 1)} · ${t('balance')}: ${money(ti[i] - te[i])}`,
      rtl: isFa(),
    });
    const rows = MONTHS.map((mn, i) => `<tr class="${y === today.y && i + 1 === today.m ? 'cur' : ''}"><td>${mn}</td><td class="n up">${ti[i] ? num(ti[i]) : '—'}</td><td class="n down">${te[i] ? num(te[i]) : '—'}</td><td class="n ${ti[i] - te[i] < 0 ? 'down' : ''}">${ti[i] || te[i] ? num(ti[i] - te[i]) : '—'}</td></tr>`).join('');
    const SI = ti.reduce((a, b) => a + b, 0), SE = te.reduce((a, b) => a + b, 0);
    $('#yearTable').innerHTML = `<thead><tr><th scope="col">${t('month')}</th><th scope="col">${t('income')}</th><th scope="col">${t('expense')}</th><th scope="col">${t('report.netBalance')}</th></tr></thead><tbody>${rows}<tr><td>${t('total')}</td><td class="n up">${num(SI)}</td><td class="n down">${num(SE)}</td><td class="n">${num(SI - SE)}</td></tr></tbody>`;
    const top = Object.entries(catSum).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const mx = top[0]?.[1] || 1;
    $('#yearTopCats').innerHTML = top.length ? top.map(([id, v]) => {
      const c = catById(id);
      return `<div class="bar-row"><div class="top"><span>${c.icon} ${esc(catName(c))}</span><span>${money(v)} <span class="muted small">(${pct(Math.round((v / SE) * 100))})</span></span></div><div class="track"><div class="fill" style="width:${(v / mx) * 100}%;background:${c.color}"></div></div></div>`;
    }).join('') : `<div class="muted">${t('noExpYear')}</div>`;
    renderRangeReport();
    renderCompareReport();
  }

  function renderCompareReport() {
    const selA = $('#cmpMonthA'), selB = $('#cmpMonthB'), host = $('#compareSummary');
    if (!selA || !selB || !host) return;
    $('#compareTitle').textContent = isFa() ? 'مقایسه دو ماه' : 'Compare Two Months';
    const td = TD();
    const months = [];
    let cy = td.y, cm = td.m;
    for (let i = 0; i < 12; i++) {
      months.push({ y: cy, m: cm, key: `${cy}-${cm}`, label: monthYear(cy, cm) });
      cm--; if (cm < 1) { cm = 12; cy--; }
    }
    const prevA = selA.value || months[0].key;
    const prevB = selB.value || months[1].key;
    const opts = months.map(o => `<option value="${o.key}">${esc(o.label)}</option>`).join('');
    selA.innerHTML = opts; selB.innerHTML = opts;
    selA.value = months.some(o => o.key === prevA) ? prevA : months[0].key;
    selB.value = months.some(o => o.key === prevB) ? prevB : months[1].key;
    selA.onchange = selB.onchange = renderCompareReport;

    const [yA, mA] = selA.value.split('-').map(Number);
    const [yB, mB] = selB.value.split('-').map(Number);
    const txA = monthTx(yA, mA), txB = monthTx(yB, mB);
    const incA = sum(txA, 'income'), expA = sum(txA, 'expense'), netA = incA - expA;
    const incB = sum(txB, 'income'), expB = sum(txB, 'expense'), netB = incB - expB;
    const deltaHtml = (a, b, goodUp) => {
      const diff = a - b;
      const p = b ? Math.round((diff / Math.abs(b)) * 100) : null;
      const good = goodUp ? diff >= 0 : diff <= 0;
      const arrow = diff > 0 ? '▲' : diff < 0 ? '▼' : '—';
      const pTxt = p !== null ? ` (${pct(Math.abs(p))})` : '';
      return `<div class="stat-foot"><span class="${diff === 0 ? 'muted' : (good ? 'up' : 'down')}">${arrow} ${money(Math.abs(diff))}${pTxt}</span></div>`;
    };
    host.innerHTML = `
      <div class="stat income"><div class="stat-head"><span class="dot"></span><span>${t('income')}</span></div><div class="stat-val">${moneyHTML(incA)}</div><div class="muted small">${esc(monthYear(yB, mB))}: ${money(incB)}</div>${deltaHtml(incA, incB, true)}</div>
      <div class="stat expense"><div class="stat-head"><span class="dot"></span><span>${t('expense')}</span></div><div class="stat-val">${moneyHTML(expA)}</div><div class="muted small">${esc(monthYear(yB, mB))}: ${money(expB)}</div>${deltaHtml(expA, expB, false)}</div>
      <div class="stat net"><div class="stat-head"><span class="dot"></span><span>${t('balance')}</span></div><div class="stat-val">${moneyHTML(netA)}</div><div class="muted small">${esc(monthYear(yB, mB))}: ${money(netB)}</div>${deltaHtml(netA, netB, true)}</div>`;
  }

  function renderRangeReport() {
    const fEl = $('#rFrom'), tEl = $('#rTo'), host = $('#rangeSummary');
    if (!fEl || !tEl || !host) return;
    if (!fEl.value || !tEl.value) {
      const today = Cal.todayISO();
      fEl.value = shortDate(J.addDays(today, -29));
      tEl.value = shortDate(today);
    }
    const fromISO = J.parse(fEl.value), toISO = J.parse(tEl.value);
    if (!fromISO || !toISO) {
      host.innerHTML = `<div class="muted">${isFa() ? 'تاریخ معتبر وارد کنید.' : 'Enter valid dates.'}</div>`;
      return;
    }
    const [a, b] = fromISO <= toISO ? [fromISO, toISO] : [toISO, fromISO];
    const list = state.data.transactions.filter(x => x.date >= a && x.date <= b);
    const inc = sum(list, 'income'), exp = sum(list, 'expense'), net = inc - exp;
    $('#rangeTitle').textContent = isFa() ? `گزارش بازه (${shortDate(a)} تا ${shortDate(b)})` : `Custom Range (${shortDate(a)} – ${shortDate(b)})`;
    $('#printReportBtn').textContent = isFa() ? 'چاپ / PDF' : 'Print / PDF';
    $('#rPreset30').textContent = isFa() ? '۳۰ روز' : '30d';
    $('#rPreset90').textContent = isFa() ? '۹۰ روز' : '90d';
    $('#rApply').textContent = isFa() ? 'اعمال' : 'Apply';
    host.innerHTML = `
      <div class="stat income"><div class="stat-head"><span class="dot"></span><span>${t('income')}</span></div><div class="stat-val">${moneyHTML(inc)}</div></div>
      <div class="stat expense"><div class="stat-head"><span class="dot"></span><span>${t('expense')}</span></div><div class="stat-val">${moneyHTML(exp)}</div></div>
      <div class="stat net"><div class="stat-head"><span class="dot"></span><span>${t('balance')}</span></div><div class="stat-val">${moneyHTML(net)}</div></div>
      <div class="stat total"><div class="stat-head"><span class="dot"></span><span>${isFa() ? 'تعداد تراکنش' : 'Transactions'}</span></div><div class="stat-val">${dg(list.length)}</div></div>`;
  }
  $('#printReportBtn')?.addEventListener('click', () => window.print());
  $('#rApply')?.addEventListener('click', renderRangeReport);
  $('#rPreset30')?.addEventListener('click', () => { const td = Cal.todayISO(); $('#rFrom').value = shortDate(J.addDays(td, -29)); $('#rTo').value = shortDate(td); renderRangeReport(); });
  $('#rPreset90')?.addEventListener('click', () => { const td = Cal.todayISO(); $('#rFrom').value = shortDate(J.addDays(td, -89)); $('#rTo').value = shortDate(td); renderRangeReport(); });

  function renderSettings() {
    const s = state.data.settings;
    $$('#sLang button').forEach(b => b.classList.toggle('on', b.dataset.v === s.lang));
    $$('#sCal button').forEach(b => b.classList.toggle('on', b.dataset.v === s.calendar));
    syncSettingsCurrency();
    if ($('#sOpeningBalance')) $('#sOpeningBalance').value = s.openingBalance ? String(s.openingBalance) : '';
    $$('#sTheme button').forEach(b => b.classList.toggle('on', b.dataset.v === s.theme));
    const tx = state.data.transactions;
    const dates = tx.map(x => x.date).sort();
    $('#statsInfo').textContent = tx.length
      ? t('statsInfo', dg(tx.length), dg(state.data.categories.length), shortDate(dates[0]), shortDate(dates[dates.length - 1]))
      : t('noData');
  }
  $$('#sLang button').forEach(b => b.onclick = () => setLang(b.dataset.v));
  $$('#sCal button').forEach(b => b.onclick = () => setCalendar(b.dataset.v));
  const syncSettingsCurrency = bindCurrencyPicker('#sCurrency', '#sCurCustom', () => { persist(); render(); });
  $('#sOpeningBalance')?.addEventListener('input', e => {
    const v = Number(e.target.value);
    state.data.settings.openingBalance = Number.isFinite(v) && v >= 0 && v <= 1e15 ? v : 0;
    persist();
    const bal = Core.calcTotalBalance(state.data.transactions, state.data.settings.openingBalance);
    $('#sideBalance').innerHTML = `<span class="${bal < 0 ? 'down' : ''}">${money(bal)}</span>`;
  });
  $$('#sTheme button').forEach(b => b.onclick = () => { state.data.settings.theme = b.dataset.v; applyTheme(); persist(); render(); });
  $('#openFolder').onclick = () => api.openDataFolder();
  $('#wipeBtn').onclick = async () => {
    const ok = await confirmBox(t('set.wipe'), 'همه تراکنش‌ها، اقساط، بودجه‌ها، چک‌ها، طلب‌ها، بدهی‌ها و دارایی‌ها حذف می‌شوند؛ دسته‌بندی‌ها و تنظیمات باقی می‌مانند.', [
      { label: t('cancel'), value: false }, { label: t('wipeYes'), value: true, cls: 'danger' }]);
    if (!ok) return;
    for (const key of ['transactions','installments','budgets','checks','debts','assets','accounts','transfers','contacts','recurring','invoices','products','templates','goals']) state.data[key] = []; persist(); render(); toast('همه اطلاعات مالی پاک شدند.');
  };

  // ---------- transaction modal ----------
  const tm = { editing: null, type: 'expense', cat: null, date: Cal.todayISO(), dp: null };
  function updateNoteSuggestions() {
    const ranked = new Map();
    state.data.transactions.forEach(tx => {
      const note = String(tx.note || '').trim();
      if (!note) return;
      const current = ranked.get(note) || { count: 0, latest: 0, relevant: false };
      current.count++;
      current.latest = Math.max(current.latest, Number(tx.createdAt) || 0);
      current.relevant ||= tx.type === tm.type && tx.categoryId === tm.cat;
      ranked.set(note, current);
    });
    const options = [...ranked.entries()]
      .sort((a, b) => Number(b[1].relevant) - Number(a[1].relevant) || b[1].count - a[1].count || b[1].latest - a[1].latest)
      .slice(0, 12)
      .map(([note]) => `<option value="${esc(note)}"></option>`)
      .join('');
    $('#txNoteSuggestions').innerHTML = options;
  }
  function setTxType(tp) {
    tm.type = tp;
    $('#txType').dataset.type = tp;
    $$('#txType button').forEach(b => b.classList.toggle('on', b.dataset.v === tp));
    if (!tm.cat || catById(tm.cat).type !== tp) tm.cat = state.data.categories.find(c => c.type === tp)?.id || null;
    renderChips();
  }
  function renderChips() {
    const cats = state.data.categories.filter(c => c.type === tm.type);
    $('#txCats').innerHTML = cats.map(c => `<button class="chip ${c.id === tm.cat ? 'on' : ''}" style="--c:${c.color}" data-id="${c.id}">${c.icon} ${esc(catName(c))}</button>`).join('') +
      `<button class="chip add" data-add>${t('cat.add')}</button>`;
    $$('#txCats .chip').forEach(b => b.onclick = () => {
      if (b.dataset.add !== undefined) return openCatModal(null, tm.type, true);
      tm.cat = b.dataset.id; renderChips();
    });
  }
  $$('#txType button').forEach(b => b.onclick = () => setTxType(b.dataset.v));

  function setDate(iso) {
    tm.date = iso;
    const todayISO = Cal.todayISO();
    const rel = iso === todayISO ? ` (${t('today')})` : iso === Cal.addDays(todayISO, -1) ? ` (${t('yesterday')})` : '';
    $('#txDateLabel').textContent = dateLong(iso) + rel;
  }
  $$('.quick-dates button').forEach(b => b.onclick = () => { setDate(Cal.addDays(Cal.todayISO(), +b.dataset.qd)); $('#datepicker').classList.remove('open'); });

  function renderPicker() {
    const { y, m } = tm.dp;
    const today = TD();
    const first = Cal.join(y, m, 1);
    const start = Cal.weekStart();
    const offset = (Cal.weekday(first) - start + 7) % 7;
    const len = Cal.monthLength(y, m);
    const sel = Cal.split(tm.date);
    let cells = Cal.weekdayShort().map(d => `<div class="wd">${d}</div>`).join('');
    cells += '<div></div>'.repeat(offset);
    for (let d = 1; d <= len; d++) {
      const wd = (Cal.weekday(first) + d - 1) % 7;
      const cls = [
        Cal.isWeekend(wd) ? 'fri' : '',
        y === today.y && m === today.m && d === today.d ? 'today' : '',
        y === sel.y && m === sel.m && d === sel.d ? 'sel' : '',
      ].join(' ');
      cells += `<button class="${cls}" data-d="${d}">${dg(d)}</button>`;
    }
    $('#datepicker').innerHTML = `<div class="dp-head">
      <button class="icon-btn" data-m="-1"><svg class="flip-ltr" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button>
      <span>${monthYear(y, m)}</span>
      <button class="icon-btn" data-m="1"><svg class="flip-ltr" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button></div>
      <div class="dp-grid">${cells}</div>`;
    $$('#datepicker [data-m]').forEach(b => b.onclick = e => {
      e.stopPropagation();
      let { y: yy, m: mm } = tm.dp; mm += +b.dataset.m;
      if (mm > 12) { mm = 1; yy++; } if (mm < 1) { mm = 12; yy--; }
      tm.dp = { y: yy, m: mm }; renderPicker();
    });
    $$('#datepicker [data-d]').forEach(b => b.onclick = () => { setDate(Cal.join(y, m, +b.dataset.d)); $('#datepicker').classList.remove('open'); });
  }
  $('#txDateBtn').onclick = e => {
    e.stopPropagation();
    const dp = $('#datepicker');
    if (dp.classList.toggle('open')) { const p = Cal.split(tm.date); tm.dp = { y: p.y, m: p.m }; renderPicker(); }
  };
  document.addEventListener('mousedown', e => { if (!e.target.closest('.date-field')) $('#datepicker').classList.remove('open'); });

  const amountInput = $('#txAmount');
  // accepts Persian/Arabic digits and either decimal sign (. or ٫); grouping marks are ignored
  function splitAmount(v) {
    const raw = toEn(v).replace(/[٫]/g, '.').replace(/[^\d.]/g, '');
    const [i = '', ...rest] = raw.split('.');
    return { int: i.replace(/^0+(?=\d)/, ''), frac: decs() ? rest.join('').slice(0, decs()) : '', dot: decs() > 0 && rest.length > 0 };
  }
  const hasMathOp = v => /[+\-*/×÷()]/.test(toEn(v));
  function parseAmount() {
    if (hasMathOp(amountInput.value)) {
      const val = Core.evalAmountExpr(amountInput.value);
      return val && val > 0 ? val : 0;
    }
    const p = splitAmount(amountInput.value);
    return +(`${p.int || 0}.${p.frac || 0}`) || 0;
  }
  const amountWords = n => (decs() ? '' : (() => { const w = words(n); return w ? `${w} ${unit()}`.trim() : ''; })());
  const updateSplitPreview = () => {
    const box = $('#txSplitBox'), prev = $('#txSplitPreview');
    if (!box || !prev || box.style.display === 'none') return;
    const amt = parseAmount(), cnt = Math.max(2, Math.floor(Number($('#txSplitCount')?.value) || 2));
    const share = amt ? Math.round((amt / cnt) * 100) / 100 : 0;
    prev.textContent = amt ? (isFa() ? `سهم هر نفر: ${money(share)} (${dg(cnt - 1)} سهم به‌عنوان طلب ثبت می‌شود)` : `Each share: ${money(share)} (${cnt - 1} receivables will be added)`) : '';
  };
  amountInput.addEventListener('input', () => {
    if (hasMathOp(amountInput.value)) {
      const val = Core.evalAmountExpr(amountInput.value);
      $('#txWords').textContent = val ? `= ${money(val)}` : (isFa() ? 'عبارت ریاضی در حال تایپ…' : 'Calculating…');
    } else {
      const p = splitAmount(amountInput.value);
      const sep = isFa() ? '٫' : '.';
      amountInput.value = p.int || p.dot ? fmtNum(+p.int || 0, 0) + (p.dot ? sep + dg(p.frac) : '') : '';
      $('#txWords').textContent = amountWords(parseAmount());
    }
    updateSplitPreview();
  });
  amountInput.addEventListener('blur', () => {
    if (hasMathOp(amountInput.value)) {
      const val = Core.evalAmountExpr(amountInput.value);
      if (val && val > 0) {
        amountInput.value = num(val);
        $('#txWords').textContent = amountWords(val);
        updateSplitPreview();
      }
    }
  });

  function compressReceipt(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('invalid image'));
        img.onload = () => {
          const max = 800;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  async function syncReceiptUI() {
    const prev = $('#txReceiptPreview'), clr = $('#txReceiptClear');
    if (!prev || !clr) return;
    if (tm.receipt) {
      const src = await resolveReceipt(tm.receipt);
      if (src) { prev.src = src; prev.style.display = 'block'; clr.style.display = ''; return; }
    }
    prev.removeAttribute('src'); prev.style.display = 'none'; clr.style.display = 'none';
  }
  $('#txReceipt')?.addEventListener('change', async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { tm.receipt = await compressReceipt(f); syncReceiptUI(); }
    catch { toast(isFa() ? 'تصویر معتبر نیست.' : 'Invalid image.', { error: true }); }
  });
  $('#txReceiptClear')?.addEventListener('click', () => { tm.receipt = ''; if ($('#txReceipt')) $('#txReceipt').value = ''; syncReceiptUI(); });

  function applyQuickEntryText(raw) {
    const res = Core.parseQuickEntry(raw, state.data.settings.currency, Cal.todayISO(), J.addDays);
    if (!res) return toast(isFa() ? 'متن قابل تشخیص نبود؛ مثلاً: اسنپ ۸۵ هزار دیروز' : 'Could not parse; e.g. coffee 4.50 yesterday', { error: true });
    setTxType(res.type);
    const cat = state.data.categories.find(c => c.type === res.type && c.key === res.categoryKey);
    if (cat) { tm.cat = cat.id; renderChips(); }
    setDate(res.date);
    amountInput.value = num(res.amount);
    $('#txWords').textContent = amountWords(res.amount);
    if (res.note) $('#txNote').value = res.note;
    updateSplitPreview();
    toast(isFa() ? 'فرم به‌طور خودکار پر شد.' : 'Form auto-filled.');
  }
  $('#txQuickApply')?.addEventListener('click', () => applyQuickEntryText($('#txQuickText').value));
  $('#txQuickText')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); applyQuickEntryText($('#txQuickText').value); } });
  $('#txSplitToggle')?.addEventListener('click', () => {
    const box = $('#txSplitBox');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
    updateSplitPreview();
  });
  $('#txSplitCount')?.addEventListener('input', updateSplitPreview);
  $('#txSaveTemplate')?.addEventListener('click', () => {
    const amount = parseAmount();
    if (!amount || !tm.cat) return toast(isFa() ? 'ابتدا مبلغ و دسته را مشخص کنید.' : 'Enter amount and category first.', { error: true });
    const title = ($('#txNote').value.trim() || catName(catById(tm.cat))).slice(0, 40);
    const tpls = state.data.templates || (state.data.templates = []);
    tpls.push({ id: uid(), title, type: tm.type, amount, categoryId: tm.cat, accountId: $('#txAccount')?.value || undefined });
    persist(); render();
    toast(isFa() ? `الگوی «${title}» ذخیره شد.` : `Template "${title}" saved.`);
  });

  function applyBankSmsText(raw) {
    const res = Core.parseBankSms(raw, state.data.settings.currency);
    if (!res) return toast(isFa() ? 'پیامک واریز یا برداشت بانکی تشخیص داده نشد.' : 'Could not detect a bank deposit/withdrawal SMS.', { error: true });
    setTxType(res.type);
    amountInput.value = num(res.amount);
    $('#txWords').textContent = amountWords(res.amount);
    if (!$('#txNote').value.trim()) $('#txNote').value = res.note;
    if (res.cardLast4) {
      const acc = (state.data.accounts || []).find(a => a.name.includes(res.cardLast4));
      if (acc && $('#txAccount')) $('#txAccount').value = acc.id;
    }
    $('#txSmsBox').style.display = 'none';
    toast(isFa() ? 'اطلاعات از پیامک استخراج شد.' : 'Filled from bank SMS.');
  }
  $('#txSmsToggle')?.addEventListener('click', () => {
    const box = $('#txSmsBox');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
    if (box.style.display === 'block') $('#txSmsText').focus();
  });
  $('#txSmsApply')?.addEventListener('click', () => applyBankSmsText($('#txSmsText').value));
  $('#txSmsPaste')?.addEventListener('click', async () => {
    try {
      const txt = await navigator.clipboard.readText();
      $('#txSmsText').value = txt;
      applyBankSmsText(txt);
    } catch {
      toast(isFa() ? 'متن پیامک را دستی در کادر بالا Paste کنید.' : 'Please paste the SMS text manually above.', { error: true });
    }
  });

  function openTxModal(tx) {
    tm.editing = tx || null;
    $('#txModalTitle').textContent = t(tx ? 'tx.edit' : 'tx.new');
    $('#txDelete').style.display = tx ? '' : 'none';
    $('#txUnit').textContent = unit();
    amountInput.inputMode = decs() ? 'decimal' : 'numeric';
    tm.cat = tx ? tx.categoryId : null;
    setTxType(tx ? tx.type : (tm.lastType || 'expense'));
    updateNoteSuggestions();
    // default date: today, or the 1st of the viewed month if viewing another month
    const today = TD();
    const viewingCur = state.month.y === today.y && state.month.m === today.m;
    setDate(tx ? tx.date : viewingCur ? Cal.todayISO() : Cal.join(state.month.y, state.month.m, 1));
    amountInput.value = tx ? num(tx.amount) : '';
    $('#txWords').textContent = tx ? amountWords(tx.amount) : '';
    $('#txNote').value = tx ? tx.note || '' : '';
    $('#txAccountLabel').textContent = isFa() ? 'حساب / کیف‌پول' : 'Account / Wallet';
    $('#txContactLabel').textContent = isFa() ? 'طرف‌حساب / شخص' : 'Contact / Party';
    $('#txReceiptLabel').textContent = isFa() ? 'تصویر رسید / فیش' : 'Receipt Image';
    $('#txReceiptClear').textContent = isFa() ? 'حذف رسید' : 'Remove';
    if ($('#txSmsToggle')) $('#txSmsToggle').textContent = isFa() ? '📩 ثبت از پیامک بانکی' : '📩 Fill from Bank SMS';
    if ($('#txSmsPaste')) $('#txSmsPaste').textContent = isFa() ? '📋 چسباندن از کلیپ‌بورد' : '📋 Paste from Clipboard';
    if ($('#txSmsApply')) $('#txSmsApply').textContent = isFa() ? '✨ پرکردن خودکار' : '✨ Auto-fill';
    if ($('#txSmsText')) { $('#txSmsText').value = ''; $('#txSmsText').placeholder = isFa() ? 'متن پیامک واریز یا برداشت را اینجا Paste کنید…' : 'Paste bank deposit/withdrawal SMS here…'; }
    if ($('#txSmsBox')) $('#txSmsBox').style.display = 'none';
    if ($('#txQuickText')) { $('#txQuickText').value = ''; $('#txQuickText').placeholder = isFa() ? '⚡ ثبت سریع: مثلاً «اسنپ ۸۵ هزار دیروز» یا «حقوق ۳۰ میلیون»' : '⚡ Quick add: e.g. "coffee 5 yesterday"'; }
    if ($('#txSplitToggle')) $('#txSplitToggle').textContent = isFa() ? '👥 تقسیم دُنگ' : '👥 Split Bill';
    if ($('#txSaveTemplate')) $('#txSaveTemplate').textContent = isFa() ? '⭐ ذخیره الگو' : '⭐ Save Template';
    if ($('#txSplitBox')) $('#txSplitBox').style.display = 'none';
    if ($('#txSplitCountLabel')) $('#txSplitCountLabel').textContent = isFa() ? 'تعداد نفرات' : 'People';
    if ($('#txSplitNamesLabel')) $('#txSplitNamesLabel').textContent = isFa() ? 'نام دوستان (اختیاری، با کاما)' : 'Names (optional, comma-separated)';
    if ($('#txSplitCount')) $('#txSplitCount').value = '2';
    if ($('#txSplitNames')) $('#txSplitNames').value = '';
    if ($('#txSplitPreview')) $('#txSplitPreview').textContent = '';
    const accs = state.data.accounts || [], cons = state.data.contacts || [];
    $('#txAccount').innerHTML = `<option value="">${isFa() ? '— عمومی —' : '— General —'}</option>` + accs.map(a => `<option value="${esc(a.id)}" ${tx?.accountId === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
    $('#txContact').innerHTML = `<option value="">${isFa() ? '— بدون شخص —' : '— None —'}</option>` + cons.map(c => `<option value="${esc(c.id)}" ${tx?.contactId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
    tm.receipt = tx?.receipt || '';
    if ($('#txReceipt')) $('#txReceipt').value = '';
    syncReceiptUI();
    $('#datepicker').classList.remove('open');
    openModal('#txModal');
    setTimeout(() => amountInput.focus(), 60);
  }
  async function saveTx() {
    const amount = parseAmount();
    if (!amount) { amountInput.focus(); return toast(t('enterAmount'), { error: true }); }
    if (!tm.cat) return toast(t('pickCat'), { error: true });
    const txId = tm.editing ? tm.editing.id : uid();
    const oldReceipt = tm.editing?.receipt;
    let receiptVal = tm.receipt || undefined;
    if (receiptVal && receiptVal.startsWith('data:image/') && api.saveReceipt) {
      try { receiptVal = await api.saveReceipt(txId, receiptVal); } catch { /* keep inline fallback */ }
    }
    if (oldReceipt && !oldReceipt.startsWith('data:image/') && oldReceipt !== receiptVal) {
      api.deleteReceipt?.(oldReceipt).catch(() => {});
    }
    const rec = {
      type: tm.type, amount, categoryId: tm.cat, date: tm.date, note: $('#txNote').value.trim(),
      accountId: $('#txAccount')?.value || undefined,
      contactId: $('#txContact')?.value || undefined,
      receipt: receiptVal,
    };
    if (tm.editing) {
      Object.assign(tm.editing, rec);
      if (!rec.accountId) delete tm.editing.accountId;
      if (!rec.contactId) delete tm.editing.contactId;
      if (!rec.receipt) delete tm.editing.receipt;
    } else {
      state.data.transactions.push({ id: txId, createdAt: Date.now(), ...rec });
      if ($('#txSplitBox')?.style.display !== 'none' && tm.type === 'expense') {
        const cnt = Math.max(2, Math.floor(Number($('#txSplitCount')?.value) || 2));
        const share = Math.round((amount / cnt) * 100) / 100;
        const names = ($('#txSplitNames')?.value || '').split(/[،,]/).map(s => s.trim()).filter(Boolean);
        const debts = state.data.debts || (state.data.debts = []);
        for (let i = 0; i < cnt - 1; i++) {
          const friend = names[i] || (isFa() ? `نفر ${dg(i + 1)}` : `Friend ${i + 1}`);
          debts.push({ id: uid(), title: `${friend} (${rec.note || catName(catById(tm.cat))})`, amount: share, due: rec.date, kind: 'receivable', status: 'open' });
        }
      }
    }
    tm.lastType = tm.type;
    persist(); closeModal('#txModal');
    // jump to the month of the saved transaction so the user sees it
    const p = Cal.split(rec.date); state.month = { y: p.y, m: p.m };
    render();
    toast(tm.editing ? t('changesSaved') : t('added', typeName(tm.type), money(amount)));
  }
  function deleteTx(id) {
    const i = state.data.transactions.findIndex(x => x.id === id);
    if (i < 0) return;
    const [removed] = state.data.transactions.splice(i, 1);
    persist(); render();
    toast(t('txDeleted'), { action: { label: t('undo'), fn: () => { state.data.transactions.push(removed); persist(); render(); } } });
  }
  $('#txSave').onclick = saveTx;
  $('#txDelete').onclick = () => { closeModal('#txModal'); deleteTx(tm.editing.id); };
  $('#addBtn').onclick = () => openTxModal();
  $('#txModal').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target?.tagName !== 'TEXTAREA') { e.preventDefault(); saveTx(); } });

  // ---------- category modal ----------
  const cm = { editing: null, type: 'expense', icon: '✨', color: PALETTE[9], fromTx: false };
  function openCatModal(c, type, fromTx = false) {
    cm.editing = c; cm.fromTx = fromTx;
    cm.type = c ? c.type : type;
    cm.icon = c ? c.icon : '✨';
    cm.color = c ? c.color : PALETTE[Math.floor(Math.random() * PALETTE.length)];
    $('#catModalTitle').textContent = c ? t('editCat') : t('newCatOf', typeName(cm.type));
    $('#catName').value = c ? catName(c) : '';
    $('#catDelete').style.display = c ? '' : 'none';
    renderCatPickers();
    openModal('#catModal');
    setTimeout(() => $('#catName').focus(), 60);
  }
  function renderCatPickers() {
    $('#catEmoji').innerHTML = EMOJIS.map(e => `<button class="${e === cm.icon ? 'on' : ''}">${e}</button>`).join('');
    $$('#catEmoji button').forEach(b => b.onclick = () => { cm.icon = b.textContent; renderCatPickers(); });
    $('#catColor').innerHTML = PALETTE.map(c => `<button class="${c === cm.color ? 'on' : ''}" style="background:${c};color:${c}" data-c="${c}"></button>`).join('');
    $$('#catColor button').forEach(b => b.onclick = () => { cm.color = b.dataset.c; renderCatPickers(); });
  }
  function saveCat() {
    const name = $('#catName').value.trim();
    if (!name) return toast(t('catNameReq'), { error: true });
    if (state.data.categories.some(c => c.type === cm.type && catName(c) === name && c !== cm.editing)) return toast(t('catExists'), { error: true });
    if (cm.editing) {
      const c = cm.editing;
      // renaming a built-in category turns it into a custom name in every language
      if (name !== catName(c)) { c.name = name; delete c.key; }
      Object.assign(c, { icon: cm.icon, color: cm.color });
    } else {
      const c = { id: uid(), name, type: cm.type, icon: cm.icon, color: cm.color };
      state.data.categories.push(c);
      if (cm.fromTx) tm.cat = c.id;
    }
    persist(); closeModal('#catModal');
    if (cm.fromTx) renderChips();
    render(); toast(t('catSaved'));
  }
  $('#catSave').onclick = saveCat;
  $('#catModal').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveCat(); } });
  $('#catDelete').onclick = async () => {
    const c = cm.editing;
    const used = state.data.transactions.filter(x => x.categoryId === c.id);
    const others = state.data.categories.filter(x => x.type === c.type && x.id !== c.id);
    if (!others.length) return toast(t('keepOne'), { error: true });
    if (used.length) {
      const target = others.find(x => x.key === 'other') || others[0];
      const ok = await confirmBox(t('delCatTitle'), t('delCatText', dg(used.length), catName(c), catName(target)), [
        { label: t('cancel'), value: false }, { label: t('delMove'), value: true, cls: 'danger' }]);
      if (!ok) return;
      used.forEach(x => x.categoryId = target.id);
    }
    state.data.categories = state.data.categories.filter(x => x.id !== c.id);
    persist(); closeModal('#catModal'); render(); toast(t('catDeleted'));
  };

  // ---------- export / import ----------
  const stamp = () => { const p = TD(); return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; };
  function askPassword(title) {
    return new Promise(resolve => {
      const m = document.createElement('div');
      m.className = 'overlay open'; m.style.zIndex = '1100';
      m.innerHTML = `<div class="modal small-modal"><div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-x>×</button></div><form><div class="field"><label>${isFa() ? 'رمز عبور' : 'Password'}</label><input type="password" autocomplete="off" required /></div><div class="modal-foot"><button type="button" class="btn soft" data-x>${t('cancel')}</button><button type="submit" class="btn primary">${t('save')}</button></div></form></div>`;
      document.body.appendChild(m);
      const done = v => { m.remove(); resolve(v); };
      m.querySelectorAll('[data-x]').forEach(b => b.onclick = () => done(null));
      m.addEventListener('mousedown', e => { if (e.target === m) done(null); });
      m.querySelector('form').onsubmit = e => { e.preventDefault(); done(m.querySelector('input').value); };
      m.querySelector('input').focus();
    });
  }
  const toB64 = u8 => {
    let bin = '';
    for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function deriveAesKey(password, salt, usage) {
    const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, [usage]);
  }
  async function encryptBackup(obj, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(password, salt, 'encrypt');
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
    return JSON.stringify({ app: 'dodota-encrypted', v: 1, salt: toB64(salt), iv: toB64(iv), cipher: toB64(cipher) }, null, 2);
  }
  async function decryptBackup(env, password) {
    const key = await deriveAesKey(password, fromB64(env.salt), 'decrypt');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(env.iv) }, key, fromB64(env.cipher));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  $('#expJson').onclick = async () => {
    const r = await api.exportFile({ kind: 'json', lang, defaultName: `dodota-backup-${stamp()}.json`, content: JSON.stringify({ app: 'dodota', exportedAt: new Date().toISOString(), ...state.data }, null, 2) });
    if (r.ok) toast(t('backupSaved'));
  };
  $('#expEnc').onclick = async () => {
    const pass = await askPassword(isFa() ? 'رمزگذاری فایل پشتیبان' : 'Encrypt Backup');
    if (!pass) return;
    const content = await encryptBackup({ app: 'dodota', exportedAt: new Date().toISOString(), ...state.data }, pass);
    const r = await api.exportFile({ kind: 'json', lang, defaultName: `dodota-encrypted-${stamp()}.json`, content });
    if (r.ok) toast(t('backupSaved'));
  };
  $('#expCsv').onclick = async () => {
    const head = t('csvHead');
    const rows = sortTx(state.data.transactions).reverse().map(x => [J.format(x.date), x.date, isFa() ? typeName(x.type) : x.type, catName(catById(x.categoryId)), x.amount, x.note]);
    const csv = '﻿' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n');
    const r = await api.exportFile({ kind: 'csv', lang, defaultName: `dodota-${stamp()}.csv`, content: csv });
    if (r.ok) toast(t('csvSaved'));
  };

  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const delim = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim()));
  }

  function importCSV(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error(t('emptyFile'));
    const ci = Core.detectCsvColumns(rows[0]);
    if (ci.date < 0 || (ci.amount < 0 && ci.debit < 0 && ci.credit < 0)) throw new Error(t('noCols'));
    let added = 0, skipped = 0, newCats = 0;
    for (const r of rows.slice(1)) {
      const date = J.parse(r[ci.date] || '');
      const parsed = date ? Core.parseCsvRowAmount(r, ci, state.data.settings.currency) : null;
      if (!date || !parsed) { skipped++; continue; }
      const { amount: amt, type } = parsed;
      const cname = (ci.cat >= 0 ? r[ci.cat] : '').trim().slice(0, 40);
      // match custom names, or a built-in category in either language
      let cat = cname
        ? state.data.categories.find(c => c.type === type && (c.name === cname || (c.key && DEFAULT_CATS[c.key] && (DEFAULT_CATS[c.key].fa === cname || DEFAULT_CATS[c.key].en === cname))))
        : state.data.categories.find(c => c.type === type && c.key === 'other');
      if (!cat) {
        cat = { id: uid(), name: cname || DEFAULT_CATS.other[lang], type, icon: '✨', color: PALETTE[state.data.categories.length % PALETTE.length] };
        state.data.categories.push(cat); newCats++;
      }
      state.data.transactions.push({ id: uid(), createdAt: Date.now(), type, amount: amt, categoryId: cat.id, date, note: ci.note >= 0 ? (r[ci.note] || '').trim().slice(0, 200) : '' });
      added++;
    }
    return { added, skipped, newCats };
  }

  $('#impBtn').onclick = async () => {
    const f = await api.importFile(lang);
    if (!f.ok) return;
    try {
      if (f.ext === '.json') {
        let parsed = JSON.parse(f.content);
        if (parsed && parsed.app === 'dodota-encrypted' && parsed.cipher) {
          const pass = await askPassword(isFa() ? 'رمز فایل پشتیبان را وارد کنید' : 'Enter backup password');
          if (!pass) return;
          try { parsed = await decryptBackup(parsed, pass); }
          catch { throw new Error(isFa() ? 'رمز عبور اشتباه است یا فایل خراب شده.' : 'Wrong password or corrupted file.'); }
        }
        const d = cleanData(parsed);
        if (!d) throw new Error(t('badBackup'));
        const mode = await confirmBox(t('impTitle'), t('impText', dg(d.transactions.length), f.name), [
          { label: t('cancel'), value: null }, { label: t('merge'), value: 'merge' }, { label: t('replace'), value: 'replace', cls: 'danger' }]);
        if (!mode) return;
        migrate(d);
        if (mode === 'replace') {
          // keep this device's language, calendar and currency choices
          state.data = {
            version: 1,
            settings: { ...state.data.settings, theme: d.settings.theme, openingBalance: d.settings.openingBalance || 0 },
            categories: d.categories,
            transactions: d.transactions,
            installments: d.installments,
            budgets: d.budgets,
            checks: d.checks,
            debts: d.debts,
            assets: d.assets,
            accounts: d.accounts,
            transfers: d.transfers,
            contacts: d.contacts,
            recurring: d.recurring,
            invoices: d.invoices,
            products: d.products,
            templates: d.templates,
            goals: d.goals,
          };
        } else {
          const cats = new Set(state.data.categories.map(c => c.id));
          d.categories.forEach(c => { if (!cats.has(c.id)) state.data.categories.push(c); });
          const ids = new Set(state.data.transactions.map(x => x.id));
          let n = 0; d.transactions.forEach(x => { if (!ids.has(x.id)) { state.data.transactions.push(x); n++; } });
          for (const key of ['installments', 'budgets', 'checks', 'debts', 'assets', 'accounts', 'transfers', 'contacts', 'recurring', 'invoices', 'products', 'templates', 'goals']) {
            const target = state.data[key] || (state.data[key] = []);
            const seen = new Set(target.map(x => x.id));
            (d[key] || []).forEach(x => { if (!seen.has(x.id)) target.push(x); });
          }
          toast(t('merged', dg(n)));
        }
        applyTheme(); persist(); render();
        if (mode === 'replace') toast(t('restored'));
      } else {
        const r = importCSV(f.content);
        persist(); render();
        toast(t('csvDone', dg(r.added), r.newCats ? dg(r.newCats) : 0, r.skipped ? dg(r.skipped) : 0));
      }
    } catch (e) {
      toast(e instanceof SyntaxError ? t('unreadable') : e.message, { error: true });
    }
  };

  // ---------- first-run welcome ----------
  function syncWelcome() {
    const s = state.data.settings;
    $$('#wLang button').forEach(b => b.classList.toggle('on', b.dataset.v === s.lang));
    $$('#wCal button').forEach(b => b.classList.toggle('on', b.dataset.v === s.calendar));
    syncWelcomeCurrency();
    if ($('#wOpeningBalance')) $('#wOpeningBalance').value = s.openingBalance ? String(s.openingBalance) : '';
  }
  const syncWelcomeCurrency = bindCurrencyPicker('#wCurrency', '#wCurCustom', () => { persist(); render(); });
  $$('#wLang button').forEach(b => b.onclick = () => { setLang(b.dataset.v); syncWelcome(); });
  $$('#wCal button').forEach(b => b.onclick = () => { setCalendar(b.dataset.v); syncWelcome(); });
  $('#wStart').onclick = () => {
    const v = Number($('#wOpeningBalance')?.value);
    state.data.settings.openingBalance = Number.isFinite(v) && v >= 0 && v <= 1e15 ? v : 0;
    state.data.settings.onboarded = true; persist(); closeModal('#welcomeModal'); render();
  };
  function showWelcome() { syncWelcome(); openModal('#welcomeModal'); }

  document.addEventListener('click', e => { if (e.target.closest('.js-add')) openTxModal(); });

  function showHelpModal() {
    const existing = $('#helpModalOverlay');
    if (existing) { existing.remove(); return; }
    const m = document.createElement('div');
    m.id = 'helpModalOverlay';
    m.className = 'overlay open';
    m.style.zIndex = '1100';
    const items = isFa() ? [
      ['Ctrl + N', 'ثبت سریع تراکنش جدید'],
      ['Ctrl + F', 'جستجو در صفحه تراکنش‌ها'],
      ['Esc', 'بستن پنجره‌های باز'],
      ['?', 'نمایش همین راهنما و میان‌برها'],
      ['#هشتگ', 'افزودن برچسب پروژه در شرح تراکنش (مثلاً #سفر) و فیلتر با یک کلیک'],
      ['چسباندن پیامک بانکی', 'در فرم ثبت تراکنش، متن پیامک واریز/برداشت را جای‌گذاری کنید تا خودکار پر شود'],
      ['ماشین‌حساب وام', 'در بخش امور مالی ← اقساط، قسط ماهانه و سود کل را محاسبه و ذخیره کنید'],
    ] : [
      ['Ctrl + N', 'Quick add a new transaction'],
      ['Ctrl + F', 'Focus search in Transactions view'],
      ['Esc', 'Close open modals'],
      ['?', 'Toggle this help & shortcuts modal'],
      ['#hashtag', 'Tag projects in transaction notes (e.g. #trip) and filter in 1 click'],
      ['Bank SMS Paste', 'Paste bank SMS text in the transaction modal to auto-fill fields'],
      ['Loan Calculator', 'In Finance → Installments, compute monthly payment & total interest'],
    ];
    m.innerHTML = `<div class="modal small-modal">
      <div class="modal-head"><h3>${isFa() ? 'راهنما و میان‌برهای صفحه‌کلید' : 'Help & Keyboard Shortcuts'}</h3><button class="icon-btn" data-x>×</button></div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
        ${items.map(([k, d]) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 10px;border-radius:10px;background:var(--surface-2)"><kbd style="padding:3px 8px;border-radius:6px;border:1px solid var(--border);background:var(--surface);font-size:12px;white-space:nowrap">${esc(k)}</kbd><span style="font-size:13px;text-align:start;flex:1">${esc(d)}</span></div>`).join('')}
      </div>
    </div>`;
    document.body.appendChild(m);
    const close = () => m.remove();
    m.querySelector('[data-x]').onclick = close;
    m.addEventListener('mousedown', e => { if (e.target === m) close(); });
  }
  $('#helpBtn')?.addEventListener('click', showHelpModal);

  // ---------- keyboard ----------
  document.addEventListener('keydown', e => {
    if ($('#financeLockScreen')?.classList.contains('visible')) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'ی' || e.code === 'KeyN')) { e.preventDefault(); openTxModal(); }
    if (e.key === 'Escape') {
      $$('.overlay.open').forEach(o => {
        if (o.id === 'helpModalOverlay') o.remove();
        else if (o.id) closeModal('#' + o.id);
        else o.remove();
      });
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyF' && state.view === 'transactions') { e.preventDefault(); $('#fSearch').focus(); }
    const tag = document.activeElement?.tagName;
    if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '?' || (e.key === '/' && e.shiftKey)) && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
      e.preventDefault();
      showHelpModal();
    }
  });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 120); });

  // ---------- boot ----------
  (async () => {
    let d = cleanData(await api.load().catch(() => null));
    if (!d) { d = defaultData(); await api.save(d); }
    state.data = migrate(d);
    applyLang();
    applyTheme();
    resetToToday();
    go('dashboard');
    if (!state.data.settings.onboarded) showWelcome();
    window.DoDoTaFinance?.init({
      get data() { return state.data; },
      get lang() { return lang; },
      persist,
      render,
      toast,
      confirm: confirmBox,
      catName,
      monthTx: () => monthTx(),
      formatDate: iso => (iso && ISO_DATE.test(iso) ? shortDate(iso) : (iso || '—')),
      addTx: ({ type, amount, categoryKey, categoryId, accountId, contactId, date, note }) => {
        const cats = state.data.categories || [];
        const cat = (categoryId && cats.find(c => c.id === categoryId))
          || cats.find(c => c.type === type && c.key === categoryKey)
          || cats.find(c => c.type === type);
        const row = {
          id: uid(),
          createdAt: Date.now(),
          type: type === 'income' ? 'income' : 'expense',
          amount: Number(amount),
          categoryId: cat ? cat.id : '',
          date: date && ISO_DATE.test(date) ? date : Cal.todayISO(),
          note: String(note || '').slice(0, 200),
        };
        if (accountId) row.accountId = accountId;
        if (contactId) row.contactId = contactId;
        state.data.transactions.push(row);
      },
      go: (v) => go(v),
      get view() { return state.view; },
    });
    $('#startupScreen')?.remove();
    const handleSharedText = txt => {
      if (!txt || typeof txt !== 'string') return;
      openTxModal();
      applyBankSmsText(txt);
    };
    window.addEventListener('dodota-share', e => handleSharedText(e.detail));
    const urlShared = new URLSearchParams(location.search).get('text') || new URLSearchParams(location.search).get('shared');
    if (window.__DODOTA_SHARED_TEXT__) { handleSharedText(window.__DODOTA_SHARED_TEXT__); delete window.__DODOTA_SHARED_TEXT__; }
    else if (urlShared) handleSharedText(urlShared);
    if (api.saveReceipt) {
      let migrated = false;
      for (const tx of state.data.transactions) {
        if (typeof tx.receipt === 'string' && tx.receipt.startsWith('data:image/')) {
          try { tx.receipt = await api.saveReceipt(tx.id, tx.receipt); migrated = true; } catch { /* keep inline */ }
        }
      }
      if (migrated) persist();
    }
  })();
})();
