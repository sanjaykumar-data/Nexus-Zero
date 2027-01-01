"""From web/ run OPENBLAS_NUM_THREADS=1 python transformer.py (NumPy 2.x)."""
import json, numpy as np,base64
from pathlib import Path
rng=np.random.default_rng(53)
topics=json.loads(Path('topics.js').read_text()[15:])
verses=sum([json.loads(Path(f'k{i}.json').read_text()) for i in range(10)],[])
groups=[verses,[s for row in topics for s in row[1:] if s.isascii()],[s for row in topics for s in row[1:] if not s.isascii()]]
# Split entire records before sampling. Keep every tenth record out of training.
train=['\n'.join(s.lower() for i,s in enumerate(g) if i%10) for g in groups]
test=['\n'.join(s.lower() for i,s in enumerate(g) if not i%10) for g in groups]
train.append('\n'.join(r[0].replace('|','\n').lower() for r in topics))
chars='�'+''.join(sorted(set(''.join(train))))
v=len(chars); d=40; t=32; heads=2; width=d//heads
def encode(s):return np.array([max(0,chars.find(c)) for c in s])
data=list(map(encode,train))
def init(a,b,scale):return rng.normal(0,scale,(a,b)).astype('f')
W=[init(v,d,.25),init(t,d,.04),init(d,3*d,.18),init(d,d,.15),init(d,2*d,.18),init(2*d,d,.12),init(d,v,.1)]
M=[np.zeros_like(w) for w in W];V=[w.copy() for w in M]
mask=np.triu(np.full((t,t),-1e6,'f'),1)
def norm(x):return x/np.sqrt((x*x).mean(-1,keepdims=True)+1e-5)
def back(x,y,g):return (g-y*(g*y).mean(-1,keepdims=True))/np.sqrt((x*x).mean(-1,keepdims=True)+1e-5)
def soft(x):
 a=np.exp(x-x.max(-1,keepdims=True));return a/a.sum(-1,keepdims=True)
def prod(x,y):return x.reshape(-1,x.shape[-1]).T@y.reshape(-1,y.shape[-1])
def split(x):return x.reshape(-1,t,heads,width).transpose(0,2,1,3).reshape(-1,t,width)
def merge(x):return x.reshape(-1,heads,t,width).transpose(0,2,1,3).reshape(-1,t,d)
def run(batch,step=0):
 E,P,A,B,C,D,H=W
 ids=batch[:,:-1]; labels=batch[:,1:].flatten()
 x=E[ids]+P; u=norm(x)
 q,k,z=map(split,np.split(u@A,3,axis=-1))
 att=soft((q@k.transpose(0,2,1))/width**.5+mask)
 h=merge(att@z); y=x+h@B; r=norm(y)
 f=np.maximum(0,r@C); j=y+f@D; l=norm(j)
 p=soft(l@H).reshape(-1,v)
 idx=np.arange(len(labels)); loss=-np.log(p[idx,labels]+1e-12).mean()
 if not step:return float(loss),float((p.argmax(1)==labels).mean())
 p[idx,labels]-=1; g=p.reshape(*ids.shape,v)/len(labels)
 gj=back(j,l,g@H.T); gf=(gj@D.T)*(f>0)
 gy=gj+back(y,r,gf@C.T); gh=split(gy@B.T)
 ga=gh@z.transpose(0,2,1)
 gs=att*(ga-(ga*att).sum(-1,keepdims=True))/width**.5
 gqkv=np.concatenate([merge(gs@k),merge(gs.transpose(0,2,1)@q),merge(att.transpose(0,2,1)@gh)],-1)
 gx=gy+back(x,u,gqkv@A.T); ge=np.zeros_like(E);np.add.at(ge,ids,gx)
 for w,m,b,grad in zip(W,M,V,[ge,gx.sum(0),prod(u,gqkv),prod(h,gy),prod(r,gf),prod(f,gj),prod(l,g)]):
  m*=.9;m+=.1*grad;b*=.99;b+=.01*grad**2
  w-=.003*min(1,(6001-step)/1200+.12)*m/(np.sqrt(b)+1e-7)
 return float(loss)
def evaluate():
 return [run(np.lib.stride_tricks.sliding_window_view(encode(s),t+1)[::t]) for s in test]
print(v,sum(w.size for w in W),list(map(len,groups)),evaluate(),flush=True)
for step in range(1,6001):
 batch=np.concatenate([a[rng.integers(len(a)-t,size=(n,1))+np.arange(t+1)] for a,n in zip(data,[9,4,2,2])])
 loss=run(batch,step)
 if step%1000==0:print(step,loss,evaluate(),flush=True)
original=W
for limit in [127]:
 packed=[];W=[]
 for w in original:
  scale=float(abs(w).max()/limit);q=np.rint(w/scale).astype('b')
  W.append(q.astype('f')*scale)
  packed.append([scale,base64.b64encode(q.tobytes()).decode()])
 print(limit,evaluate(),flush=True)
Path('tiny.js').write_text('export default '+json.dumps([chars,packed],ensure_ascii=False))
