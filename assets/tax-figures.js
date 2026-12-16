/* ==========================================================================
   SaveGrow Lab — UK tax module for the 2026/27 tax year
   Single source of truth for rates, thresholds and allowances, plus the
   take-home calculation, formatting and HTML hydration that use them.

   - Rates are percentages: 20 means 20%.
   - Income Tax band limits are taxable pay in pounds after the Personal
     Allowance. upTo: null marks the top band.
   - Student loan thresholds are yearly amounts unless the field says
     monthly or weekly.

   Used by /assets/site.js (calculators, Penny, energy VAT) and by
   [data-tax-figure], [data-tax-plan-options], [data-tax-plans] and
   [data-tax-bands] labels in page HTML.

   Checked against GOV.UK on 15 December 2026.

   To update for a new tax year:
   1. Change `year`, the figures here and `checked`; boundary dates and
      carry-forward years derive from `year`.
   2. Review worked examples, FAQs, sources, JSON-LD and head metadata on
      the tax pages.
   3. Run `node scripts/check-tax-figures.js` to verify labels, tables,
      FAQs, metadata and key worked examples.
   4. Bump CACHE in /sw.js.
   ========================================================================== */
(function (root) {
  'use strict';

  var money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 2 });
  var money0 = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
  function gbp(n) { return money.format(Number.isFinite(n) ? n : 0); }
  function gbp0(n) { return money0.format(Number.isFinite(n) ? n : 0); }

  var futureRates = { basic: 24, higher: 44, additional: 49 };

  var tax = {
    year: '2026/27',
    checked: '15 December 2026',
    standardTaxCode: '1257L',

    incomeTax: {
      personalAllowance: 12570,
      taper: {
        threshold: 100000,
        reductionPerPound: 0.5
      },
      rUK: {
        label: 'England, Wales and Northern Ireland',
        bands: [
          { name: 'Basic', upTo: 37700, rate: 20 },
          { name: 'Higher', upTo: 125140, rate: 40 },
          { name: 'Additional', upTo: null, rate: 45 }
        ]
      },
      scotland: {
        bands: [
          { name: 'Starter', from: 1, upTo: 3967, rate: 19 },
          { name: 'Basic', from: 3968, upTo: 16956, rate: 20 },
          { name: 'Intermediate', from: 16957, upTo: 31092, rate: 21 },
          { name: 'Higher', from: 31093, upTo: 62430, rate: 42 },
          { name: 'Advanced', from: 62431, upTo: 125140, rate: 45 },
          { name: 'Top', from: 125141, upTo: null, rate: 48 }
        ]
      }
    },

    nationalInsurance: {
      employee: {
        primaryThreshold: 12570,
        upperEarningsLimit: 50270,
        mainRate: 8,
        upperRate: 2
      }
    },

    vat: {
      domesticEnergyRate: 5
    },

    studentLoans: {
      order: ['plan1', 'plan2', 'plan4', 'plan5', 'postgrad'],
      plans: {
        plan1: {
          label: 'Plan 1',
          shortWho: 'before September 2012, or Northern Ireland',
          who: 'Applied to Student Finance England before 1 September 2012, or Student Finance Northern Ireland (undergraduate or postgraduate)',
          threshold: 26900,
          monthlyThreshold: 2241,
          weeklyThreshold: 517,
          rate: 9,
          interest: '4.1%',
          writeOffYears: 25
        },
        plan2: {
          label: 'Plan 2',
          shortWho: 'England 2012–2023, or Wales from 2012',
          who: 'Student Finance England course started 1 September 2012 to 31 July 2023, or Student Finance Wales course started on or after 1 September 2012',
          threshold: 29385,
          monthlyThreshold: 2448,
          weeklyThreshold: 565,
          rate: 9,
          interestLow: '4.1%',
          interestExtra: '1.9%',
          interestBandFrom: 29386,
          interestBandTo: 52884,
          interestBandHighFrom: 52885,
          capFrom: '1 September 2026',
          capRate: 6,
          capUntil: '31 August 2027',
          writeOffYears: 30
        },
        plan4: {
          label: 'Plan 4',
          shortWho: 'Scotland (SAAS)',
          who: 'Student Awards Agency Scotland (SAAS), undergraduate or postgraduate',
          threshold: 33795,
          monthlyThreshold: 2816,
          weeklyThreshold: 649,
          rate: 9,
          interest: '4.1%',
          writeOffYears: 30
        },
        plan5: {
          label: 'Plan 5',
          shortWho: 'England, from August 2023',
          who: 'Student Finance England undergraduate, PGCE, Advanced Learner Loan or Lifelong Learning Entitlement course started on or after 1 August 2023',
          threshold: 25000,
          monthlyThreshold: 2083,
          weeklyThreshold: 480,
          rate: 9,
          interest: '4.1%',
          writeOffYears: 40
        },
        postgrad: {
          label: 'Postgraduate loan',
          shortWho: 'England and Wales',
          who: 'Postgraduate master’s or doctoral course through Student Finance England or Student Finance Wales',
          threshold: 21000,
          monthlyThreshold: 1750,
          weeklyThreshold: 403,
          rate: 6,
          interest: '6%',
          writeOffYears: 30
        }
      }
    },

    allowances: {
      isa: 20000,
      cancelledCashIsaLimit: 12000, // planned under-65 cut, cancelled at Autumn Budget 2026
      lifetimeIsa: 4000,
      juniorIsa: 9000,
      lifetimeIsaBonusRate: 25,
      lifetimeIsaBonusMax: 1000,
      lifetimeIsaPropertyCap: 450000,
      lifetimeIsaWithdrawalCharge: 25,
      lifetimeIsaFirstHomeReducedCharge: 20,
      lifetimeIsaFirstHomeReducedFrom: '29 October 2026',
      pensionAnnualAllowance: 60000,
      pensionTaper: {
        thresholdIncome: 200000,
        adjustedIncome: 260000,
        minimum: 10000,
        reductionPerPound: 0.5
      },
      moneyPurchaseAnnualAllowance: 10000,
      pensionReliefEarningsCap: 100,
      pensionReliefMinimumGross: 3600,
      capitalGainsTax: {
        exemptAmount: 3000,
        rates: [18, 24]
      },
      dividendAllowance: 500,
      dividendRates: [10.75, 35.75, 39.35],
      personalSavingsAllowance: {
        basic: 1000,
        higher: 500,
        additional: 0
      },
      startingRateForSavings: 5000,
      marriageAllowance: {
        transfer: 1260,
        maxSaving: 252,
        backdateYears: 4
      },
      tradingAllowance: 1000,
      rentARoomAllowance: 7500,
      workplacePension: {
        qualifyingEarningsLower: 6240,
        qualifyingEarningsUpper: 50270,
        totalMin: 8,
        employerMin: 3,
        employeeMin: 5
      }
    },

    future: {
      savingsRates: futureRates,
      propertyRates: futureRates,
      propertyScope: 'England, Wales and Northern Ireland'
    },

    selfAssessment: {
      filingDeadline: '31 January 2028',
      firstPaymentOnAccount: '31 January 2028',
      secondPaymentOnAccount: '31 July 2028'
    },

    mtd: {
      from: '6 April 2026',
      firstBasis: '2024/25 qualifying income',
      thresholds: [
        { over: 50000 },
        { from: '6 April 2027', over: 30000 },
        { from: '6 April 2028', over: 20000 }
      ],
      quarterlyDeadlines: ['7 August 2026', '7 November 2026', '7 February 2027', '7 May 2027'],
      finalDeadline: '31 January 2028'
    }
  };

  // Derived from the Personal Allowance and taper, so it cannot drift.
  tax.incomeTax.taper.zeroAt = tax.incomeTax.taper.threshold
    + tax.incomeTax.personalAllowance / tax.incomeTax.taper.reductionPerPound;

  // Derived tax years and boundary dates, so only `year` and the backdate
  // count need editing at rollover.
  function yearOffset(offset) {
    var start = parseInt(tax.year.slice(0, 4), 10) + offset;
    return start + '/' + ('0' + ((start + 1) % 100)).slice(-2);
  }
  var startYear = parseInt(tax.year.slice(0, 4), 10);
  tax.nextYear = yearOffset(1);
  tax.starts = '6 April ' + startYear;
  tax.ends = '5 April ' + (startYear + 1);
  tax.nextStarts = '6 April ' + (startYear + 1);
  tax.future.from = tax.nextStarts;
  tax.carryForwardYears = [-3, -2, -1].map(yearOffset);
  tax.allowances.marriageAllowance.backdateStart = yearOffset(-tax.allowances.marriageAllowance.backdateYears);

  function value(path) {
    return String(path).split('.').reduce(function (obj, key) {
      return obj == null ? undefined : obj[key];
    }, tax);
  }

  function pct(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return '';
    return (Math.round(v * 100) / 100).toString().replace(/\.0+$/, '') + '%';
  }

  function format(val, fmt) {
    if (val == null || val === '') return '';
    if (Array.isArray(val)) {
      if (fmt === 'band-rates' && val.length && typeof val[0] === 'object') {
        var parts = val.map(function (b) { return String(b.name).toLowerCase() + ' ' + pct(b.rate); });
        return parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
      }
      return val.join(' / ');
    }
    if (typeof val === 'number') {
      if (fmt === 'gbp0') return gbp0(val);
      if (fmt === 'pct') return pct(val);
      if (fmt === 'years') return val + (val === 1 ? ' year' : ' years');
      if (fmt === 'number') return val.toLocaleString('en-GB');
    }
    return String(val);
  }

  function bands(region) {
    var key = region === 'scotland' ? 'scotland' : 'rUK';
    return tax.incomeTax[key].bands.map(function (b) {
      return { name: b.name, upTo: b.upTo == null ? Infinity : b.upTo, rate: b.rate / 100 };
    });
  }

  function taxOn(taxable, taxBands) {
    var total = 0, lower = 0;
    taxBands.forEach(function (b) {
      if (taxable > lower) total += (Math.min(taxable, b.upTo) - lower) * b.rate;
      lower = b.upTo;
    });
    return total;
  }

  function calcTakeHome(salary, pensionPct, region, planKey) {
    if (!Number.isFinite(salary) || !Number.isFinite(pensionPct)) return null;
    var it = tax.incomeTax, niRules = tax.nationalInsurance.employee;
    var pension = salary * pensionPct / 100;
    var earnings = salary - pension;
    var excess = Math.max(0, earnings - it.taper.threshold);
    var allowance = Math.max(0, it.personalAllowance - excess * it.taper.reductionPerPound);
    var taxable = Math.max(0, earnings - allowance);
    var incomeTax = taxOn(taxable, bands(region));
    var ni = Math.max(0, Math.min(earnings, niRules.upperEarningsLimit) - niRules.primaryThreshold) * niRules.mainRate / 100
      + Math.max(0, earnings - niRules.upperEarningsLimit) * niRules.upperRate / 100;
    var plan = tax.studentLoans.plans[planKey] || null;
    var student = plan ? Math.max(0, earnings - plan.threshold) * plan.rate / 100 : 0;
    var takeAnnual = salary - pension - incomeTax - ni - student;
    return {
      salary: salary, pensionPct: pensionPct, region: region, planKey: plan ? planKey : 'none',
      pension: pension, earnings: earnings, allowance: allowance, taxable: taxable,
      tax: incomeTax, ni: ni, student: student, plan: plan,
      takeAnnual: takeAnnual, takeMonthly: takeAnnual / 12,
      deductionsPct: salary > 0 ? (salary - takeAnnual) / salary * 100 : 0
    };
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function scotlandRows() {
    var list = tax.incomeTax.scotland.bands;
    return list.map(function (band, i) {
      var first = band.from != null ? band.from : (i === 0 ? 1 : list[i - 1].upTo + 1);
      var range = band.upTo == null ? 'Over ' + gbp0(first - 1) : gbp0(first) + ' to ' + gbp0(band.upTo);
      return [band.name, range, pct(band.rate)];
    });
  }

  function planRows(mode) {
    return tax.studentLoans.order.map(function (key) {
      var p = tax.studentLoans.plans[key];
      var row = [p.label, p.who, gbp0(p.threshold)];
      if (mode === 'guide') row.push(gbp0(p.monthlyThreshold));
      row.push(pct(p.rate));
      return row;
    });
  }

  function planOptions() {
    var opts = [['none', 'No student loan']];
    tax.studentLoans.order.forEach(function (key) {
      var p = tax.studentLoans.plans[key];
      opts.push([key, p.label + ' — ' + p.shortWho]);
    });
    return opts;
  }

  function hydrate(scope) {
    scope = scope || (typeof document !== 'undefined' ? document : null);
    if (!scope) return;
    function each(sel, fn) { Array.prototype.forEach.call(scope.querySelectorAll(sel), fn); }

    each('[data-tax-figure]', function (el) {
      var path = el.getAttribute('data-tax-figure');
      var val = value(path);
      if (val === undefined) {
        if (typeof console !== 'undefined' && console.warn) console.warn('SaveGrow Lab: unknown tax figure "' + path + '"');
        return;
      }
      var text = format(val, el.getAttribute('data-tax-format'));
      if (text !== '') el.textContent = text;
    });

    each('[data-tax-plan-options]', function (select) {
      var current = select.value || 'none';
      select.innerHTML = planOptions().map(function (o) {
        return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>';
      }).join('');
      select.value = (current === 'none' || tax.studentLoans.plans[current]) ? current : 'none';
    });

    each('[data-tax-plans]', function (body) {
      var mode = body.getAttribute('data-tax-plans');
      body.innerHTML = planRows(mode).map(function (row) {
        return '<tr>' + row.map(function (cell, i) {
          var html = esc(cell);
          if (mode === 'guide' && i === 0) html = '<strong>' + html + '</strong>';
          return '<td>' + html + '</td>';
        }).join('') + '</tr>';
      }).join('');
    });

    each('[data-tax-bands="scotland"]', function (body) {
      body.innerHTML = scotlandRows().map(function (row) {
        return '<tr>' + row.map(function (cell) { return '<td>' + esc(cell) + '</td>'; }).join('') + '</tr>';
      }).join('');
    });
  }

  var api = {
    figures: tax,
    value: value,
    pct: pct,
    format: format,
    calcTakeHome: calcTakeHome,
    hydrate: hydrate,
    rows: { scotland: scotlandRows, plans: planRows },
    planOptions: planOptions
  };

  root.SGLTax = api;
  root.SGL_TAX = tax;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
