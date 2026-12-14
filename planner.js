/*
 * planner.js: the maths behind SIP Reality Check.
 * No dependencies. Works in the browser (window.Planner) and in Node (require).
 *
 * Conventions
 *  - Returns are yearly effective rates; the monthly rate is (1 + R)^(1/12) - 1.
 *  - SIP instalments are paid at the START of each month.
 *  - Inflation raises the price of the goal every year until the target date.
 *  - A yearly step-up raises the SIP by a fixed % at the start of each year.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Planner = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function monthlyRate(annualPct) {
    return Math.pow(1 + annualPct / 100, 1 / 12) - 1;
  }

  // Corpus after `years` from a SIP that starts at Rs 1 a month (with step-up).
  // Because everything scales linearly, the real SIP is gap / this number.
  function unitSipCorpus(years, annualPct, stepUpPct) {
    var r = monthlyRate(annualPct);
    var months = Math.round(years * 12);
    var bal = 0;
    for (var m = 0; m < months; m++) {
      var contribution = Math.pow(1 + stepUpPct / 100, Math.floor(m / 12));
      bal = (bal + contribution) * (1 + r);
    }
    return bal;
  }

  /*
   * opts: { goal, years, ret, infl, saved, step, delay }
   *   goal   price of the goal in today's rupees
   *   years  years until the goal date
   *   ret    expected return, % a year
   *   infl   expected inflation, % a year
   *   saved  amount already set aside for this goal
   *   step   yearly SIP increase, %
   *   delay  years to wait before starting the SIP (the goal date stays fixed)
   */
  function plan(opts) {
    var delay = opts.delay || 0;
    var investYears = opts.years - delay;
    if (investYears < 1) return null;

    var target = opts.goal * Math.pow(1 + opts.infl / 100, opts.years);
    var savedGrowth = opts.saved * Math.pow(1 + opts.ret / 100, opts.years);
    var gap = Math.max(0, target - savedGrowth);
    var unit = unitSipCorpus(investYears, opts.ret, opts.step);
    var sip = gap / unit;

    var contributed = 0;
    var months = Math.round(investYears * 12);
    for (var m = 0; m < months; m++) {
      contributed += sip * Math.pow(1 + opts.step / 100, Math.floor(m / 12));
    }

    return {
      target: target,            // what the goal costs on the goal date
      savedGrowth: savedGrowth,  // existing savings, grown to the goal date
      gap: gap,                  // what the SIP has to build
      sip: sip,                  // first-year monthly SIP
      invested: opts.saved + contributed,
      investYears: investYears
    };
  }

  // Year-by-year numbers for the chart and the table (no delay).
  function schedule(opts, sip) {
    var r = monthlyRate(opts.ret);
    var bal = opts.saved;
    var invested = opts.saved;
    var rows = [{ year: 0, corpus: bal, invested: invested, goalCost: opts.goal }];
    var months = Math.round(opts.years * 12);
    for (var m = 0; m < months; m++) {
      var c = sip * Math.pow(1 + opts.step / 100, Math.floor(m / 12));
      bal = (bal + c) * (1 + r);
      invested += c;
      if ((m + 1) % 12 === 0) {
        var y = (m + 1) / 12;
        rows.push({
          year: y,
          corpus: bal,
          invested: invested,
          goalCost: opts.goal * Math.pow(1 + opts.infl / 100, y)
        });
      }
    }
    return rows;
  }

  // Monthly SIP needed if you start now, or after 1, 2, 3 years.
  function delayTable(opts, maxDelay) {
    var out = [];
    var base = plan(opts);
    for (var d = 0; d <= maxDelay; d++) {
      var p = plan(Object.assign({}, opts, { delay: d }));
      if (!p) break;
      out.push({
        delay: d,
        sip: p.sip,
        extra: p.sip - base.sip,
        extraPct: base.sip > 0 ? (p.sip / base.sip - 1) * 100 : 0
      });
    }
    return out;
  }

  return {
    monthlyRate: monthlyRate,
    unitSipCorpus: unitSipCorpus,
    plan: plan,
    schedule: schedule,
    delayTable: delayTable
  };
});
