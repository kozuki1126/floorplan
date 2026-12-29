import pathlib,json,hashlib,base64,io,math,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
p=P('/tmp/atelier-right2-successor-v1');raw=(p/'b2-browse-static-actual.log').read_bytes();marker='B2_BROWSE_STATIC_JSON:';hits=[x.split(marker,1)[1]for x in raw.decode().splitlines()if marker in x];assert len(hits)==1
r,i=json.JSONDecoder().raw_decode(hits[0]);assert hits[0][i:].strip()in ('','Blender 4.3.2'),repr(hits[0][i:])
out=dict(terminal='INDEPENDENT_B2_ACTUAL_STATIC_AUDIT',rawLogSHA=H(raw),exactMarkerSHA=H(hits[0][:i].encode()),actualTerminal=r['terminal'])
if 'failure'in r:
 out.update(terminal='INDEPENDENT_B2_ACTUAL_STATIC_EXECUTION_HOLD',failure=r['failure'],traceback=r['traceback']);print(json.dumps(out,indent=2));raise SystemExit(0)
plan=(p/'b2-browse-plan.json').read_bytes();assert G(plan)=='ba97d8edd517cb147535992e295b6f4aa517e883';s=json.loads(plan)
old=(p/'b1-browse-static-actual.log').read_bytes();assert H(old)=='7ece3a03d702d2218b5cabfb1fa30a8b0d86a9329b75938f5378d226c629ffe9';o=json.loads(old[4190:4190+608806]);assert o['terminal']=='HOLD_B1_ORIGINAL_RIGHT2_ACTUAL_STATIC'and o['diagnostic'][3]['gridCounts']['left1Rack']==0 and o['diagnostic'][3]['denseCounts']['left1Rack']==293 and r['priorB1HOLD']=='6f3f9f4dfe683244ea6360b2588dcc889ef0d9ae'
assert r['sourcePlan']==G(plan) and r['triangles']==71516 and r['priorQ0Q1HoldsPreserved'] and r['actualStatic'] and not r['actualRender']and not r['actualVideo']and not r['productionRender']and not r['qualityAdmission']and not r['nativeMutation']and not r['physicalSupportAdmission']and not r['exteriorAdmission']
assert len(r['continuous'])==271 and len(r['productionProjection'])==60 and len(r['diagnostic'])==10
def pose(t):
 u=min(1,max(0,t/2.25));q=u*u*(3-2*u);return [a+(b-a)*q for a,b in zip(s['start'],s['end'])]
bo=[]
for i,x in enumerate(r['continuous']):
 assert x['timeSeconds']==i/120 and math.dist(x['point'],pose(i/120))<=3e-6
 ok=bool(x['floor']and x['head']and x['floor']['owner']=='Shell_Floor' and abs(x['floor']['distanceM']-1.62)<=2e-5 and x['head']['owner']=='ceiling-atelier-facility-fitout-reference' and abs(x['head']['distanceM']-1.12)<=2e-5 and x['bodyMinM']>=.34998 and x['nearFrustumClear']==5)
 assert ok==x['passed'];bo.append(ok)
assert all(bo)==r['bodyPass']
def projection(e):
 assert len(e)==10
 vals=[]
 for k,x in e.items():
  b=x['bboxPx'];m=min(b[0],b[1],640-b[2],360-b[3]);assert m==x['minEdgeMarginPx'];vals.append(m)
 return min(vals),all(x>=12 for x in vals)
pp=[]
for i,x in enumerate(r['productionProjection']):
 assert x['frame']==i and x['pose']==s['productionFrames'][i]
 m,ok=projection(x['projection']);assert ok==x['passed'];pp.append((m,ok))
assert all(x[1]for x in pp)==r['productionProjectionPass']
mask=base64.b64decode(r['maskBase64'],validate=True);assert H(mask)==r['maskSHA256']
with np.load(io.BytesIO(mask),allow_pickle=False)as z: assert set(z.files)=={'owner','roles'};ms=z['owner'];roles=list(z['roles'])
assert ms.shape==(10,180,320) and ms.dtype==np.uint16
idx={str(k):i+1 for i,k in enumerate(roles)};assert len(idx)==len(roles) and int(ms.max())<=len(roles)
names1=['CG_ONLY_ATELIER_LEFT1_GARMENT_'+str(i)+'_cloth'for i in range(1,5)];names2=['CG_ONLY_ATELIER_GARMENT_'+str(i)+'_cloth'for i in range(1,5)]
def group(c):
 return dict(left1Rack=c.get('fx-atelier-left1',0),left2Rack=c.get('fx-atelier-left2',0),left1Cloth=sum(c.get(k,0)for k in names1),left2Cloth=sum(c.get(k,0)for k in names2),perGarment={k:c.get(k,0)for k in names1+names2},floor=c.get('Shell_Floor',0),wall=sum(v for k,v in c.items()if k.startswith('wall-atelier-')),unknown=c.get('__UNKNOWN__',0),outerGlass=sum(c.get(k,0)for k in ('opening-atelier-left-glass','opening-atelier-right-glass')))
rows=[]
for i,x in enumerate(r['diagnostic']):
 assert x['frame']==i and x['pose']==s['diagnosticFrames'][i]['pose'] and H(ms[i].tobytes())==x['ownerDigest']
 dc={k:int(np.sum(ms[i]==j))for k,j in idx.items()};dc['__UNKNOWN__']=int(np.sum(ms[i]==0));assert dc==x['denseRoleCounts']
 gc=dict(collections.Counter(y[0]for y in x['gridHits']));assert len(x['gridHits'])==531 and gc==x['gridRoleCounts']
 assert all((z[1]is None and z[0]=='__UNKNOWN__')or (isinstance(z[1],(float,int))and z[1]>0 and math.isfinite(z[1]))for z in x['gridHits'])
 g,d=group(gc),group(dc);assert g==x['gridCounts']and d==x['denseCounts']
 gp=(g['left1Cloth']>=4 and g['left2Cloth']>=6 and g['left1Rack']>=1 and g['left2Rack']>=1 and g['floor']>=30 and g['wall']>=30 and g['unknown']==g['outerGlass']==0)
 dp=(d['left1Cloth']>=700 and d['left2Cloth']>=1200 and d['left1Rack']>=60 and d['left2Rack']>=60 and d['floor']>=1000 and d['wall']>=1000 and d['unknown']==d['outerGlass']==0 and all(v>=60 for v in d['perGarment'].values()) and min(d['left1Cloth'],d['left2Cloth'])/max(1,d['left1Cloth'],d['left2Cloth'])>=.65)
 m,pj=projection(x['projection']);ratio=min(d['left1Cloth'],d['left2Cloth'])/max(1,d['left1Cloth'],d['left2Cloth']);assert ratio==x['denseBalanceRatio'] and gp==x['gridPass'] and dp==x['densePass'] and pj==x['projectionPass']
 rows.append(dict(frame=i,grid=g,dense=d,minimumProjectionMarginPx=m,denseBalanceRatio=ratio,gridPass=gp,densePass=dp,projectionPass=pj,ownerDigest=x['ownerDigest']))
allpass=all(bo)and all(x[1]for x in pp)and all(x['gridPass']and x['densePass']and x['projectionPass']for x in rows)
assert r['diagnosticPass']==all(x['gridPass']and x['densePass']and x['projectionPass']for x in rows)
assert (r['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY')==allpass
iv=r['sourceInvariant'];assert iv['sourceImagesExact']and len(iv['allImageRows']['rows'])==39 and len(iv['allImageRows']['materialImageLinks'])==55
out.update(terminal='INDEPENDENT_B2_ACTUAL_STATIC_PASS_ONLY'if allpass else 'INDEPENDENT_B2_ACTUAL_STATIC_SCOPED_HOLD',sourcePlanGit=G(plan),triangles=71516,bodySamples=271,bodyPass=r['bodyPass'],minimumBodyM=min(x['bodyMinM']for x in r['continuous']),near5PassCount=sum(x['nearFrustumClear']==5 for x in r['continuous']),productionProjectionPoseCount=60,productionProjectionPass=r['productionProjectionPass'],minProductionProjectionMarginPx=min(x[0]for x in pp),diagnosticRows=rows,minimumDenseBalanceRatio=min(x['denseBalanceRatio']for x in rows),diagnosticPass=r['diagnosticPass'],ownerNPZSHA=H(mask),ownerNPZBytes=len(mask),roleCount=len(roles),sourceImageRows=39,materialLinks=55,priorQ0Q1HoldsPreserved=True,actualRender=False,actualVideo=False,productionRender=False,wholeVisualAdmission=False,nativeMutation=False,exteriorAdmission=False)
print(json.dumps(out,indent=2))

