"""Separate 49mm detail crop camera; old fixed50 margin HOLD preserved. Source only."""
import pathlib,json,hashlib,numpy as np
D=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
old=D/'camera-static.json';assert H(old)=='0ad7cea175161328a8a0bb1a176ff1444ffc536facdff1cab0b664a666771d9c' and json.loads(old.read_text())['terminal']=='HOLD_PLANT3_ORIGINAL_STUDIO_CAMERA_MARGIN'
s=D/'static.json';assert H(s)=='f9c81e0341cd35e6d99fd3a8b6b62dec4064b77ee98607dba61025c854499d2b';B=json.loads(s.read_text());p=pathlib.Path('/tmp/east-court-PLANT1-source/static.json');assert H(p)=='531f88c2717e41fdb2dec5be4f5f05ee3aa2a378659ec9d0ecd88d1aba603b4d';A=json.loads(p.read_text())
oldposes=pathlib.Path('/tmp/east-court-PLANT1-studio-render-actual/studio-preflight.json');assert H(oldposes)=='e7289704de20710bb2aa98bd5bf96b904b6b90b1163a72266a78bf0d183a2740';P=json.loads(oldposes.read_text())['poses'];poses={k:{q:v for q,v in p['pose'].items()if q in ('eye','target','lens')}for k,p in P.items()};poses['detail']['lens']=49
def unit(v):return v/np.linalg.norm(v)
# Reuse exact original geometric raster implementation without executing its source generation.
src=(D/'static.py').read_text();assert H(D/'static.py')=='b7d5a6751cd2665076691d0480aef8cf4d58c5e3ac62db2df4dac1501768f8c7';exec(compile(src[src.index('def raster('):src.index('measure={}')],str(D/'static.py'),'exec'))
def bounds(S,p,key):
 V=[]
 for q in S['roles']:
  a=np.array(q['verticesGltfMm'])[:,[0,2,1]]/1000;a[:,1]*=-1
  if key=='whole':V.extend(a)
  else:
   for z in q['parts']:
    if z['tag'].startswith('plant0-'):V.extend(a[z['start']:z['start']+z['vertices']])
 v=np.array(V);e=np.array(p['eye']);f=unit(np.array(p['target'])-e);r=unit(np.cross(f,[0,0,1]));u=np.cross(r,f);d=v-e;z=d@f;xy=np.stack([.5+(d@r)/z*p['lens']/36,.5+(d@u)/z*p['lens']/36*16/9],1)
 return {'box':[xy.min(0).tolist(),xy.max(0).tolist()],'minDepthM':float(z.min())}
res={};g={}
for k,p in poses.items():
 a,b=bounds(A,p,k),bounds(B,p,k);x,y=raster(A['roles'],p),raster(B['roles'],p);ratio=y['leaf']/x['leaf'];share=y['leaf']/(y['leaf']+y['stem']);oldshare=x['leaf']/(x['leaf']+x['stem'])
 g[k+'Margin']=all(.05<=v<=.95 for z in [a,b] for row in z['box']for v in row)and min(a['minDepthM'],b['minDepthM'])>.35;g[k+'Coverage']=ratio>=1.6 and share>=.75 and share>oldshare
 res[k]={'pose':p,'A':a,'B':b,'A_roleMask':x,'B_roleMask':y,'leafRatio':ratio,'leafShareA':oldshare,'leafShareB':share}
R={'terminal':'PASS_PLANT3_STUDIO49_SOURCE_CAMERA_ONLY'if all(g.values())else'HOLD_PLANT3_STUDIO49_SOURCE_CAMERA','priorOldDetailHOLD_SHA':H(old),'sourceA_SHA':H(pathlib.Path('/tmp/east-court-PLANT1-source/static.json')),'sourceB_SHA':H(s),'gates':g,'poses':res,'scope':'new detail lens49mm, same eye/target, whole original40; fresh same-profile A0/B/A1, no historical detail RGB claim'}
(D/'camera49-static.json').write_text(json.dumps(R,indent=2)+'\n');assert all(g.values());print(R['terminal'],res)
