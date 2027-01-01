"""Train a small bilingual action selector. Run with NumPy from web/."""
import json,base64,numpy as np
from pathlib import Path
rng=np.random.default_rng(56)
patterns=[
'what is topic|explain topic|topic meaning|define topic|topic na enna|topic என்றால் என்ன|topic பற்றி சொல்லு|topic definition|tell me about topic|topic விளக்கம்|how does topic work',
'example of topic|show me an example of topic|topic example|topic examples only|give a practical example for topic|topic use case|topic உதாரணம்|topic எடுத்துக்காட்டு கொடு|topic example kudu|topic க்கு ஒரு உதாரணம் சொல்லு|sample for topic|give me an example|example only',
'explain topic with example|define topic with an example|what is topic give an example|topic definition and example|topic meaning with examples|topic example oda explain pannu|topic உதாரணத்துடன் விளக்கு|topic எடுத்துக்காட்டுடன் விளக்கவும்|topic விளக்கம் மற்றும் உதாரணம்|explain topic and show an example|topic with a practical example|explain with examples',
'quiz me on topic|topic quiz|test me on topic|ask me a question about topic|topic கேள்வி கேள்|topic வினாடி வினா|topic test pannu|quiz me|test me|give me a quiz on topic',
'topic price|topic jobs|download topic|topic news|topic error|history of topic|topic salary|buy topic|topic விலை|topic வேலைவாய்ப்பு|topic install|topic release date|topic code|topic book|topic exam date|topic movie|topic forecast|who invented topic']
extra=[
 'break down topic|teach me topic|topic basics|topic explain pannu|topic பற்றி விளக்கு|topic எதற்கு',
 'give a real world example of topic|illustrate topic|topic eduthukaattu kudu|topic udharnam sollu|topic உதாரணம் மட்டும்|topic எடுத்துக்காட்டு காட்டு|one simple example for topic|example mattum|sample of topic',
 'teach me topic with an example|topic விளக்கம் உதாரணத்துடன்|explain topic with a real world example|topic example உடன் விளக்கு|topic udharnam oda explain pannu|explain topic and give one example|topic explain with example|show topic definition and example',
 'practice topic|challenge me on topic|topic kelvi kelu|topic பற்றி ஒரு கேள்வி கேள்|topic சோதனை|topic quiz kudu|give me a practice question on topic|quiz me about topic|topic practice quiz|ask a quiz question on topic',
 'topic interview jobs|example of topic errors|topic paid course|topic question paper download|topic exam results|topic news today|topic quiz app download']
patterns=[a+'|'+b for a,b in zip(patterns,extra)]
samples={}
for label,group in enumerate(patterns):
 for phrase in group.split('|'):
  for prefix in ['','please ','can you ','எனக்கு ']:
   for suffix in ['',' please',' in tamil',' in english',' தமிழில்',' tamil la']:
    samples[prefix+phrase+suffix]=label
vocab=['_','?','!']+sorted(set(' '.join(samples).split()))
t=16;d=16
X=np.array([([0]*t+[vocab.index(w) for w in s.split()]+[2])[-t:] for s in samples])
Y=np.array(list(samples.values()))
def init(a,b):return rng.normal(0,.16,(a,b)).astype('f')
W=[init(len(vocab),d),init(t,d)]+[init(a,b) for _ in range(2) for a,b in [(d,3*d),(d,d),(d,2*d),(2*d,d)]]+[init(d,5)]
M=[np.zeros_like(w) for w in W];V=[a.copy() for a in M]
def norm(x):return x/np.sqrt((x*x).mean(-1,keepdims=True)+1e-5)
def back(x,y,g):return (g-y*(g*y).mean(-1,keepdims=True))/np.sqrt((x*x).mean(-1,keepdims=True)+1e-5)
def soft(x):
 a=np.exp(x-x.max(-1,keepdims=True));return a/a.sum(-1,keepdims=True)
def prod(x,y):return x.reshape(-1,x.shape[-1]).T@y.reshape(-1,y.shape[-1])
def tr(x):return x.swapaxes(-2,-1)
for step in range(1,2001):
 idx=rng.integers(len(X),size=32);ids=X[idx].copy()
 ids[(ids>2)&(rng.random(ids.shape)<.035)]=1
 curr=W[0][ids]+W[1];cache=[]
 for i in [2,6]:
  A,B,C,D=W[i:i+4]
  x=curr;u=norm(x);q,k,z=np.split(u@A,3,-1)
  att=soft(q@tr(k)/4-(ids[:,None,:]==0)*np.float32(1e5))
  h=att@z;y=x+h@B;r=norm(y);f=np.maximum(0,r@C)
  curr=y+f@D
  cache.append((x,u,q,k,z,att,h,y,r,f))
 a=norm(curr[:,-1]);p=soft(a@W[-1])
 if step%400==0:print(step,len(samples),sum(w.size for w in W),float(-np.log(p[np.arange(32),Y[idx]]).mean()),flush=True)
 p[np.arange(32),Y[idx]]-=1;p/=32
 G=[None]*len(W);G[-1]=a.T@p
 g=np.zeros_like(curr);g[:,-1]=back(curr[:,-1],a,p@W[-1].T)
 for i in [6,2]:
  A,B,C,D=W[i:i+4];x,u,q,k,z,att,h,y,r,f=cache.pop()
  gf=(g@D.T)*(f>0);gy=g+back(y,r,gf@C.T);gh=gy@B.T
  ga=gh@tr(z);gs=att*(ga-(ga*att).sum(-1,keepdims=True))/4
  gq=np.concatenate([gs@k,tr(gs)@q,tr(att)@gh],-1)
  G[i:i+4]=[prod(u,gq),prod(h,gy),prod(r,gf),prod(f,g)]
  g=gy+back(x,u,gq@A.T)
 G[0]=np.zeros_like(W[0]);np.add.at(G[0],ids,g);G[1]=g.sum(0)
 for w,m,b,grad in zip(W,M,V,G):
  m*=.9;m+=.1*grad;b*=.99;b+=.01*grad**2
  w-=.003*m/(np.sqrt(b)+1e-7)
packed=[]
for w in W:
 scale=float(abs(w).max()/127)
 packed.append([scale,base64.b64encode(np.rint(w/scale).astype('b').tobytes()).decode()])
Path('actions.js').write_text('export default '+json.dumps([vocab,packed],ensure_ascii=False))
