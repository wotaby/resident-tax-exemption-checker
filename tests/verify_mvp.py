"""Independent Python (Decimal) implementation + JS comparison. Run: python -I tests/verify_mvp.py"""
import json, os, subprocess, sys
from decimal import Decimal as D, ROUND_HALF_UP, ROUND_FLOOR
HERE = os.path.dirname(os.path.abspath(__file__))
def rhu(x): return int(D(x).quantize(D(1), rounding=ROUND_HALF_UP))
def fl(x): return int(D(x).to_integral_value(rounding=ROUND_FLOOR))

def salary_income(rev, fy):
    rev = int(rev)
    if fy == 'FY2026':
        if rev <= 1900000: return max(0, rev - 650000)
    else:
        if rev < 741000: return 0
        if rev < 2191000: return rev - 740000
        if rev < 2193000: return 1451000
        if rev < 2196000: return 1453000
        if rev < 2200000: return 1456000
    r = D(rev)
    if rev <= 3600000: return max(0, rev - fl(r * D('0.3') + 80000))
    if rev <= 6600000: return max(0, rev - fl(r * D('0.2') + 440000))
    if rev <= 8500000: return max(0, rev - fl(r * D('0.1') + 1100000))
    return max(0, rev - 1950000)

def pension_income(rev, a65, other):
    rev = int(rev)
    if rev == 0: return 0
    adj = 0 if other <= 10_000_000 else (100000 if other <= 20_000_000 else 200000)
    r = D(rev)
    if a65 and rev < 3300000: ded = 1100000 - adj
    elif (not a65) and rev < 1300000: ded = 600000 - adj
    elif rev < 4100000: ded = fl(r * D('0.25') + 275000) - adj
    elif rev < 7700000: ded = fl(r * D('0.15') + 685000) - adj
    elif rev < 10000000: ded = fl(r * D('0.05') + 1455000) - adj
    else: ded = 1955000 - adj
    return max(0, rev - max(0, ded))

def limits(grade, n):
    if grade == '1':
        return (450000 if n == 1 else 350000*n + 310000, 450000 if n == 1 else 350000*n + 420000)
    if grade == '2':
        return (415000 if n == 1 else 315000*n + 289000, 450000 if n == 1 else 315000*n + 388000)
    return (380000 if n == 1 else 280000*n + 268000, 450000 if n == 1 else 280000*n + 356000)

def py_compute(i):
    sal = salary_income(i['salary'], i['fy']); pen = pension_income(i['pension'], i['age65'], i['otherIncome'])
    if sal > 0 and pen > 0 and sal + pen > 100000:
        sal = max(0, sal - min(100000, sal + pen - 100000))
    total = sal + pen + int(i['otherIncome'])
    n = 1 + int(i['dependents']); k, s = limits(i['grade'], n)
    if i['kintoLimitOverride'] != '': k = int(i['kintoLimitOverride'])
    if i['shotokuLimitOverride'] != '': s = int(i['shotokuLimitOverride'])
    if i['seikatsu'] or (i['special'] and total <= 1350000): ek = es = True
    else: ek = total <= k; es = total <= s
    kt = 0 if ek else int(i['kintoBase']); st = 0
    if not es:
        bd = 430000 if total <= 24000000 else 290000 if total <= 24500000 else 150000 if total <= 25000000 else 0
        t1000 = fl(D(max(0, total - (bd + int(i['otherDeductions'])))) / 1000) * 1000
        raw = rhu(D(t1000) * D(str(i['ratePct'])) / 100)
        hd = int(i['humanDedDiff'])
        if t1000 <= 2000000: adj = rhu(D(min(hd, t1000)) * D('0.05'))
        else: adj = max(2500, rhu(D(max(0, hd - (t1000 - 2000000))) * D('0.05')))
        pre = max(0, raw - adj)
        st = max(0, total - s) if total - pre < s else pre
        st = fl(D(st) / 100) * 100
    return dict(totalIncome=total, kintoLimit=k, shotokuLimit=s, kintoTax=kt, shotokuTax=st, totalTax=kt+st,
                isExemptHousehold=bool(ek and not i['otherTaxable']))

EXPECTED = {  # design doc section 5 (T01-T06)
 'T01': (450000, 450000, 450000, 0, 0, 0, True),
 'T02': (451000, 450000, 450000, 5000, 1000, 6000, False),
 'T03': (410000, 380000, 450000, 5000, 0, 5000, False),
 'T04': (1250000, 1360000, 1470000, 0, 0, 0, True),
 'T05': (1010000, 1010000, 1120000, 0, 0, 0, True),
 'T06a': (1260000, 1010000, 1120000, 0, 0, 0, True),
 'T06b': (0, 450000, 450000, 0, 0, 0, True),
}
KEYS = ['totalIncome','kintoLimit','shotokuLimit','kintoTax','shotokuTax','totalTax','isExemptHousehold']
def main():
    cases = json.load(open(os.path.join(HERE, 'cases.json'), encoding='utf-8'))
    js = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'run_cases.js'), os.path.join(HERE, 'cases.json')]))
    js = {r['id']: r for r in js}
    fails = 0; passed = 0
    for c in cases:
        py = py_compute(c['input']); j = js[c['id']]
        for key in KEYS:
            if py[key] != j[key]:
                fails += 1; print('MISMATCH', c['id'], key, 'py=', py[key], 'js=', j[key]); break
        else:
            passed += 1
        if c['id'] in EXPECTED:
            exp = EXPECTED[c['id']]; got = tuple(py[k] for k in KEYS)
            if exp != got:
                fails += 1; print('SPEC-FAIL', c['id'], 'expected', exp, 'got', got)
            else:
                print('PASS spec', c['id'])
    print('JS==PY match: %d/%d, failures: %d' % (passed, len(cases), fails))
    sys.exit(1 if fails else 0)
main()
