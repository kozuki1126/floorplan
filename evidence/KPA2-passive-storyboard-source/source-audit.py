"""Pure projection/AABB source audit for 3 suggested static views; no render."""
import sys,json,pathlib,hashlib,numpy as np,importlib.util
from verify import read,walk,scene_roots,tris,matrix
S,G,RAW,E_PATH,O=map(pathlib.Path,sys.argv[1:]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert H(S)=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc'and H(G)=='2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1'and H(RAW)=='289606bb20c70222c0e6f9483f55e2410cb81e82c2301d217f0b5feb8dfe3805'and H(E_PATH)=='d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c'
j,b=read(G);front=[];count=0
for i,n,m,pa in walk(j,scene_roots(j)):
 if 'mesh'not in n or 'facadeRole'not in n.get('extras',{}):continue
 t,_,_=tris(j,b,[i],m@np.linalg.inv(matrix(n)));v=t.reshape(-1,3);v=v[v[:,2]>=5.73]
 if len(v):front.extend(v.tolist());count+=1
pts=np.array(front)[:,[0,2,1]]+np.array([4.5,5.75,0]);assert count>10
sp=importlib.util.spec_from_file_location('kpapath',E_PATH);kp=importlib.util.module_from_spec(sp);sp.loader.exec_module(kp);a=kp.camera(5.4)
frames=[{'name':'storefront-balanced','positionPlanM':[4.5,20.5,1.62],'targetPlanM':[4.5,11.5,1.45],'lensMm':26,'scope':'no physical site/ground source presently'}, {'name':'existing-fixed-interior-control','positionPlanM':list(a['planXYZm']),'targetPlanM':list(a['planTargetXYZm']),'lensMm':26,'scope':'reuse current KPA2 passive t5.4 only if exact actual camera/light/renderer passes'}, {'name':'service-portal-and-pickup-context','positionPlanM':[5.0,7.0,1.62],'targetPlanM':[4.5,3.25,1.25],'lensMm':26,'scope':'new synthetic static customer-side look, no kitchen crossing or use claim'}]
Htan=36/2/26;Vtan=36*9/16/2/26
def projection(c,points):
 p=np.array(c['positionPlanM']);f=np.array(c['targetPlanM'])-p;f/=np.linalg.norm(f);r=np.cross(f,np.array([0,0,1.]));r/=np.linalg.norm(r);u=np.cross(r,f);v=points-p;dep=v@f;assert min(dep)>0;ndc=np.c_[(v@r)/(dep*Htan),(v@u)/(dep*Vtan)];return float((1-abs(ndc)).min()/2)
frames[0]['actualRawFacadeProjectionMinMarginFraction']=projection(frames[0],pts);assert frames[0]['actualRawFacadeProjectionMinMarginFraction']>=.05
portal=np.array([[x,3.25,z]for x in [2.935,6.065]for z in [0,2.065]]);frames[2]['registeredPortalProjectionMinMarginFraction']=projection(frames[2],portal);assert frames[2]['registeredPortalProjectionMinMarginFraction']>=.05
raw=json.load(open(RAW));assert len(raw['rows'])==40
for c in frames:
 p=np.array(c['positionPlanM']);near=[]
 for f in raw['rows']:
  lo,hi=np.array(f['rawWorldBboxMeters'])[:,[0,2,1]]+np.array([4.5,5.75,0]);dist=float(np.linalg.norm(np.maximum(np.maximum(lo-p,0),p-hi)));near.append((dist,f['fixtureId']))
 c['sourceFixtureAabbMinM'],c['closestSourceFixtureId']=min(near);assert c['sourceFixtureAabbMinM']>=.23
r={'terminal':'KPA2_PASSIVE_STORYBOARD_SOURCE_PROJECTION_ONLY','sourceProjectSHA':H(S),'sourcePassiveGLBSHA':H(G),'frontActualRawRoleMeshCount':count,'frontActualRawPlanBBoxM':[pts.min(0).tolist(),pts.max(0).tolist()],'shots':frames,'resolution':[960,540],'samples':24,'seed':17,'denoise':False,'sourceLightingReference':'same exact current passive KPA2 baseline 3 exterior analytic +9×18W illustrative, no material/geometry changes. Root actual t5.4 ongoing; separate one-stop36W candidate not automatically carried.','scope':'source-only new three fixed framing choices; actual full mesh BVH and per-view source visibility before render; no real site/optics/operation, no full video or source mutation','staticRejectedView':'Earlier service view y6.5 clipped registered portal floor corners; revised source-only camera y7.0 target FL1.25 gives more than5% framing margin. No actual gate changed.'};O.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(json.dumps(r,ensure_ascii=False))
