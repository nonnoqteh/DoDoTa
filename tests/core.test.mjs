import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

function loadBrowserScripts(files) {
  const win = { window: null };
  win.window = win;
  const ctx = vm.createContext(win);
  for (const rel of files) {
    const code = fs.readFileSync(path.resolve(rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx;
}

const { J, Cal } = loadBrowserScripts(['ui/jalali.js', 'ui/calendar.js']);
const plain = obj => JSON.parse(JSON.stringify(obj));

test('Jalali <-> Gregorian round-trip and Nowruz', () => {
  assert.deepEqual(plain(J.toJ('2026-03-21')), { jy: 1405, jm: 1, jd: 1 });
  assert.equal(J.toISO(1405, 1, 1), '2026-03-21');
  assert.equal(J.format('2026-03-21'), '1405/01/01');
  assert.deepEqual(plain(J.toJ('2026-12-15')), { jy: 1405, jm: 9, jd: 24 });
});

test('Jalali leap years and month lengths', () => {
  assert.equal(J.isLeap(1403), true);
  assert.equal(J.monthLength(1403, 12), 30);
  assert.equal(J.isLeap(1404), false);
  assert.equal(J.monthLength(1404, 12), 29);
});

test('J.parse handles Persian digits, Gregorian dates, and invalid inputs', () => {
  assert.equal(J.parse('۱۴۰۵/۰۹/۲۴'), '2026-12-15');
  assert.equal(J.parse('1405-1-1'), '2026-03-21');
  assert.equal(J.parse('2026-12-15'), '2026-12-15');
  assert.equal(J.parse('1404/12/30'), null);
  assert.equal(J.parse('not-a-date'), null);
});

test('J.addDays crosses month and year boundaries accurately', () => {
  assert.equal(J.addDays('2026-03-20', 1), '2026-03-21');
  assert.equal(J.addDays('2026-03-21', -1), '2026-03-20');
});

test('Cal switches between Jalali and Gregorian modes', () => {
  Cal.set('jalali', 'fa');
  assert.equal(Cal.format('2026-03-21'), '1405/01/01');
  assert.deepEqual(plain(Cal.split('2026-03-21')), { y: 1405, m: 1, d: 1 });

  Cal.set('gregorian', 'en');
  assert.equal(Cal.format('2026-03-21'), '2026-03-21');
  assert.deepEqual(plain(Cal.split('2026-03-21')), { y: 2026, m: 3, d: 21 });
  assert.equal(Cal.monthLength(2024, 2), 29);
  assert.equal(Cal.monthLength(2025, 2), 28);
});

test('Account balance calculation handles opening balance, transactions, and transfers', () => {
  const accA = { id: 'a1', balance: 1000 };
  const accB = { id: 'a2', balance: 500 };
  const txs = [
    { id: 't1', type: 'income', amount: 400, accountId: 'a1' },
    { id: 't2', type: 'expense', amount: 150, accountId: 'a1' },
    { id: 't3', type: 'expense', amount: 50, accountId: 'a2' },
  ];
  const transfers = [{ id: 'tr1', fromId: 'a1', toId: 'a2', amount: 250 }];

  const calcBal = acc => {
    let bal = Number(acc.balance) || 0;
    for (const tx of txs) if (tx.accountId === acc.id) bal += tx.type === 'income' ? tx.amount : -tx.amount;
    for (const tr of transfers) {
      if (tr.toId === acc.id) bal += tr.amount;
      if (tr.fromId === acc.id) bal -= tr.amount;
    }
    return bal;
  };

  assert.equal(calcBal(accA), 1000 + 400 - 150 - 250);
  assert.equal(calcBal(accB), 500 - 50 + 250);
});

test('csvCell neutralizes formula injection prefixes', () => {
  const csvCell = v => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  assert.equal(csvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(csvCell('+cmd|calc'), "'+cmd|calc");
  assert.equal(csvCell('normal, "note"'), '"normal, ""note"""');
});

test('Invoice total floors at 0 and handles discounts', () => {
  const calcInvoice = (items, discount) => {
    const sub = items.reduce((s, it) => s + it.qty * it.price, 0);
    return Math.max(0, sub - (Number(discount) || 0));
  };
  assert.equal(calcInvoice([{ qty: 2, price: 150 }, { qty: 1, price: 50 }], 40), 310);
  assert.equal(calcInvoice([{ qty: 1, price: 100 }], 250), 0);
});

test('Jalali recurring yearly date clamps leap-day 1403/12/30 to 1404/12/29', () => {
  const iso1403 = J.toISO(1403, 12, 30);
  const jNext = J.toJ(iso1403);
  const d = Math.min(jNext.jd, J.monthLength(jNext.jy + 1, jNext.jm));
  const nextIso = J.toISO(jNext.jy + 1, jNext.jm, d);
  assert.deepEqual(plain(J.toJ(nextIso)), { jy: 1404, jm: 12, jd: 29 });
});

test('Receipt validation accepts safe filenames and valid data URLs, rejects traversal', () => {
  const SAFE_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{1,420000}$/;
  const SAFE_RECEIPT_FILE = /^[A-Za-z0-9_-]{1,64}\.(jpg|jpeg|png|webp)$/;
  const isValidReceipt = v => typeof v === 'string' && (SAFE_IMG.test(v) || SAFE_RECEIPT_FILE.test(v));

  assert.equal(isValidReceipt('tx_abc-123.jpg'), true);
  assert.equal(isValidReceipt('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(isValidReceipt('../secret.jpg'), false);
  assert.equal(isValidReceipt('tx1.svg'), false);
  assert.equal(isValidReceipt('data:text/html;base64,PGI+'), false);
});
