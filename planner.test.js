// Run with: node planner.test.js
const assert = require('assert');
const P = require('./planner.js');

const base = { goal: 2500000, years: 10, ret: 12, infl: 6, saved: 0, step: 0 };

// 1. Inflated target matches the formula goal * (1 + i)^n
const plan = P.plan(base);
assert(Math.abs(plan.target - 2500000 * Math.pow(1.06, 10)) < 1e-6, 'target');

// 2. Closed-form check for a flat SIP paid at the start of each month:
//    FV = SIP * ((1+r)^N - 1) / r * (1+r)
const r = P.monthlyRate(12);
const annuityDue = (Math.pow(1 + r, 120) - 1) / r * (1 + r);
assert(Math.abs(plan.sip - plan.target / annuityDue) < 1e-6, 'sip closed form');

// 3. Simulating that SIP lands exactly on the target
const rows = P.schedule(base, plan.sip);
const last = rows[rows.length - 1];
assert(Math.abs(last.corpus - plan.target) < 1, 'schedule hits target');
assert.strictEqual(rows.length, 11, 'year 0..10');
assert(Math.abs(last.goalCost - plan.target) < 1e-6, 'goal cost line ends at target');

// 4. Savings that already cover the goal need no SIP
const rich = P.plan(Object.assign({}, base, { saved: 5000000 }));
assert.strictEqual(rich.sip, 0, 'no SIP needed');

// 5. Step-up lowers the starting SIP, and the schedule still hits the target
const stepped = Object.assign({}, base, { step: 10 });
const sp = P.plan(stepped);
assert(sp.sip < plan.sip, 'step-up lowers first SIP');
const sl = P.schedule(stepped, sp.sip);
assert(Math.abs(sl[sl.length - 1].corpus - sp.target) < 1, 'stepped schedule hits target');

// 6. Waiting makes the SIP bigger every year
const dt = P.delayTable(base, 3);
assert.strictEqual(dt.length, 4);
assert(dt[1].sip > dt[0].sip && dt[2].sip > dt[1].sip && dt[3].sip > dt[2].sip, 'delay costs more');
assert.strictEqual(dt[0].extra, 0);

// 7. Cannot delay past the goal date
assert.strictEqual(P.plan(Object.assign({}, base, { years: 2, delay: 2 })), null);

console.log('All planner tests passed.');
console.log('Example: Rs 25,00,000 in 10 years -> target Rs ' + Math.round(plan.target).toLocaleString('en-IN') +
  ', SIP Rs ' + Math.round(plan.sip).toLocaleString('en-IN') + '/month');
