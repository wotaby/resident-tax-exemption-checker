// usage: node run_cases.js cases.json  -> prints JSON array of results
const C = require('../calc.js');
const cases = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const out = cases.map(c => { const r = C.compute(c.input); return { id: c.id, totalIncome: r.totalIncome, kintoLimit: r.kintoLimit, shotokuLimit: r.shotokuLimit, kintoTax: r.kintoTax, shotokuTax: r.shotokuTax, totalTax: r.totalTax, isExemptHousehold: r.isExemptHousehold }; });
process.stdout.write(JSON.stringify(out));
