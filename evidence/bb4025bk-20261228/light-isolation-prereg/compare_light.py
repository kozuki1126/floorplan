"""Independent fixed above area-light-only comparison; old A0 preserved.
python compare_light.py HISTORIC_ABOVE_ABSDIR B_OUTPUT_DIR A1_OUTPUT_DIR
expects above.png/json, B.png/json, A1.png/json respectively.
No rerender or code changing here.
"""
import pathlib,sys,json,hashlib,struct,math
from PIL import Image
import numpy as np
a,b,c=map(pathlib.Path,sys.argv[1:]);p0=a/'above.png';pB=b/'B.png';p1=c/'A1.png'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(p0)=='9e0b6a57316cc60b5f875ff7a4d4b9a1b04b28c3c5e53899d87182d9e24f85a4'
expectedGLB='99382f68c9e5296be0cbc3b1640111c010b43cae3698ed47795461ff10c487f2';expectedRaw='980846554a606fe41ca624b7cb96485f8d17257ddbe44bf45c2d77a0d2fe3b6c'
rows=[]
for p in [p0,pB,p1]:
 r=json.loads(p.with_suffix('.json').read_text());assert r['sourceGLBSHA256']==expectedGLB and r['sourceRawReceiptSHA256']==expectedRaw and r['imageSHA256']==sha(p)
 assert r['view']=='above' and r['camera']==[.47,-.62,.60] and r['target']==[0,0,.0175] and r['orthoScale']==.56 and r['resolution']==[640,640] and r['samples']==64 and r['seed']==25035
 if p==pB:assert r['terminal']=='BB4025BK_AREA_LIGHT_FACTOR_0125_VISUAL_REVIEW_REQUIRED' and r['areaRigFactor']==.125 and r['areaRigWatts']==[15,7.5,8.75] and r['worldStrength']==.25
 else:assert r['terminal']=='BB4025BK_FIXED_NOMINAL_STUDIO_VISUAL_REVIEW_REQUIRED'
 rows.append(r)
def png_chunks(p):
 d=p.read_bytes();assert d[:8]==b'\x89PNG\r\n\x1a\n';i=8;out=[];provenance={}
 allowed={b'Date',b'RenderTime',b'cycles.ViewLayer.total_time',b'cycles.ViewLayer.render_time',b'cycles.ViewLayer.synchronization_time'}
 while i<len(d):
  n,k=struct.unpack_from('>I4s',d,i);v=d[i+8:i+8+n];whole=d[i:i+12+n];i+=12+n
  if k==b'tEXt' and v.split(b'\0',1)[0] in allowed:
   key,value=v.split(b'\0',1);assert key not in provenance;provenance[key]=value
  else:out.append(whole)
 assert set(provenance)==allowed and i==len(d)
 return out,{k.decode():v.decode() for k,v in provenance.items()}
C0,V0=png_chunks(p0);C1,V1=png_chunks(p1)
x0,xB,x1=[np.asarray(Image.open(p).convert('RGBA')) for p in [p0,pB,p1]]
repeat=bool(np.array_equal(x0,x1) and C0==C1);alpha=bool(np.array_equal(x0[:,:,3],xB[:,:,3]))
if not repeat or not alpha:
 print(json.dumps(dict(terminal='HOLD_CONTROL_REPEAT_OR_ALPHA',repeat=repeat,alphaExact=alpha,historicProvenance=V0,freshProvenance=V1),indent=2));sys.exit(1)
# Numerical camera projection into original plane floor, z=8mm modeled only. Pair positions independent of B.
eye=np.array([.47,-.62,.6]);target=np.array([0,0,.0175]);f=(target-eye)/np.linalg.norm(target-eye);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
def project(x,y):
 q=np.array([x/1000,y/1000,.008])-target
 return (round((right@q/.56+.5)*640-.5),round((.5-up@q/.56)*640-.5))
def luma(x):
 return np.sum(x[:,:,:3].astype(float)*np.array([.2126,.7152,.0722]),axis=2)
def metrics(x):
 Y=luma(x);vals=[];pairs=[]
 def sample(x,y):
  xx,yy=project(x,y);return float(np.median(Y[yy-1:yy+2,xx-1:xx+2]))
 for xx in (-120,-80,-40,0,40,80,120):
  for yy in range(-65,66,10):
   v0,v1=sample(xx,yy),sample(xx,yy+5);pairs.append(v1-v0);vals.extend((v0,v1))
 box=(250,260,390,365)
 bg={'UL':(5,5,55,55),'UR':(585,5,635,55),'LL':(5,585,55,635),'LR':(585,585,635,635)}
 def region(b):
  x,y,X,Yy=b;v=Y[y:Yy,x:X];return dict(p05=float(np.percentile(v,5)),median=float(np.median(v)),p95=float(np.percentile(v,95)),whiteClipFraction=float(np.mean(v>=254.999)))
 return dict(floor=region(box),bg={k:region(v) for k,v in bg.items()},pairN=len(pairs),pairMedianGain=float(np.median(pairs)),pairPositive=sum(v>0 for v in pairs),pairSamplesMedian=float(np.median(vals)))
M0,MB=metrics(x0),metrics(xB);m=MB['floor']['median'];m0=M0['floor']['median']
assert M0['pairN']==98 and M0['pairPositive']==98 and 7.9<=M0['pairMedianGain']<=8.1
checks=dict(floorDarkened=m0-m>=30,notCrushed=MB['floor']['p05']>=25,floorNotPale=m<=140,strandGainPreserved=MB['pairMedianGain']>=max(4,M0['pairMedianGain']*.5),strandPolarityPreserved=MB['pairPositive']>=80,backgroundMidBright=all(140<=v['median']<=245 for v in MB['bg'].values()),backgroundNotCrushed=all(v['p05']>=110 for v in MB['bg'].values()),backgroundClippingLimited=all(v['whiteClipFraction']<=.02 for v in MB['bg'].values()),objectContrast=min(v['median'] for v in MB['bg'].values())-m>=40)
terminal='PASS_LOCAL_AREA_LIGHT_ENERGY_DIAGNOSTIC_ONLY_NOT_VISUAL_OR_ADOPTED' if all(checks.values()) else 'HOLD_LOCAL_AREA_LIGHT_ENERGY_DIAGNOSTIC'
print(json.dumps(dict(terminal=terminal,checks=checks,oldA0ExactImageContent=repeat,alphaExact=alpha,historicProvenance=V0,freshProvenance=V1,sha256=[sha(p) for p in [p0,pB,p1]],metricsA0=M0,metricsB=MB,sourceGLBSHA=expectedGLB,scope='fixed above camera, area energies only scaled1/8; source black qualitative only, no calibrated color, no full weave/appearance/scene/placement acceptance'),indent=2))
sys.exit(0 if all(checks.values()) else 1)
