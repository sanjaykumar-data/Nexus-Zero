"""Run node fit53.mjs then python fit53.py with numpy and sklearn."""
import json
import numpy as np
from sklearn.linear_model import LogisticRegression
a=np.array(json.load(open('pairs53.json')))
model=LogisticRegression(C=12,max_iter=500).fit(a[:,:-1],a[:,-1])
w=np.r_[model.intercept_,model.coef_[0]]
print(len(a),int(a[:,-1].sum()),w)
open('coeff.js','w').write('export default '+json.dumps(w.round(6).tolist())+'\n')
