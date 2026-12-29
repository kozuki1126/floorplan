import json,pathlib,hashlib,numpy as np,itertools,math
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();p=P('/tmp/atelier-right2-successor-v1/static-actual.json');assert H(p.read_bytes())=='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1';d=json.loads(p.read_bytes());assert d['widePass']and d['selectedCheckout']is None
plan=json.load(open('/tmp/atelier-right2-successor-v1/plan.json'));q0=plan['checkout'][0];raw=json.load(open('/tmp/atelier-xfx6-native-1317-v1-b-raw/receipt.json'));co=next(x for x in raw['fixtureRows']if x['id']=='fx-atelier-checkout')['worldAabbM'];lo,hi=co['min'],co['max'];cab=[[lo[0],-hi[2],lo[1]],[hi[0],-lo[2],hi[1]]];qt=json.load(open('/tmp/atelier-checkout-qt300-cg-v1/actual.json'))['projection']['worldBounds']
v=dict(id='Q2',position=[.9,-4.85,5.82],aim=[2.73,-3.55,4.75],lens=24,eyeFLm=1.62,hardCutNotRoute=True)
def proj(v,bounds):
 e=np.array(v['position']);f=np.array(v['aim'])-e;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);a=np.array(list(itertools.product(*zip(*bounds))));dd=a-e;dep=dd@f;assert np.all(dep>0);l=v['lens'];x=(dd@r/dep*l/18+1)*320;y=(1-dd@u/dep*l/10.125)*180;bb=[float(x.min()),float(y.min()),float(x.max()),float(y.max())];return dict(bboxPx=bb,minEdgeMarginPx=min(bb[0],bb[1],640-bb[2],360-bb[3]),areaPx=(bb[2]-bb[0])*(bb[3]-bb[1]))
pr={'counter':proj(v,cab),'QT300':proj(v,qt)};pr0=proj(q0,qt);gain=pr['QT300']['areaPx']/pr0['areaPx']-1
n=json.load(open('/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json'));x,y=v['position'][0]+4.2,5.4-v['position'][1];ds=[]
for w in n['walls']:
 a=np.array([w['start']['x'],w['start']['y']]);b=np.array([w['end']['x'],w['end']['y']]);pt=np.array([x,y]);z=b-a;t=max(0,min(1,float((pt-a)@z/(z@z))));ds.append((w['id'],float(np.linalg.norm(pt-a-t*z))-w['thickness']/2))
for f in n['fixtures']:
 if f.get('placementMode')!='floor':continue
 x0,y0=f['x'],f['y'];x1,y1=x0+f['width'],y0+f['depth'];ds.append((f['id'],math.hypot(max(x0-x,0,x-x1),max(y0-y,0,y-y1))))
nearest,clear=min(ds,key=lambda z:z[1]);g=dict(fullCounter=pr['counter']['minEdgeMarginPx']>=12,fullQT=pr['QT300']['minEdgeMarginPx']>=12,deviceProjectedAreaGain=gain>=.1,nativeClear=clear>=.35)
print(json.dumps(dict(terminal='PASS_Q2_SOURCE_CAMERA_PROJECTION_ONLY'if all(g.values())else 'HOLD_Q2_SOURCE_CAMERA_PROJECTION',prereg='f1347094cb162cd12e4cb33e5020950253a232b0',priorScopedStaticSHA=H(p.read_bytes()),pose=v,projection=pr,priorQ0QTProjection=pr0,projectedQTAreaGain=gain,minNativeClearanceM=clear,nearestNativeId=nearest,gates=g,actualRender=False,videoAdmission=False),indent=2))
