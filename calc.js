(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Calc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function calcSalaryIncome(rev, fy) {
    rev = Math.max(0, Math.floor(rev || 0));
    if (fy === 'FY2026') {
      if (rev <= 1900000) return Math.max(0, rev - 650000);
    } else {
      if (rev < 741000) return 0;
      if (rev < 2191000) return rev - 740000;
      if (rev < 2193000) return 1451000;
      if (rev < 2196000) return 1453000;
      if (rev < 2200000) return 1456000;
    }
    if (rev <= 3600000) return Math.max(0, rev - Math.floor(rev * 0.3 + 80000));
    if (rev <= 6600000) return Math.max(0, rev - Math.floor(rev * 0.2 + 440000));
    if (rev <= 8500000) return Math.max(0, rev - Math.floor(rev * 0.1 + 1100000));
    return Math.max(0, rev - 1950000);
  }
  function calcPensionIncome(rev, age65, otherIncome) {
    rev = Math.max(0, Math.floor(rev || 0));
    if (rev === 0) return 0;
    var o = otherIncome || 0;
    var adj = o <= 10000000 ? 0 : (o <= 20000000 ? 100000 : 200000);
    var ded;
    if (age65) {
      if (rev < 3300000) ded = 1100000 - adj;
      else if (rev < 4100000) ded = Math.floor(rev * 0.25 + 275000) - adj;
      else if (rev < 7700000) ded = Math.floor(rev * 0.15 + 685000) - adj;
      else if (rev < 10000000) ded = Math.floor(rev * 0.05 + 1455000) - adj;
      else ded = 1955000 - adj;
    } else {
      if (rev < 1300000) ded = 600000 - adj;
      else if (rev < 4100000) ded = Math.floor(rev * 0.25 + 275000) - adj;
      else if (rev < 7700000) ded = Math.floor(rev * 0.15 + 685000) - adj;
      else if (rev < 10000000) ded = Math.floor(rev * 0.05 + 1455000) - adj;
      else ded = 1955000 - adj;
    }
    return Math.max(0, rev - Math.max(0, ded));
  }
  function limits(grade, N) {
    var g = String(grade);
    var k, s;
    if (g === '1') {
      k = N === 1 ? 450000 : 350000 * N + 100000 + 210000;
      s = N === 1 ? 450000 : 350000 * N + 100000 + 320000;
    } else if (g === '2') {
      k = N === 1 ? 415000 : 315000 * N + 100000 + 189000;
      s = N === 1 ? 450000 : 315000 * N + 100000 + 288000;
    } else {
      k = N === 1 ? 380000 : 280000 * N + 100000 + 168000;
      s = N === 1 ? 450000 : 280000 * N + 100000 + 256000;
    }
    return { kinto: k, shotoku: s };
  }
  function basicDedOf(t) {
    if (t <= 24000000) return 430000;
    if (t <= 24500000) return 290000;
    if (t <= 25000000) return 150000;
    return 0;
  }
  // Core tax computation for a given totalIncome (limits fixed)
  function taxFor(totalIncome, p, kintoLimit, shotokuLimit, flags) {
    var kintoBase = p.kintoBase;
    var rate = p.rate;
    var isKinto, isShotoku;
    if (flags.seikatsu) { isKinto = true; isShotoku = true; }
    else if (flags.special && totalIncome <= 1350000) { isKinto = true; isShotoku = true; }
    else { isKinto = totalIncome <= kintoLimit; isShotoku = totalIncome <= shotokuLimit; }
    var kintoTax = isKinto ? 0 : kintoBase;
    var shotokuTax = 0, taxable1000 = 0, rawShotoku = 0, adjCredit = 0;
    if (!isShotoku) {
      var bd = basicDedOf(totalIncome);
      taxable1000 = Math.floor(Math.max(0, totalIncome - (bd + p.otherDeductions)) / 1000) * 1000;
      rawShotoku = Math.round(taxable1000 * rate);
      if (taxable1000 <= 2000000) adjCredit = Math.round(Math.min(p.humanDedDiff, taxable1000) * 0.05);
      else adjCredit = Math.max(2500, Math.round(Math.max(0, p.humanDedDiff - (taxable1000 - 2000000)) * 0.05));
      var pre = Math.max(0, rawShotoku - adjCredit);
      if (totalIncome - pre < shotokuLimit) shotokuTax = Math.max(0, totalIncome - shotokuLimit);
      else shotokuTax = pre;
      shotokuTax = Math.floor(shotokuTax / 100) * 100;
    }
    return { isKintoExempt: isKinto, isShotokuExempt: isShotoku, kintoTax: kintoTax, shotokuTax: shotokuTax,
      totalTax: kintoTax + shotokuTax, taxable1000: taxable1000, rawShotoku: rawShotoku, adjCredit: adjCredit };
  }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function compute(inp) {
    var p = {
      fy: inp.fy === 'FY2026' ? 'FY2026' : 'FY2027',
      grade: String(inp.grade || '1'),
      salary: Math.max(0, num(inp.salary, 0)),
      pension: Math.max(0, num(inp.pension, 0)),
      age65: !!inp.age65,
      otherIncome: Math.max(0, num(inp.otherIncome, 0)),
      dependents: Math.max(0, Math.floor(num(inp.dependents, 0))),
      otherDeductions: Math.max(0, num(inp.otherDeductions, 0)),
      humanDedDiff: Math.max(0, num(inp.humanDedDiff, 50000)),
      kintoBase: Math.max(0, num(inp.kintoBase, 5000)),
      rate: Math.max(0, num(inp.ratePct, 10)) / 100,
      seikatsu: !!inp.seikatsu, special: !!inp.special, otherTaxable: !!inp.otherTaxable
    };
    var salInc = calcSalaryIncome(p.salary, p.fy);
    var penInc = calcPensionIncome(p.pension, p.age65, p.otherIncome);
    var adjDed = 0;
    if (salInc > 0 && penInc > 0 && salInc + penInc > 100000) {
      adjDed = Math.min(100000, (salInc + penInc) - 100000);
      salInc = Math.max(0, salInc - adjDed);
    }
    var total = salInc + penInc + p.otherIncome;
    var N = 1 + p.dependents;
    var lim = limits(p.grade, N);
    var kintoLimit = (inp.kintoLimitOverride !== '' && inp.kintoLimitOverride != null && isFinite(Number(inp.kintoLimitOverride))) ? Number(inp.kintoLimitOverride) : lim.kinto;
    var shotokuLimit = (inp.shotokuLimitOverride !== '' && inp.shotokuLimitOverride != null && isFinite(Number(inp.shotokuLimitOverride))) ? Number(inp.shotokuLimitOverride) : lim.shotoku;
    var flags = { seikatsu: p.seikatsu, special: p.special };
    var t = taxFor(total, p, kintoLimit, shotokuLimit, flags);
    var next = taxFor(total + 1000, p, kintoLimit, shotokuLimit, flags);
    var isExemptHousehold = t.isKintoExempt && !p.otherTaxable;
    var level = t.isKintoExempt ? (t.isShotokuExempt ? 'both_exempt' : 'kinto_exempt_only') : (t.isShotokuExempt ? 'shotoku_exempt_only' : 'both_taxed');
    return {
      salaryIncome: salInc, pensionIncome: penInc, adjDed: adjDed, totalIncome: total, N: N,
      kintoLimit: kintoLimit, shotokuLimit: shotokuLimit,
      isKintoExempt: t.isKintoExempt, isShotokuExempt: t.isShotokuExempt, isExemptHousehold: isExemptHousehold,
      level: level, marginToKintoLimit: kintoLimit - total,
      kintoTax: t.kintoTax, shotokuTax: t.shotokuTax, totalTax: t.totalTax,
      taxable1000: t.taxable1000, rawShotoku: t.rawShotoku, adjCredit: t.adjCredit,
      taxAtPlus1000: next.totalTax, cliffJump: next.totalTax - t.totalTax
    };
  }
  return { compute: compute, calcSalaryIncome: calcSalaryIncome, calcPensionIncome: calcPensionIncome, limits: limits };
});
