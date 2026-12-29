import pathlib,json,hashlib,base64,io,math,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
p=P('/tmp/atelier-right2-successor-v1');raw=(p/'q2-static-actual.log').read_bytes();lines=raw.decode().splitlines();marker='Q2_CHECKOUT_STATIC_JSON:';hits=[x.split(marker,1)[1]for x in lines if marker in x];assert len(hits)==1
r,i=json.JSONDecoder().raw_decode(hits[0]);suffix=hits[0][i:].strip();assert suffix in ('','Blender 4.3.2'),repr(suffix)
if r.get('terminal')!='PASS_Q2_CHECKOUT_ACTUAL_STATIC_ONLY':
 print(json.dumps(dict(terminal='INDEPENDENT_Q2_ACTUAL_HOLD',priorHoldsPreserved=True,rawLogSHA=H(raw),failure=r.get('failure'),actual=r),indent=2));raise SystemExit(0)
static=(p/'static-actual.json').read_bytes();assert H(static)=='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1';s=json.loads(static);assert s['widePass']and s['selectedCheckout']is None and all(not x['passed']for x in s['checkoutCandidates'])
qp=(p/'q2-plan.json').read_bytes();assert G(qp)=='0af1417b5c76257a4cf5093359fcb395d5013a8c' and r['pose']==json.loads(qp)['pose']
assert r['triangles']==71516 and r['actualStatic']and not r['actualRender']and not r['videoAdmission']and not r['qualityAdmission']and not r['nativeMutation']and not r['physicalSupportAdmission']
assert all(r[x]for x in ('gridPass','densePass','projectionPass','physicalPass'))
mask=base64.b64decode(r['maskBase64'],validate=True);assert H(mask)==r['maskSHA256']
with np.load(io.BytesIO(mask),allow_pickle=False)as z:
 assert set(z.files)=={'owner','roles'};m=z['owner'];roles=list(z['roles'])
assert m.shape==(360,640) and m.dtype==np.uint16 and H(m.tobytes())==r['ownerDigest']
assert len(set(roles))==len(roles)
# Lookup numeric indices inferred independently from the ordered roles and explicit prior builder convention 1-based.
idx={str(k):i+1 for i,k in enumerate(roles)};assert np.max(m)<=len(roles)
dc={k:int(np.sum(m==i))for k,i in idx.items()};dc['__UNKNOWN__']=int(np.sum(m==0))
assert dc==r['denseRoleCounts'],[(k,dc.get(k),r['denseRoleCounts'].get(k))for k in set(dc)|set(r['denseRoleCounts'])if dc.get(k)!=r['denseRoleCounts'].get(k)][:20]
gc=dict(collections.Counter(x[0]for x in r['gridHits']));assert len(r['gridHits'])==531 and gc==r['gridRoleCounts'] and all(isinstance(x[1],(float,int))and x[1]>0 and math.isfinite(x[1])for x in r['gridHits'])
def group(c):
 lr={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3'};rr={'fx-atelier-right1','fx-atelier-right2'};fit={'fx-atelier-fitting1','fx-atelier-fitting2'};glass={'opening-atelier-left-glass','opening-atelier-right-glass'}
 return dict(left=sum(c.get(k,0)for k in lr),right=sum(c.get(k,0)for k in rr),oldCloth=sum(v for k,v in c.items()if 'GARMENT_'in k and k.endswith('_cloth')),jacket=c.get('CG_ONLY_ATELIER_RIGHT2_JACKET_cloth',0),coat=c.get('CG_ONLY_ATELIER_RIGHT2_COAT_cloth',0),fitting=sum(c.get(k,0)for k in fit),floor=c.get('Shell_Floor',0),wall=sum(v for k,v in c.items()if k.startswith('wall-atelier-')),outerGlass=sum(c.get(k,0)for k in glass),unknown=c.get('__UNKNOWN__',0),counter=c.get('fx-atelier-checkout',0),device=sum(v for k,v in c.items()if k.startswith('CG_ONLY_QT300::')),screen=c.get('CG_ONLY_QT300::Inactive touch screen surface',0))
g=group(gc);d=group(dc);assert g==r['gridGroups'] and d==r['denseGroups'] and g['counter']>=60 and g['device']>=6 and g['screen']>=3 and d['counter']>=16000 and d['device']>=2400 and d['screen']>=800 and sum(g[k]+d[k]for k in ('outerGlass','unknown'))==0
for k,x in r['projection'].items():
 b=x['bboxPx'];margin=min(b[0],b[1],640-b[2],360-b[3]);assert margin==x['minEdgeMarginPx'] and margin>=12
ph=r['physical'];assert ph['bodyMinM']>=.34998 and ph['nearFrustumClear']==5 and ph['floor']['owner']=='Shell_Floor' and abs(ph['floor']['distanceM']-1.62)<=2e-5 and ph['head']['owner']=='ceiling-atelier-facility-fitout-reference' and abs(ph['head']['distanceM']-1.12)<=2e-5
print(json.dumps(dict(terminal='INDEPENDENT_Q2_ACTUAL_STATIC_PASS_ONLY',rawLogSHA=H(raw),exactJSONFromMarkerSHA=H(hits[0][:i].encode()),sourceStaticSHA=H(static),sourcePlanGit=G(qp),triangles=r['triangles'],grid=g,dense=d,projection=r['projection'],physical=ph,ownerDigest=r['ownerDigest'],maskSHA=r['maskSHA256'],maskBytes=len(mask),roleCount=len(roles),priorQ0Q1HoldsPreserved=True,render=False,videoAdmission=False,wholeVisualAdmission=False,exteriorAdmission=False),indent=2))

