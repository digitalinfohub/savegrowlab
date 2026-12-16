#!/usr/bin/env node
'use strict';

/*
  Verifies that the static fallbacks and worked examples in the HTML still
  match /assets/tax-figures.js. Run after changing any tax figure:

      node scripts/check-tax-figures.js

  It checks:
  - every [data-tax-figure] label (plain text only) and [data-tax-bands] table;
  - the student loan tables and plan select;
  - FAQPage JSON-LD matches the visible FAQ after whitespace and
    punctuation normalisation, with no unlabelled tax years in body text;
  - the main take-home worked examples and JSON-LD;
  - the student loan guide worked examples, weekly thresholds and Article JSON-LD;
  - key tax-year-end checklist figures in visible text and JSON-LD;
  - every title/description/og/twitter field on the take-home, student loan,
    tax-year-end, energy and side-income pages, plus energy JSON-LD;
  - internal relationships (LISA bonus, Marriage Allowance, taper,
    Plan 2 interest bands and cap, derived tax years and boundary dates,
    workplace pension).
*/

const fs = require('fs');
const path = require('path');
const Tax = require('../assets/tax-figures.js');

const root = path.resolve(__dirname, '..');
const figures = Tax.figures;
const errors = [];
const counts = { spans: 0, tables: 0, selects: 0, faqPages: 0, faqQuestions: 0 };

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

function norm(s) {
  return decode(s)
    .replace(/\s+/g, ' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s+([,.;:?!\/])/g, '$1')
    .trim();
}
function stripTags(s) { return s.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' '); }
function stripLabels(s) { return s.replace(/<([a-z][a-z0-9]*)\b[^>]*\bdata-tax-figure="[^"]+"[^>]*>[\s\S]*?<\/\1>/gi, ' '); }

function plain(rel) {
  const html = read(rel)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  return norm(stripTags(html));
}

function collectStrings(value, out) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach(function (entry) { collectStrings(entry, out); });
  else if (value && typeof value === 'object') Object.values(value).forEach(function (entry) { collectStrings(entry, out); });
  return out;
}

function jsonLdItems(rel) {
  const html = read(rel);
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const strings = [];
  const items = [];
  blocks.forEach(function (block) {
    let data;
    try { data = JSON.parse(block[1]); }
    catch (e) { fail(rel + ': invalid JSON-LD: ' + e.message); return; }
    (Array.isArray(data) ? data : [data]).forEach(function (item) {
      if (item && typeof item === 'object') items.push(item);
    });
    collectStrings(data, strings);
  });
  return { items: items, text: norm(strings.join(' ')) };
}

function jsonLd(rel) { return jsonLdItems(rel).text; }

function jsonLdTypeText(rel, type) {
  const strings = [];
  jsonLdItems(rel).items.forEach(function (item) {
    if (item['@type'] === type) collectStrings(item, strings);
  });
  return norm(strings.join(' '));
}

function metaFields(rel) {
  const html = read(rel);
  const fields = [];
  for (const m of html.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)) {
    fields.push({ key: 'title', content: norm(decode(stripTags(m[1]))) });
  }
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const key = tag.match(/\b(?:name|property)="([^"]+)"/i);
    if (!key || !/^(description|og:description|og:title|twitter:description|twitter:title)$/i.test(key[1])) continue;
    const content = tag.match(/\bcontent="([^"]*)"/i);
    if (content) fields.push({ key: key[1].toLowerCase(), content: norm(decode(content[1])) });
  }
  return fields;
}

/* Checks every copy of the named head fields, so a stale og: or twitter:
   copy cannot hide behind a correct <meta name="description">. */
function expectMetaFields(rel, keys, needle, label) {
  const wanted = norm(needle);
  const fields = metaFields(rel);
  keys.forEach(function (key) {
    const matches = fields.filter(function (field) { return field.key === key; });
    if (!matches.length) { fail(rel + ': missing ' + key + ' metadata for ' + label); return; }
    matches.forEach(function (field) {
      if (!field.content.includes(wanted)) {
        fail(rel + ': ' + key + ' metadata missing ' + label + ' -> "' + wanted + '"');
      }
    });
  });
}

function visibleFaq(rel) {
  const html = read(rel);
  const items = [];
  for (const m of html.matchAll(/<details[^>]*class="[^"]*faq-item[^"]*"[^>]*>([\s\S]*?)<\/details>/gi)) {
    const inner = m[1];
    const q = inner.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i);
    if (!q) continue;
    items.push({
      q: norm(stripTags(q[1])),
      a: norm(stripTags(inner.slice(q.index + q[0].length)))
    });
  }
  return items;
}

/* FAQPage data must match the visible FAQ after whitespace and punctuation
   normalisation. Tax figures in visible answers use [data-tax-figure], so
   this keeps the FAQ JSON-LD tied to the same checked labels. */
function checkFaq(rel) {
  const faqs = jsonLdItems(rel).items.filter(function (item) { return item['@type'] === 'FAQPage'; });
  const visible = visibleFaq(rel);
  if (!faqs.length) {
    if (visible.length) fail(rel + ': visible FAQ has no FAQPage JSON-LD');
    return;
  }
  counts.faqPages++;
  const questions = [];
  faqs.forEach(function (faq) {
    const entities = Array.isArray(faq.mainEntity) ? faq.mainEntity : (faq.mainEntity ? [faq.mainEntity] : []);
    entities.forEach(function (item) {
      if (!item || item['@type'] !== 'Question') return;
      const answer = item.acceptedAnswer && typeof item.acceptedAnswer === 'object' ? item.acceptedAnswer.text : '';
      questions.push({ q: norm(stripTags(String(item.name || ''))), a: norm(stripTags(String(answer || ''))) });
    });
  });
  questions.forEach(function (question) {
    counts.faqQuestions++;
    const index = visible.findIndex(function (item) { return item.q === question.q; });
    if (index === -1) {
      fail(rel + ': FAQ question in JSON-LD has no matching visible FAQ -> "' + question.q + '"');
      return;
    }
    if (visible[index].a !== question.a) {
      fail(rel + ': FAQ answer in JSON-LD differs from the visible FAQ -> "' + question.q + '"');
    }
    visible.splice(index, 1);
  });
  visible.forEach(function (item) {
    fail(rel + ': visible FAQ item missing from FAQPage JSON-LD -> "' + item.q + '"');
  });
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
    if (/<[a-z!\/]/i.test(m[4])) fail(rel + ': data-tax-figure "' + p + '" must contain plain text, not nested tags');
    const expected = Tax.format(val, fmtMatch ? fmtMatch[1] : '');
    if (inner !== expected) fail(rel + ': fallback "' + inner + '" != "' + expected + '" for ' + p);
  }

  /* Tax years in visible body text must use a label; updates.html is a
     historical log and intentionally keeps the years it records. */
  if (rel !== 'updates.html') {
    const main = stripLabels((html.match(/<main\b[\s\S]*?<\/main>/i) || [''])[0]
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' '));
    const years = [...new Set(norm(stripTags(main)).match(/\b20\d\d\/\d\d\b/g) || [])];
    if (years.length) fail(rel + ': unlabelled tax year in page text -> ' + years.join(', '));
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

  checkFaq(rel);
});

/* 2. Take-home calculator worked examples and FAQ JSON-LD. */
const takeRel = 'tools/take-home-pay/index.html';
const takeP = plain(takeRel);
const takeJ = jsonLd(takeRel);
const takeApp = jsonLdTypeText(takeRel, 'WebApplication');
const takeHow = jsonLdTypeText(takeRel, 'HowTo');
expectIn(takeRel, takeApp, 'Take-Home Pay Calculator UK ' + figures.year, 'WebApplication JSON-LD name');
expectIn(takeRel, takeApp, 'See what a UK salary pays after tax in ' + figures.year + '.', 'WebApplication JSON-LD description');
expectIn(takeRel, takeHow, 'take-home pay calculator with ' + figures.year + ' UK Income Tax', 'HowTo JSON-LD description');
expectMetaFields(takeRel, ['title', 'og:title', 'twitter:title'], 'Take-Home Pay Calculator UK ' + figures.year, 'tax year');
expectMetaFields(takeRel, ['description', 'og:description', 'twitter:description'], 'pays after tax in ' + figures.year + '.', 'tax year');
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
const slArticle = jsonLdTypeText(slRel, 'Article');
expectIn(slRel, slArticle, 'How UK student loan repayment works in ' + figures.year + ': thresholds for every plan, ' + Tax.pct(p2.rate) + ' and ' + Tax.pct(figures.studentLoans.plans.postgrad.rate) + ' rates', 'Article JSON-LD description');
expectMetaFields(slRel, ['title', 'og:title', 'twitter:title'], 'Student Loan Repayment UK ' + figures.year, 'tax year');
expectMetaFields(slRel, ['description', 'og:description', 'twitter:description'], 'student loan repayment works in ' + figures.year + ': thresholds for every plan, ' + Tax.pct(p2.rate) + ' and ' + Tax.pct(figures.studentLoans.plans.postgrad.rate) + ' rates', 'description');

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
expectIn(tyRel, jsonLdTypeText(tyRel, 'BlogPosting'), 'Ten jobs to do before ' + figures.ends + ':', 'BlogPosting JSON-LD description');
expectMetaFields(tyRel, ['title', 'og:title', 'twitter:title'], 'Tax Year End Checklist ' + figures.year, 'tax year');
expectMetaFields(tyRel, ['description', 'og:description', 'twitter:description'], 'Ten jobs to do before ' + figures.ends + ':', 'end date');

/* 4b. Energy tool VAT in head metadata and JSON-LD. */
const energyRel = 'tools/energy-cost/index.html';
const energyVat = Tax.format(figures.vat.domesticEnergyRate, 'pct');
expectIn(energyRel, jsonLdTypeText(energyRel, 'WebApplication'), 'including the standing charge and ' + energyVat + ' VAT', 'WebApplication JSON-LD description');
expectMetaFields(energyRel, ['description', 'og:description', 'twitter:description'], 'including the standing charge and ' + energyVat + ' VAT', 'VAT');

/* 4c. Side-income guide head metadata keeps the trading allowance tied to the module. */
const earnRel = 'guides/earn-more-uk-side-income.html';
expectMetaFields(earnRel, ['description', 'og:description', 'twitter:description'], 'the ' + money0(a.tradingAllowance) + ' trading allowance', 'trading allowance');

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

function pctNumber(s) { return parseFloat(String(s).replace('%', '')); }
if (Math.abs(pctNumber(p2.interestLow) + pctNumber(p2.interestExtra) - p2.capRate) > 1e-9) {
  fail('Plan 2 interest low plus extra does not equal the cap rate');
}
if (p2.interestBandFrom !== p2.threshold + 1) {
  fail('Plan 2 interest band does not start just above the repayment threshold');
}
if (p2.interestBandHighFrom !== p2.interestBandTo + 1) {
  fail('Plan 2 higher-interest band does not start at the next pound');
}

function yearLabel(start) {
  return start + '/' + ('0' + ((start + 1) % 100)).slice(-2);
}
const yearStart = parseInt(figures.year.slice(0, 4), 10);
if (!/^\d{4}\/\d{2}$/.test(figures.year) || figures.nextYear !== yearLabel(yearStart + 1)) {
  fail('nextYear is not the tax year after year');
}
if (figures.starts !== '6 April ' + yearStart || figures.ends !== '5 April ' + (yearStart + 1) || figures.nextStarts !== '6 April ' + (yearStart + 1)) {
  fail('Tax-year boundary dates do not match year');
}
if (figures.future.from !== figures.nextStarts) {
  fail('future.from does not match nextStarts');
}
if (JSON.stringify(figures.carryForwardYears) !== JSON.stringify([-3, -2, -1].map(function (o) { return yearLabel(yearStart + o); }))) {
  fail('carryForwardYears is not the previous three tax years derived from year');
}
if (a.marriageAllowance.backdateStart !== yearLabel(yearStart - a.marriageAllowance.backdateYears)) {
  fail('Marriage Allowance backdateStart is not derived from backdateYears');
}
if (a.personalSavingsAllowance.basic < a.personalSavingsAllowance.higher || a.personalSavingsAllowance.higher < a.personalSavingsAllowance.additional) {
  fail('Personal Savings Allowance thresholds are not in basic >= higher >= additional order');
}
if (a.workplacePension.totalMin !== a.workplacePension.employerMin + a.workplacePension.employeeMin) {
  fail('Workplace pension minimum total does not equal employer plus employee minimum');
}
if (!(a.cancelledCashIsaLimit > 0 && a.cancelledCashIsaLimit < a.isa)) {
  fail('Cancelled cash ISA limit is not below the ISA allowance');
}

if (errors.length) {
  console.error('Tax figure checks failed (' + errors.length + '):');
  errors.forEach(function (e) { console.error('  - ' + e); });
  process.exit(1);
}

console.log('Tax figures OK (' + figures.year + '): ' + counts.spans + ' labels, ' + counts.tables + ' tables, ' + counts.selects + ' plan select, ' + counts.faqPages + ' FAQ pages (' + counts.faqQuestions + ' questions), plus worked examples and JSON-LD.');
