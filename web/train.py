"""Rebuild the offline classifier from labelled, authored examples. Run in web/."""
import json, subprocess
from pathlib import Path
from sklearn.linear_model import LogisticRegression

# Question | supporting statement | misleading or incomplete statement
examples = """What is the course fee?|The course fee is 700 rupees.|Course fee pending.
When is the final exam?|The final exam will be on 14 June.|The final exam timetable is unavailable.
What is the battery capacity?|Battery capacity: 5000 mAh.|Battery capacity testing begins tomorrow.
Who designed the library?|The library was designed by Maya.|Library design is pending.
Where is the research centre?|The research centre is in Salem.|Where is the research centre?
What is the project cost?|Project price reached 36 lakh.|Project cost not reported.
How much water was collected?|Water collected: 40 litres.|Water was collected.
What is the vehicle speed?|Vehicle speed reached 90 km/h.|Vehicle speed was unknown.
What is the test result?|The test outcome was negative.|The test result is pending.
What is the meeting location?|Meeting site: Hall C.|The meeting location is not given.
What is the admission deadline?|Admission deadline is July 8.|Admission deadline?
What was the annual revenue?|Annual revenue reached 45 million.|Annual revenue is not available.
How many students enrolled?|320 students enrolled in June.|Students enrolled in June.
How is energy stored?|Energy is stored in batteries.|How is energy stored?
Which city hosts the event?|The event is hosted in the city of Pune.|Event city pending.
What material is the case made from?|The case material is aluminium.|Material cost was 35.
When did construction start?|Construction began in 1993.|Construction start date unavailable.
What was the room temperature?|Room temperature was 25 degrees.|Room temperature monitoring.
பயிற்சி கட்டணம் எவ்வளவு?|பயிற்சி கட்டணம் 500 ரூபாய் ஆகும்.|பயிற்சி கட்டணம் தெரியவில்லை.
தேர்வு தேதி என்ன?|தேர்வு தேதி 15 மார்ச்.|தேர்வு தேதி குறிப்பிடப்படவில்லை.
மாநாடு எங்கு நடைபெறும்?|மாநாடு ஈரோட்டில் நடைபெறும்.|மாநாடு எங்கு நடைபெறும்?
மின் உற்பத்தி எவ்வளவு?|மின் உற்பத்தி 75 மெகாவாட் ஆகும்.|மின் உற்பத்தி தெரியவில்லை.
அலுவலகம் எங்கே?|அலுவலகம் சென்னையில் உள்ளது.|அலுவலகம் எங்கே?
கல்லூரி எங்கு உள்ளது?|கல்லூரி கோவையில் உள்ளது.|கல்லூரி இடம் தெரியவில்லை.
Who approved the plan?|The board approved the plan.|Plan approval pending.
Which tool measures pressure?|A gauge measures pressure.|The tool measures voltage.
What is the sample size?|Sample size was 45.|Sample size?
How many trees were planted?|Volunteers planted 840 trees.|Trees planted.
What is the average rainfall?|Average rainfall reached 700 mm.|Average rainfall is unknown.
What was the maximum load?|Maximum load: 50 kN.|Maximum load testing."""
rows=[line.split('|') for line in examples.splitlines()]
pairs=[]
for i,(q,yes,no) in enumerate(rows):
    pairs.extend([(q,yes,1),(q,no,0),(q,rows[(i+1)%len(rows)][1],0)])
    # Hard negatives containing a related topic but a different measurement
    pairs.append((q,yes.split()[0]+' registration number: 52.',0))
script="""import {features,query} from './features.js';import fs from 'node:fs';
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(([q,s])=>features(query(q),s))))"""
x=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],input=json.dumps(pairs).encode()))
model=LogisticRegression(C=3,class_weight='balanced',random_state=7).fit(x,[p[2] for p in pairs])
Path('weights.js').write_text('export default '+json.dumps(dict(name='Nexus Evidence 1',pairs=len(x),bias=model.intercept_[0],weights=model.coef_[0].tolist()))+'\n')
