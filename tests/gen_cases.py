import json, random, sys
random.seed(103)
cases = []
def add(id_, **kw):
    base = dict(fy='FY2027', grade='1', salary=0, pension=0, age65=False, otherIncome=0, dependents=0,
                otherDeductions=0, humanDedDiff=50000, kintoBase=5000, ratePct=10, seikatsu=False, special=False,
                otherTaxable=False, kintoLimitOverride='', shotokuLimitOverride='')
    base.update(kw); cases.append({'id': id_, 'input': base})
add('T01', salary=1190000)
add('T02', salary=1191000)
add('T03', grade='3', salary=1150000)
add('T04', fy='FY2026', dependents=2, salary=1900000)
add('T05', pension=2110000, age65=True, dependents=1)
add('T06a', special=True, dependents=1, salary=2000000)
add('T06b')
for i in range(300):
    add('R%03d' % i, fy=random.choice(['FY2026','FY2027']), grade=random.choice(['1','2','3']),
        salary=random.choice([0, random.randint(0, 3000000), random.randint(0, 12000000)]),
        pension=random.choice([0, random.randint(0, 5000000)]), age65=random.random() < .5,
        otherIncome=random.choice([0, random.randint(0, 800000)]), dependents=random.randint(0, 5),
        otherDeductions=random.choice([0, random.randint(0, 600000)]),
        humanDedDiff=random.choice([0, 50000, random.randint(0, 200000)]),
        ratePct=random.choice([10, 10, 8, 12.5]), seikatsu=random.random() < .05,
        special=random.random() < .1, otherTaxable=random.random() < .2)
json.dump(cases, open(sys.argv[1], 'w'), ensure_ascii=False)
