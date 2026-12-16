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

const { J, Cal, DoDoTaCore } = loadBrowserScripts(['ui/core.js', 'ui/jalali.js', 'ui/calendar.js']);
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

test('DoDoTaCore.calcAccountBalance handles opening balance, transactions, and transfers', () => {
  const accA = { id: 'a1', balance: 1000 };
  const accB = { id: 'a2', balance: 500 };
  const txs = [
    { id: 't1', type: 'income', amount: 400, accountId: 'a1' },
    { id: 't2', type: 'expense', amount: 150, accountId: 'a1' },
    { id: 't3', type: 'expense', amount: 50, accountId: 'a2' },
  ];
  const transfers = [{ id: 'tr1', fromId: 'a1', toId: 'a2', amount: 250 }];

  assert.equal(DoDoTaCore.calcAccountBalance(accA, txs, transfers), 1000);
  assert.equal(DoDoTaCore.calcAccountBalance(accB, txs, transfers), 700);
});

test('DoDoTaCore.csvCell neutralizes formula injection prefixes', () => {
  assert.equal(DoDoTaCore.csvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(DoDoTaCore.csvCell('+cmd|calc'), "'+cmd|calc");
  assert.equal(DoDoTaCore.csvCell('normal, "note"'), '"normal, ""note"""');
});

test('DoDoTaCore.calcInvoiceTotal floors at 0 and handles discounts', () => {
  assert.equal(DoDoTaCore.calcInvoiceTotal([{ qty: 2, price: 150 }, { qty: 1, price: 50 }], 40), 310);
  assert.equal(DoDoTaCore.calcInvoiceTotal([{ qty: 1, price: 100 }], 250), 0);
});

test('Jalali recurring yearly date clamps leap-day 1403/12/30 to 1404/12/29', () => {
  const iso1403 = J.toISO(1403, 12, 30);
  const jNext = J.toJ(iso1403);
  const d = Math.min(jNext.jd, J.monthLength(jNext.jy + 1, jNext.jm));
  const nextIso = J.toISO(jNext.jy + 1, jNext.jm, d);
  assert.deepEqual(plain(J.toJ(nextIso)), { jy: 1404, jm: 12, jd: 29 });
});

test('DoDoTaCore.isValidReceipt accepts safe filenames and valid data URLs, rejects traversal', () => {
  assert.equal(DoDoTaCore.isValidReceipt('tx_abc-123.jpg'), true);
  assert.equal(DoDoTaCore.isValidReceipt('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(DoDoTaCore.isValidReceipt('../secret.jpg'), false);
  assert.equal(DoDoTaCore.isValidReceipt('tx1.svg'), false);
  assert.equal(DoDoTaCore.isValidReceipt('data:text/html;base64,PGI+'), false);
});

test('DoDoTaCore.cleanData sanitizes untrusted inputs and preserves accounting arrays', () => {
  const cleaned = plain(DoDoTaCore.cleanData({
    settings: { currency: 'USD', theme: 'light', biometricEnabled: true, lang: 'en', calendar: 'gregorian' },
    categories: [
      { id: 'c1', name: 'Food', type: 'expense', icon: '<script>', color: '#112233' },
      { id: 'bad id!', name: 'Bad', type: 'expense' },
    ],
    transactions: [
      { id: 'tx1', type: 'expense', amount: 25.5, date: '2026-12-15', categoryId: 'c1', receipt: 'tx1.jpg' },
      { id: 'tx2', type: 'expense', amount: -5, date: '2026-12-15', categoryId: 'c1' },
      { id: 'tx3', type: 'income', amount: 100, date: 'bad-date', categoryId: 'c1' },
    ],
    accounts: [{ id: 'a1', name: 'Cash', kind: 'cash', balance: 500 }],
    invoices: [{ id: 'i1', number: 'INV-1', date: '2026-12-15', items: [{ name: 'Item', qty: 2, price: 50 }] }],
  }));

  assert.equal(cleaned.settings.biometricEnabled, true);
  assert.equal(cleaned.categories.length, 1);
  assert.equal(cleaned.categories[0].icon, '✨');
  assert.equal(cleaned.transactions.length, 1);
  assert.equal(cleaned.transactions[0].receipt, 'tx1.jpg');
  assert.equal(cleaned.accounts.length, 1);
  assert.equal(cleaned.invoices[0].items.length, 1);
});

test('DoDoTaCore.calcInvoiceTotal applies taxRate after discount and cleanData keeps products', () => {
  assert.equal(DoDoTaCore.calcInvoiceTotal([{ qty: 2, price: 500 }], 100, 9), 981);
  assert.equal(DoDoTaCore.calcInvoiceTotal([{ qty: 1, price: 100 }], 150, 10), 0);

  const cleaned = plain(DoDoTaCore.cleanData({
    categories: [],
    transactions: [],
    products: [{ id: 'p1', name: 'Widget', sku: 'W-1', price: 250, stock: 10, minStock: 3, unit: 'pcs' }],
    invoices: [{ id: 'i1', number: 'INV-1', date: '2026-12-15', discount: 50, taxRate: 9, items: [{ name: 'Widget', qty: 2, price: 250 }] }],
  }));
  assert.equal(cleaned.products.length, 1);
  assert.equal(cleaned.products[0].stock, 10);
  assert.equal(cleaned.invoices[0].taxRate, 9);
});

test('J.parse and DoDoTaCore.cleanData reject impossible Gregorian dates like Feb 30', () => {
  assert.equal(J.parse('2026-02-30'), null);
  assert.equal(J.parse('2024-02-29'), '2024-02-29');
  assert.equal(J.parse('2025-02-29'), null);

  const cleaned = plain(DoDoTaCore.cleanData({
    categories: [],
    transactions: [
      { id: 'ok', type: 'expense', amount: 10, date: '2026-02-28' },
      { id: 'bad1', type: 'expense', amount: 10, date: '2026-02-30' },
      { id: 'bad2', type: 'expense', amount: 10, date: '2026-04-31' },
    ],
  }));
  assert.deepEqual(cleaned.transactions.map(x => x.id), ['ok']);
});

test('DoDoTaCore.parseBankSms parses Iranian bank deposit and withdrawal SMS', () => {
  const dep = DoDoTaCore.parseBankSms('بانک ملت\nواریز مبلغ ۲,۵۰۰,۰۰۰ ریال به حساب **1234\nمانده: ۵,۰۰۰,۰۰۰ ریال', 'toman');
  assert.equal(dep.type, 'income');
  assert.equal(dep.amount, 250000);
  assert.equal(dep.bank, 'ملت');
  assert.equal(dep.cardLast4, '1234');

  const wd = DoDoTaCore.parseBankSms('بلوبانک\nبرداشت 150,000 تومان\nکارت: ****9876', 'toman');
  assert.equal(wd.type, 'expense');
  assert.equal(wd.amount, 150000);
  assert.equal(wd.bank, 'بلوبانک');
  assert.equal(wd.cardLast4, '9876');

  assert.equal(DoDoTaCore.parseBankSms('سلام، حالت چطوره؟', 'toman'), null);
});

import { patchAndroidManifest, patchMainActivity } from '../scripts/android-share-patch.mjs';

test('DoDoTaCore parses Iranian bank statement CSV with debit/credit columns and Rial conversion', () => {
  const ci = DoDoTaCore.detectCsvColumns(['تاریخ تراکنش', 'شرح', 'گردش بدهکار (ریال)', 'گردش بستانکار (ریال)']);
  assert.equal(ci.date, 0);
  assert.equal(ci.note, 1);
  assert.equal(ci.debit, 2);
  assert.equal(ci.credit, 3);
  assert.equal(ci.isRial, true);

  assert.deepEqual(plain(DoDoTaCore.parseCsvRowAmount(['1405/09/24', 'خرید کارتخوان', '250,000', '0'], ci, 'toman')), { amount: 25000, type: 'expense' });
  assert.deepEqual(plain(DoDoTaCore.parseCsvRowAmount(['1405/09/24', 'واریز حقوق', '0', '50,000,000'], ci, 'toman')), { amount: 5000000, type: 'income' });
});

test('Android Share Intent patcher injects SEND filter and MainActivity handler idempotently', () => {
  const sampleManifest = '<manifest><application><activity android:name=".MainActivity"></activity></application></manifest>';
  const patchedXml = patchAndroidManifest(sampleManifest);
  assert.ok(patchedXml.includes('android.intent.action.SEND'));
  assert.ok(patchedXml.includes('android:launchMode="singleTask"'));
  assert.equal(patchAndroidManifest(patchedXml), patchedXml);

  const sampleKt = 'package ir.dodota.app\nclass MainActivity : TauriActivity()';
  const patchedKt = patchMainActivity(sampleKt);
  assert.ok(patchedKt.includes('__DODOTA_SHARED_TEXT__'));
  assert.ok(patchedKt.includes('JSONObject.quote'));
  assert.equal(patchMainActivity(patchedKt), patchedKt);
});

test('DoDoTaCore.calcTotalBalance adds optional openingBalance and cleanData sanitizes it', () => {
  const txs = [
    { type: 'income', amount: 500 },
    { type: 'expense', amount: 200 },
  ];
  assert.equal(DoDoTaCore.calcTotalBalance(txs, 0), 300);
  assert.equal(DoDoTaCore.calcTotalBalance(txs, 1000), 1300);

  const valid = plain(DoDoTaCore.cleanData({ settings: { openingBalance: 2500 }, categories: [], transactions: [] }));
  assert.equal(valid.settings.openingBalance, 2500);

  const invalid = plain(DoDoTaCore.cleanData({ settings: { openingBalance: -100 }, categories: [], transactions: [] }));
  assert.equal(invalid.settings.openingBalance, 0);
});

test('DoDoTaCore.evalAmountExpr evaluates safe math expressions and rejects invalid/div0', () => {
  assert.equal(DoDoTaCore.evalAmountExpr('45000 + 120000 - 15000'), 150000);
  assert.equal(DoDoTaCore.evalAmountExpr('۲ * ۵۰۰۰۰'), 100000);
  assert.equal(DoDoTaCore.evalAmountExpr('(100 + 50) / 3'), 50);
  assert.equal(DoDoTaCore.evalAmountExpr('100 / 0'), null);
  assert.equal(DoDoTaCore.evalAmountExpr('alert(1)'), null);
});

test('DoDoTaCore.parseQuickEntry extracts type, amount, date, category, and note', () => {
  const snapp = DoDoTaCore.parseQuickEntry('اسنپ ۸۵ هزار دیروز', 'toman', '2026-12-16', J.addDays);
  assert.equal(snapp.type, 'expense');
  assert.equal(snapp.amount, 85000);
  assert.equal(snapp.date, '2026-12-15');
  assert.equal(snapp.categoryKey, 'transport');
  assert.equal(snapp.note, 'اسنپ');

  const sal = DoDoTaCore.parseQuickEntry('حقوق ۳۰ میلیون', 'toman', '2026-12-16', J.addDays);
  assert.equal(sal.type, 'income');
  assert.equal(sal.amount, 30000000);
  assert.equal(sal.categoryKey, 'salary');
});

test('DoDoTaCore.cleanData preserves templates and goals', () => {
  const cleaned = plain(DoDoTaCore.cleanData({
    categories: [],
    transactions: [],
    templates: [{ id: 'tp1', title: 'Coffee', type: 'expense', amount: 50000, categoryId: 'c1' }],
    goals: [{ id: 'g1', title: 'Laptop', target: 50000000, saved: 12000000, due: '2027-03-01' }],
  }));
  assert.equal(cleaned.templates.length, 1);
  assert.equal(cleaned.goals[0].saved, 12000000);
});

test('DoDoTaCore.extractHashtags extracts unique Persian and English tags', () => {
  assert.deepEqual(plain(DoDoTaCore.extractHashtags('خرید بلیت #سفر_شمال و #travel #سفر_شمال')), ['#سفر_شمال', '#travel']);
  assert.deepEqual(plain(DoDoTaCore.extractHashtags('بدون هشتگ')), []);
});

test('DoDoTaCore.calcLoanSchedule computes zero-interest and standard annuity loans', () => {
  const zero = plain(DoDoTaCore.calcLoanSchedule(12000000, 0, 12));
  assert.equal(zero.monthly, 1000000);
  assert.equal(zero.totalPayment, 12000000);
  assert.equal(zero.totalInterest, 0);

  const loan = plain(DoDoTaCore.calcLoanSchedule(100000000, 24, 12));
  assert.ok(loan.monthly > 9000000 && loan.monthly < 10000000);
  assert.ok(Math.abs(loan.totalPayment - loan.monthly * 12) < 1);
  assert.ok(Math.abs(loan.totalInterest - (loan.totalPayment - 100000000)) < 0.01);
});

test('DoDoTaCore.calcNetWorth combines balance, assets, receivables, and payables', () => {
  const nw = DoDoTaCore.calcNetWorth({
    settings: { openingBalance: 1000 },
    transactions: [{ type: 'income', amount: 500 }],
    assets: [{ quantity: 2, price: 300 }],
    checks: [
      { kind: 'in', amount: 400, status: 'open' },
      { kind: 'out', amount: 200, status: 'open' },
      { kind: 'out', amount: 999, status: 'paid' },
    ],
    debts: [
      { kind: 'receivable', amount: 300, status: 'open' },
      { kind: 'payable', amount: 100, status: 'open' },
    ],
    installments: [
      { total: 1000, count: 10, paid: 4 },
    ],
  });
  // balance 1500 + assets 600 + checks(+400 -200) + debts(+300 -100) - remaining installments(600) = 1900
  assert.equal(nw, 1900);
});

test('DoDoTaCore.calcCashflowForecast projects 30-day expected cashflow', () => {
  const cf = plain(DoDoTaCore.calcCashflowForecast({
    settings: { openingBalance: 5000 },
    transactions: [],
    checks: [
      { kind: 'in', amount: 2000, due: '2026-12-20', status: 'open' },
      { kind: 'out', amount: 1000, due: '2026-12-25', status: 'open' },
      { kind: 'out', amount: 9999, due: '2027-03-01', status: 'open' },
    ],
    recurring: [
      { type: 'expense', amount: 500, nextDate: '2026-12-18', active: true },
    ],
    installments: [
      { total: 1200, count: 4, paid: 1, due: '2026-12-22' },
    ],
  }, '2026-12-16', '2027-01-15'));
  assert.equal(cf.current, 5000);
  assert.equal(cf.expectedIn, 2000);
  assert.equal(cf.expectedOut, 1800); // 1000 check + 500 recurring + 300 installment
  assert.equal(cf.projected, 5200);
});
