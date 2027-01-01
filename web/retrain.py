"""Custom split of SQuAD v1.1 dev, CC BY-SA 4.0. See README.md."""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from sklearn.neural_network import MLPClassifier
from threadpoolctl import threadpool_limits

with tempfile.TemporaryDirectory() as tmp:
    f=Path(tmp)/'pairs.json'
    subprocess.run(['node','prepare.mjs',sys.argv[1],str(f)],check=True)
    data=json.loads(f.read_text())
train=[row for i,group in data if i%5 for row in group]
test=[group for i,group in data if i%5==0]
X,y=map(np.array,zip(*train))
with threadpool_limits(limits=1):
    m=MLPClassifier(hidden_layer_sizes=(16,8),random_state=23,max_iter=100,early_stopping=True).fit(X,y)
    base=json.loads(Path('baseline.js').read_text().split('default ')[1])
    counts=[0,0]
    for group in test:
        x,labels=map(np.array,zip(*group))
        for j,scores in enumerate([x[:,:10]@base['weights']+base['bias'],m.predict_proba(x)[:,1]]):
            counts[j]+=int(labels[np.argmax(scores)])
stats=dict(train_questions=len(data)-len(test),train_pairs=len(train),test_questions=len(test),baseline_top1=counts[0],mlp_top1=counts[1])
print(stats)
payload=dict(stats=stats,layers=[dict(w=w.round(7).tolist(),b=b.round(7).tolist()) for w,b in zip(m.coefs_,m.intercepts_)])
Path('neural.js').write_text('export default '+json.dumps(payload)+'\n')
