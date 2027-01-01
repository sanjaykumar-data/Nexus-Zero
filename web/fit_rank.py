import numpy as np, sys, json
from sklearn.linear_model import LogisticRegression
from threadpoolctl import threadpool_limits
from pathlib import Path
x=np.fromfile(sys.argv[1],dtype='<f4').reshape(-1,26)
y=np.arange(len(x))%2
x[::2]*=-1
with threadpool_limits(limits=2):
    model=LogisticRegression(fit_intercept=False,C=.05,max_iter=150).fit(x,y)
Path('rank.js').write_text('export const rankWeights='+json.dumps(model.coef_[0].round(6).tolist())+'\n')
