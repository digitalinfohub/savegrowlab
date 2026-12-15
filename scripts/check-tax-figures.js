#!/usr/bin/env node
'use strict';

/*
  Verifies that the static fallbacks and worked examples in the HTML still
  match /assets/tax-figures.js. Run after changing any tax figure:

      node scripts/check-tax-figures.js

  It checks:
  - every [data-tax-figure] label and [data-tax-band-rates] label;
  - the student loan tables and plan select;
  - the main take-home worked examples and FAQ JSON-LD;
  - the student loan guide worked examples and weekly thresholds;
  - key tax-year-end checklist figures in visible text and JSON-LD;
  - basic internal relationships (LISA bonus, Marriage Allowance, taper).
*/

const fs = require('fs');
const path = require('path');
const Tax = require('../assets/tax-figures.js');

const root = path.resolve(__dirname, '..');
const figures = Tax.figures;
const errors = [];
const counts = { spans: 0, tables: 0, selects: 0 };

function fail(message) { errors.push(message); }

function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }

function decode(s) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&#x0*27;/gi, "'");
}

function norm(s) { return decode(s).replace(/\s+/g, ' ').trim(); }
function stripTags(s) { return s.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' '); }

function plain(rel) {
  const html = read(rel)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  return norm(stripTags(html));
}

function jsonLd(rel) {
  const html = read(rel);
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const strings = [];
  function walk(value) {
    if (typeof value === 'string') strings.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  }
  blocks.forEach(function (block) {
    try { walk(JSON.parse(block[1])); }
    catch (e) { fail(rel + ': invalid JSON-LD: ' + e.message); }
  });
  return norm(strings.join(' '));
}

function htmlFiles(dir, prefix) {
  let out = [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
    if (entry.name === '.git' || entry.name === 'node_modules') return;
    const full = path.join(dir, entry.name);
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isDirectory()) out = out.concat(htmlFiles(full, rel));
    else if (entry.name.endsWith('.html')) out.push(rel);
  });
  return out;
}

function parseRows(html) {
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(function (row) {
    return [...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(function (cell) {
      return norm(stripTags(cell[1]));
    });
  });
}

function parseOptions(html) {
  return [...html.matchAll(/<option[^>]*value="([^"]*)"[^>]*>([\s\S]*?)<\/option>/gi)].map(function (m) {
    return [m[1], norm(stripTags(m[2]))];
  });
}

function money(value, decimals) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency', currency: 'GBP',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals
  }).format(value);
}
function money0(value) { return money(value, 0); }
function money2(value) { return money(value, 2); }
function moneyTrim(value) {
  const cents = Math.round(Math.abs(value) * 100) % 100;
  return cents ? money(value, 2) : money(value, 0);
}

function expectIn(rel, haystack, needle, label) {
  const wanted = norm(needle);
  if (!haystack.includes(wanted)) fail(rel + ': missing ' + (label || 'text') + ' -> "' + wanted + '"');
}

/* 1. Labels, tables and select fallbacks across every HTML page. */
const labelRe = /<([a-z][a-z0-9]*)\b([^>]*\bdata-tax-figure="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/gi;
const plansRe = /<tbody[^>]*data-tax-plans="([^"]+)"[^>]*>([\s\S]*?)<\/tbody>/gi;
const bandsRe = /<tbody[^>]*data-tax-bands="scotland"[^>]*>([\s\S]*?)<\/tbody>/gi;
const selectRe = /<select[^>]*data-tax-plan-options[^>]*>([\s\S]*?)<\/select>/gi;

htmlFiles(root, '').forEach(function (rel) {
  const html = read(rel);

  for (const m of html.matchAll(labelRe)) {
    counts.spans++;
    const attrs = m[2], p = m[3], inner = norm(stripTags(m[4]));
    const fmtMatch = attrs.match(/\bdata-tax-format="([^"]+)"/);
    const val = Tax.value(p);
    if (val === undefined) { fail(rel + ': unknown data-tax-figure "' + p + '"'); continue; }
    const expected = Tax.format(val, fmtMatch ? fmtMatch[1] : '');
    if (inner !== expected) fail(rel + ': fallback "' + inner + '" != "' + expected + '" for ' + p);
  }

  for (const m of html.matchAll(plansRe)) {
    counts.tables++;
    const mode = m[1];
    const actual = parseRows(m[2]);
    const expected = Tax.rows.plans(mode);
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      fail(rel + ': [data-tax-plans="' + mode + '"] fallback rows no longer match tax-figures.js');
    }
  }

  for (const m of html.matchAll(bandsRe)) {
    counts.tables++;
    const actual = parseRows(m[1]);
    const expected = Tax.rows.scotland();
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      fail(rel + ': Scottish band table fallback rows no longer match tax-figures.js');
    }
  }

  for (const m of html.matchAll(selectRe)) {
    counts.selects++;
    const actual = parseOptions(m[1]);
    const expected = Tax.planOptions();
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      fail(rel + ': plan select fallback options no longer match tax-figures.js');
    }
  }
});

/* 2. Take-home calculator worked examples and FAQ JSON-LD. */
const takeRel = 'tools/take-home-pay/index.html';
const takeP = plain(takeRel);
const takeJ = jsonLd(takeRel);
const it = figures.incomeTax;
const allowance = it.personalAllowance;
const basicRate = it.rUK.bands[0].rate;
const ni = figures.nationalInsurance.employee;

const r1 = Tax.calcTakeHome(35000, 0, 'ruk', 'none');
if (!r1) fail('calcTakeHome returned null for the £35,000 example');
else {
  expectIn(takeRel, takeP, 'Taxable pay is ' + money0(35000) + ' − ' + money0(allowance) + ' = ' + moneyTrim(r1.taxable) + '.', '35k taxable pay');
  expectIn(takeRel, takeP, 'Income Tax is ' + Tax.pct(basicRate) + ' of ' + moneyTrim(r1.taxable) + ' = ' + moneyTrim(r1.tax) + '.', '35k Income Tax');
  expectIn(takeRel, takeP, 'Employee National Insurance is ' + Tax.pct(ni.mainRate) + ' of the same ' + moneyTrim(r1.taxable) + ' = ' + moneyTrim(r1.ni) + '.', '35k NI');
  expectIn(takeRel, takeP, 'That leaves ' + moneyTrim(r1.takeAnnual) + ' a year, or ' + moneyTrim(r1.takeMonthly) + ' a month. Deductions take ' + r1.deductionsPct.toFixed(1) + '% of gross pay.', '35k take-home');
  [moneyTrim(r1.taxable), moneyTrim(r1.tax), moneyTrim(r1.ni), moneyTrim(r1.takeAnnual), money0(r1.takeMonthly), figures.year]
    .forEach(function (token) { expectIn(takeRel, takeJ, token, 'FAQ JSON-LD'); });
}

const r2 = Tax.calcTakeHome(35000, 5, 'ruk', 'none');
if (!r1 || !r2) fail('calcTakeHome returned null for the 5% pension example');
else {
  const cost = r1.takeAnnual - r2.takeAnnual;
  const saved = (r1.tax + r1.ni) - (r2.tax + r2.ni);
  expectIn(takeRel, takeP, 'a 5% salary sacrifice pension is ' + moneyTrim(r2.pension) + ' a year. Taxable pay falls to ' + moneyTrim(r2.earnings) + ' − ' + money0(r2.allowance) + ' = ' + moneyTrim(r2.taxable) + '.', '5% pension taxable pay');
  expectIn(takeRel, takeP, 'Income Tax becomes ' + moneyTrim(r2.tax) + ' and National Insurance becomes ' + moneyTrim(r2.ni) + '.', '5% pension tax and NI');
  expectIn(takeRel, takeP, '= ' + moneyTrim(r2.takeAnnual) + ' a year, or ' + moneyTrim(r2.takeMonthly) + ' a month.', '5% pension take-home');
  expectIn(takeRel, takeP, 'costs ' + moneyTrim(cost) + ' of take-home pay because ' + moneyTrim(saved) + ' of Income Tax and National Insurance is saved.', '5% pension cost');
}

const r3 = Tax.calcTakeHome(35000, 0, 'scotland', 'none');
if (!r1 || !r3) fail('calcTakeHome returned null for the Scotland example');
else {
  expectIn(takeRel, takeP, 'Income Tax is ' + moneyTrim(r3.tax) + ' and take-home pay is ' + moneyTrim(r3.takeAnnual) + ' a year, or ' + moneyTrim(r3.takeMonthly) + ' a month — about ' + money0(r1.takeAnnual - r3.takeAnnual) + ' a year less', 'Scotland example');
}

const r4 = Tax.calcTakeHome(35000, 0, 'ruk', 'plan2');
if (!r4 || !r4.plan) fail('calcTakeHome returned null for the Plan 2 example');
else {
  const p2 = r4.plan;
  const excessAnnual = 35000 - p2.threshold;
  const annualRaw = excessAnnual * p2.rate / 100;
  const monthlyPay = 35000 / 12;
  const monthlyRaw = (monthlyPay - p2.monthlyThreshold) * p2.rate / 100;
  const monthlyFloor = Math.floor(monthlyRaw + 1e-9);
  const annualFromMonthly = monthlyFloor * 12;
  const takeWithPayroll = (35000 - r4.tax - r4.ni - annualFromMonthly) / 12;
  expectIn(takeRel, takeP, Tax.pct(p2.rate) + ' of ' + money0(35000) + ' − ' + money0(p2.threshold) + ' = ' + money0(excessAnnual) + ' is ' + money2(annualRaw) + ' a year.', 'Plan 2 annual example');
  expectIn(takeRel, takeP, Tax.pct(p2.rate) + ' of (' + moneyTrim(monthlyPay) + ' − ' + money0(p2.monthlyThreshold) + ') = ' + money2(monthlyRaw), 'Plan 2 monthly example');
  expectIn(takeRel, takeP, 'so ' + money0(monthlyFloor) + ' is taken each month, or ' + money0(annualFromMonthly) + ' a year.', 'Plan 2 payroll rounding');
  expectIn(takeRel, takeP, 'giving take-home pay of ' + moneyTrim(r4.takeAnnual) + ' a year or ' + moneyTrim(r4.takeMonthly) + ' a month; with ' + money0(monthlyFloor) + ' a month deducted, take-home would be about ' + moneyTrim(takeWithPayroll) + ' a month.', 'Plan 2 take-home');
}

/* 3. Student loan guide worked examples. */
const slRel = 'guides/student-loan-repayment-uk.html';
const slP = plain(slRel);
const slJ = jsonLd(slRel);

[
  ['plan1', 33000, 'Plan 1'],
  ['plan2', 35000, 'Plan 2'],
  ['plan4', 36000, 'Plan 4'],
  ['plan5', 28000, 'Plan 5'],
  ['postgrad', 24000, 'Postgraduate']
].forEach(function (item) {
  const key = item[0], salary = item[1], display = item[2];
  const plan = figures.studentLoans.plans[key];
  const monthlyPay = salary / 12;
  const raw = (monthlyPay - plan.monthlyThreshold) * plan.rate / 100;
  const floored = Math.floor(raw + 1e-9);
  const row = display + ', ' + money0(salary) + ' a year ' + money2(monthlyPay) + ' '
    + Tax.pct(plan.rate) + ' of (' + moneyTrim(monthlyPay) + ' − ' + money0(plan.monthlyThreshold) + ') = ' + money2(raw) + ' ' + money0(floored);
  expectIn(slRel, slP, row, 'student loan example row ' + key);
});

const p2 = figures.studentLoans.plans.plan2;
const p2MonthlyPay = 35000 / 12;
const p2MonthlyFloor = Math.floor((p2MonthlyPay - p2.monthlyThreshold) * p2.rate / 100 + 1e-9);
const p2AnnualFromMonthly = p2MonthlyFloor * 12;
const p2ExcessAnnual = 35000 - p2.threshold;
const p2AnnualRaw = p2ExcessAnnual * p2.rate / 100;
expectIn(slRel, slP, 'On ' + money0(35000) + ', a Plan 2 borrower repays ' + money0(p2MonthlyFloor) + ' a month under payroll rounding, which is ' + money0(p2AnnualFromMonthly) + ' a year; the annual calculation of ' + Tax.pct(p2.rate) + ' of ' + money0(p2ExcessAnnual) + ' gives ' + money2(p2AnnualRaw) + '.', 'Plan 2 payroll vs annual example');

const weekly = figures.studentLoans.order.map(function (key) {
  const plan = figures.studentLoans.plans[key];
  return key === 'postgrad'
    ? money0(plan.weeklyThreshold) + ' for a Postgraduate Loan'
    : money0(plan.weeklyThreshold) + ' for ' + plan.label;
});
expectIn(slRel, slP, 'weekly thresholds of ' + weekly.slice(0, -1).join(', ') + ' and ' + weekly[weekly.length - 1] + '.', 'weekly thresholds');

const p5 = figures.studentLoans.plans.plan5;
const p1 = figures.studentLoans.plans.plan1;
const p4 = figures.studentLoans.plans.plan4;
expectIn(slRel, slJ, 'Plan 2 loans are written off ' + p2.writeOffYears + ' years', 'FAQ JSON-LD write-off Plan 2');
expectIn(slRel, slJ, 'Plan 5 after ' + p5.writeOffYears + ' years', 'FAQ JSON-LD write-off Plan 5');
expectIn(slRel, slJ, 'Plan 1 after ' + p1.writeOffYears + ' years', 'FAQ JSON-LD write-off Plan 1');
expectIn(slRel, slJ, 'Plan 4 after ' + p4.writeOffYears + ' years', 'FAQ JSON-LD write-off Plan 4');

/* 4. Tax-year-end checklist key figures in visible text and FAQ JSON-LD. */
const tyRel = 'post/tax-year-end-money-checklist.html';
const tyP = plain(tyRel);
const tyJ = jsonLd(tyRel);
const a = figures.allowances;
[
  money0(a.isa), money0(a.pensionAnnualAllowance), money0(a.pensionReliefMinimumGross),
  money0(a.pensionTaper.minimum), money0(a.moneyPurchaseAnnualAllowance),
  money0(a.personalSavingsAllowance.basic), money0(a.personalSavingsAllowance.higher),
  money0(a.marriageAllowance.transfer), money0(a.marriageAllowance.maxSaving),
  Tax.pct(figures.future.savingsRates.basic), Tax.pct(figures.future.savingsRates.higher),
  Tax.pct(figures.future.savingsRates.additional),
  figures.year, figures.starts, figures.ends, figures.nextStarts
].forEach(function (token) {
  expectIn(tyRel, tyP, token, 'visible tax-year-end figure');
  expectIn(tyRel, tyJ, token, 'FAQ JSON-LD tax-year-end figure');
});

/* 5. Internal relationships that must hold in the data. */
if (a.lifetimeIsaBonusMax !== a.lifetimeIsa * a.lifetimeIsaBonusRate / 100) {
  fail('LISA max bonus does not equal 25% of the LISA allowance');
}
if (a.marriageAllowance.maxSaving !== Math.round(a.marriageAllowance.transfer * basicRate / 100)) {
  fail('Marriage Allowance max saving does not equal 20% of the transferable amount');
}
if (JSON.stringify(figures.future.savingsRates) !== JSON.stringify(figures.future.propertyRates)) {
  fail('Future savings and property rates differ');
}
if (Tax.calcTakeHome(it.taper.threshold, 0, 'ruk', 'none').allowance !== allowance) {
  fail('Personal Allowance taper starts too early');
}
if (Tax.calcTakeHome(it.taper.zeroAt, 0, 'ruk', 'none').allowance !== 0) {
  fail('Personal Allowance is not zero at taper.zeroAt');
}

if (errors.length) {
  console.error('Tax figure checks failed (' + errors.length + '):');
  errors.forEach(function (e) { console.error('  - ' + e); });
  process.exit(1);
}

console.log('Tax figures OK (' + figures.year + '): ' + counts.spans + ' labels, ' + counts.tables + ' tables, ' + counts.selects + ' plan select, plus worked examples and JSON-LD.');
