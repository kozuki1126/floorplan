import json,sys,hashlib,numpy as np
from pathlib import Path as P
from PIL import Image
D=P('/tmp/atelier-oak-board-tone-source-v2');O=P('/tmp/atelier-oak-board-tone-actual-v2');H=P('/tmp/atelier-facility-xfx6-cg-actual-v1')
def need(x,msg):
 if not x:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def pin(p,h):
 b=p.read_bytes();need(sha(b)==h,'SHA '+str(p));return b
def img(p):
 with Image.open(p)as x:need(x.mode=='RGB'and x.size==(640,360),'RGB exact dimensions');return np.array(x)
def canonical(a):need(len(a)==18 and len({(x['owner'],x['material'])for x in a})==18,'OFF row count');return sorted(json.dumps(x,sort_keys=True)for x in a)
def cap(k,h,hm):
 d=O/k;r=json.loads((d/'receipt.json').read_bytes());p=r['preflight'];hp=h['preflight'];sig=p['signature'][:];need(sig[6]==96,'fixed 96 spp');sig[6]=32
 need(r['terminal']=='CAPTURED_ATELIER_OAK_BOARD_TONE_PENDING_INDEPENDENT' and sig==hp['signature'] and r['analyticActors']==h['analyticActors'],'exact camera/9 light')
 need(all(p[i]==hp[i]for i in ('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','sourceBarRays','sourceActorRays','camera','rawRolePixels','erodedPixels'))and canonical(p['nativeOFFMaterials'])==canonical(hp['nativeOFFMaterials']),'baseline source exact')
 pin(d/'owner-mask.npz',p['maskSHA']);m=np.load(d/'owner-mask.npz',allow_pickle=False);need(np.array_equal(m['owner'],hm['owner'])and np.array_equal(m['masks'],hm['masks']),'same mask')
 v=r['imageInvariantDiagnostic'];a0=v['before'];a1=v['after'];need(all(a0['checks'].values())and a0['sourceImageRowsExact']and not a0['newImages'],'all original pre-render checks')
 need(a1['otherFieldsAllTrue']and a1['sourceImageRowsExact']and a1['runtimeResultOnly']and not a1['checks']['legacyAllImages']and not a1['missingSourceImages']and not a1['changedSourceImages'],'exact post source/runtime checks')
 before=a0['allImageRows'];after=a1['allImageRows'];brows={i['name']:i for i in before['rows']};arows={i['name']:i for i in after['rows']};need(len(brows)==39 and len(arows)==40 and set(arows)-set(brows)=={'Render Result'}and all(arows[k]==x for k,x in brows.items())and before['materialImageLinks']==after['materialImageLinks'],'independent full source image/pointer/hash/links equality')
 rr=arows['Render Result'];need(rr['type']=='RENDER_RESULT'and rr['source']=='VIEWER'and rr['size']==[0,0]and rr['colorSpace']==''and rr['packedSha256']is None and all(x[2]!='Render Result'for x in after['materialImageLinks']),'independent runtime metadata exact')
 q=r['boardTone'];need(q['applied']==(k=='B')and q['addedNodes']==(23 if k=='B'else 0)and q['addedImages']==0 and q['otherGeometryMaterialExact'] and q['staticReceiptSha256']=='c39899a2adaf73b97c7ec044448e50d4b1ce9e71315c0a7d860117b37c536f20','single albedo source graph')
 f=r['frames'];need(len(f)==1 and f[0]['arm']==k and f[0]['samples']==96,'actual one frame');pin(d/f[0]['file'],f[0]['sha256']);perf=json.loads((O/(k+'-perf.json')).read_bytes());need(perf['returncode']==0 and perf['peakRssKiB']>0 and perf['childWallSeconds']>=f[0]['seconds']>0,'actual cost');return img(d/f[0]['file']),q,perf,f[0]['seconds']
def main():
 h=json.loads(pin(H/'receipt.json','10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'));hm=np.load(H/'owner-mask.npz',allow_pickle=False)
 a,qa,pa,ta=cap('A0',h,hm);need(sha(a.tobytes())=='c88230bcc270399d35c2768867b91eac026f3821452472bfe6f939358c4793ab','prior S 96 decoded exact A0')
 if sys.argv[1:]==['--a0-only']:return {'terminal':'PASS_OAK_A0_EXACT_ONLY','priorSamplingHOLD':True}
 b,qb,pb,tb=cap('B',h,hm);c,qc,pc,tc=cap('A1',h,hm);g={'restorationExact':np.array_equal(a,c),'geometryExact':qa['geometryFingerprint']==qb['geometryFingerprint']==qc['geometryFingerprint'],'nonFloorSourceExact':qa['nonFloorFingerprint']==qb['nonFloorFingerprint']==qc['nonFloorFingerprint']}
 fr=json.loads(pin(D/'board-freeze.json','883001d47ce147a49366cccea1d259c200bd843893b6a054bca1c53364ff8b7f'));pin(D/'board-mask.npz',fr['maskSha256']);m=np.load(D/'board-mask.npz',allow_pickle=False);ya=a.astype(float)@np.array([.2126,.7152,.0722]);yb=b.astype(float)@np.array([.2126,.7152,.0722]);rows=[]
 for row,q in zip(fr['groups'],m['boardMasks']):
  need(int(q.sum())==row['pixels']and hm['masks'][0][q].all(),'frozen board interior');delta=float(np.median(yb[q]-ya[q]));rows.append({**row,'pairedMedianLumaDriftDN':delta})
 vals=np.array([r['pairedMedianLumaDriftDN']for r in rows]);g['visibleBoardVariation']=int(np.sum(abs(vals)>=3))>=6 and float(np.max(vals)-np.min(vals))>=8;g['balancedFloorMedian']=abs(float(np.median(yb[hm['masks'][0]])-np.median(ya[hm['masks'][0]])))<=7
 roi=json.loads(pin(D/'roi-freeze.json','e5c1895b5ee4337a31937f1bd652012547e1fa38558b693c070054781acefd88'));ctrl=[]
 for i in (2,3,4,5):
  rr=roi['roi'][i];x,y,X,Y=rr['boxXYXY'];v=float(np.median(yb[y:Y,x:X])-np.median(ya[y:Y,x:X]));g['control'+str(i+1)]=abs(v)<=5;ctrl.append({'roi':i+1,'driftDN':v})
 g['peakRssCost']=pb['peakRssKiB']/pa['peakRssKiB']<=1.15;g['renderCost']=tb/ta<=1.25
 return {'terminal':'PASS_OAK_LOCAL_BOARD_TONE_ONLY_VISUAL_REVIEW_REQUIRED'if all(g.values())else'HOLD_OAK_BOARD_TONE_STRICT','gates':{k:bool(v)for k,v in g.items()},'boardRows':rows,'controls':ctrl,'renderRatio':tb/ta,'peakRssRatio':pb['peakRssKiB']/pa['peakRssKiB'],'priorSamplingHOLD':True,'historicalParity':False,'wholeVisualAdmission':False,'note':'Board change signal only; human visual review of naturalness, grain/seams and repeated pattern required.'}
if __name__=='__main__':
 try:r=main();print(json.dumps(r,indent=2,allow_nan=False));sys.exit(0 if r['terminal'].startswith('PASS')else 2)
 except Exception as e:print(json.dumps({'terminal':'HOLD_OAK_STRUCTURE','error':str(e)}));sys.exit(2)
