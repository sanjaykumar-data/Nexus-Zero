"""Build the offline fact tables from two public data snapshots. See README."""
import csv,json,sys
from pathlib import Path
fields=['ISO3166-1-Alpha-2','CLDR display name','Capital','ISO4217-currency_alphabetic_code','Region Name']
rows=[[r[f] for f in fields] for r in csv.DictReader(open(sys.argv[1],encoding='utf8'))]
for row in rows:
    if row[0]=='LK':row[2]='Sri Jayawardenepura Kotte (legislative), Colombo (executive and judicial)'
    if row[0]=='ZA':row[2]='Pretoria, Cape Town, Bloemfontein'
    if row[0]=='US':row[2]='Washington, D.C.'
elements=json.load(open(sys.argv[2],encoding='utf8'))
if isinstance(elements,dict):elements=[[e['name'],e['symbol'],e['atomic_mass']] for e in elements['elements'][:118]]
assert len(rows)==249 and len(elements)==118
Path('catalog.js').write_text('export const countries='+json.dumps(rows,ensure_ascii=False)+'\nexport const elements='+json.dumps(elements,ensure_ascii=False)+'\n')
