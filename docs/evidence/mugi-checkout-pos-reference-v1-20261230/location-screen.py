"""Source-only exact support plane alternatives; keep staff screen orientation, no native placement."""
from pathlib import Path as P
import json,numpy as np,hashlib,collections
D=P('/tmp/mugi-checkout-pos-reference-v1');s=(D/'source-support.py').read_text();s=s[:s.index('# Same 61-830')];ns={};exec(compile(s,'<source-prelude>','exec'),ns);globals().update(ns)
B=P('/tmp/mugi-bread1-current-audit');m=np.load(B/'source-owner-masks.npz',allow_pickle=False);prop=m['propIndex']
eye=np.array([1.2-4.8,6.4-12.1,1.62]);aim=np.array([5.2-4.8,6.4-9.1,1.15]);F=aim-eye;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F);tanH=18/24;tanV=tanH*9/16
def project(p):
 v=p-eye;dep=v@F;assert dep.min()>0;return np.column_stack([(1+v@RR/(dep*tanH))*320,(1-v@U/(dep*tanV))*180])
res=[]
for x in [2.55,2.65,2.75,2.85,2.95,3.05,3.15]:
 pos=np.array([x,-4.7,.9]);support=[]
 for dx in [-.1795,0,.1795]:
  for dy in [-.14,0,.14]:
   e=pos+np.array([dx,dy,.65]);h=hit(e,np.array([0,0,-1.]),dat,2);support.append(bool(h and h[0]==own and abs(h[1]-.65)<2e-5))
 t=dev+pos;bb=np.r_[t.min((0,1)),t.max((0,1))];conf=np.all(np.minimum(raw.max(1),bb[3:])-np.maximum(raw.min(1),bb[:3])>1e-6,axis=1)
 if not all(support)or conf.any():res.append({'pos':pos.tolist(),'support9':all(support),'conflicts':int(conf.sum()),'eligible':False});continue
 p=project(t.reshape(-1,3));bpx=np.array([p.min(0),p.max(0)]);device=data(t,devlab);visible=[];counts=collections.Counter();roles=collections.Counter()
 for py in np.linspace(bpx[0,1]+.5,bpx[1,1]-.5,9):
  for px in np.linspace(bpx[0,0]+.5,bpx[1,0]-.5,9):
   if not 0<=px<640 or not 0<=py<360:continue
   d=F+RR*(px*2/640-1)*tanH+U*(1-py*2/360)*tanV;d/=np.linalg.norm(d);v=hit(eye,d,device);b=hit(eye,d,dat)
   if not v or (b and v[1]>=b[1]-1e-5):continue
   role=v[0];prev=b[0]if b else'none';roles[role]+=1;counts[prev]+=1;visible.append([float(px),float(py),prev,role,int(prop[int(py),int(px)])])
 screen=sum(n for k,n in roles.items()if 'Inactive touch screen' in k);oldBread=sum(w[-1]>=0 for w in visible);other=sum(n for k,n in counts.items()if k!=own and not k.endswith('glazing:vision-glass'))
 res.append({'pos':pos.tolist(),'support9':True,'conflicts':0,'eligible':True,'projectedBoundsPx':bpx.tolist(),'visibleSamples':len(visible),'screenSamples':screen,'previousOwners':dict(counts),'visibleDeviceRoles':dict(roles),'oldBreadOverlapSamples':oldBread,'otherNativeOwnerSamples':other,'witnesses':visible})
eligible=[q for q in res if q.get('eligible')and q['screenSamples']>=3 and q['otherNativeOwnerSamples']==0 and q['oldBreadOverlapSamples']==0]
best=max(eligible,key=lambda q:(q['screenSamples'],-sum(v for k,v in q['previousOwners'].items()if k!=own),q['visibleSamples']))if eligible else None
result={'terminal':'SOURCE_ONLY_QT300_PLACEMENT_ALTERNATIVE_SCREEN_NOT_NATIVE_ADMISSION','candidates':res,'selected':best,'screenEvidenceOnly':True,'sameHostSupportSource':True,'noNativeMutation':True,'actualBlender':False,'actualRender':False,'operationAndFitAdmission':False}
(D/'location-screen.json').write_text(json.dumps(result,indent=2)+'\n');print([(q['pos'][0],q.get('screenSamples'),q.get('visibleSamples'),q.get('previousOwners'))for q in res]);print('selected',None if best is None else best['pos'])
