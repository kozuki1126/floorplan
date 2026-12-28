#!/usr/bin/env python3
"""Independent fixed pre-B mask RGB grain/edge audit. No new material physical claim."""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image
HIST='4ac2198d6b58848759b3903294292f655db1af6bf1ed3c1ceebe3bee628949f8'
SHA=lambda b:hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(str(m))
def pixels(p,sha):
 b=p.read_bytes();need(SHA(b)==sha,'immutable original image hash '+str(p))
 with Image.open(p)as im:need(im.mode=='RGB'and im.size==(640,640),'RGB8 profile');return np.asarray(im).astype(np.int16)
def lum(a):return a@np.array([.2126,.7152,.0722])
def at(a,points):
 xy=np.asarray(points,int);return a[xy[:,1],xy[:,0]]
def main():
 p=argparse.ArgumentParser();p.add_argument('--out',required=True,type=Path);p.add_argument('--historical',required=True,type=Path);a=p.parse_args()
 R=json.loads((a.out/'receipt.json').read_bytes());M=(a.out/'frozen-mask.json').read_bytes();mask=json.loads(M)
 r={'terminal':'HOLD','scope':'local procedural pine material contrast only, source estimates, no physical or whole appearance certification','qualityAdmission':False,'views':{}}
 try:
  need(R['terminal']=='WOODRACK_GRAIN_SOURCE_STUDIO_CAPTURED_PIXEL_AUDIT_PENDING'and R['sourceGeometryRollbackExact']and len(R['candidateMaterialProof'])==2,'actual capture and geometry rollback')
  need(SHA(M)==R['frozenMaskSHA256']and mask['schema']=='woodrack-grain-source-mask-v1'and mask['sourceGLBSha256']==R['source']['glbSha256'],'pre-B immutable source mask')
  hb=(a.historical/'receipt.json').read_bytes();need(SHA(hb)==HIST,'historical studio receipt');H=json.loads(hb)
  frames={z['id']:z for z in R['frames']};need(len(frames)==6,'exact six arms');allPass=True
  for view,V in mask['views'].items():
   ims={k:pixels(a.out/frames[k+'-'+view]['filename'],frames[k+'-'+view]['sha256'])for k in ['A0','B','A1']}
   A,B,C=[ims[k]for k in ['A0','B','A1']]
   old=next(z for z in H['frames']if z['id']==view);history=pixels(a.historical/old['filename'],old['sha256'])
   delta=lum(B)-lum(A);LA=lum(A);LB=lum(B)
   rr={'rollbackChangedPixels':int(np.count_nonzero((A!=C).any(2))),'historicalA0ChangedPixels':int(np.count_nonzero((A!=history).any(2))),'skyChangedPixels':int(np.count_nonzero((A[:60]!=B[:60]).any(2))),'groups':{},'nonTargetPrimaryDiagnostics':{}}
   need(V['skyRows']==[0,60],'frozen sky control')
   rr['strictControlPass']=rr['rollbackChangedPixels']==rr['historicalA0ChangedPixels']==rr['skyChangedPixels']==0;allPass&=rr['strictControlPass']
   for kind,G in V['groups'].items():
    ds=[];means=[];N=0;changed=0
    for face,pts in G['faces'].items():
     vals=at(delta,pts);med=float(np.median(vals));means.append(med);ds.extend(vals-med);N+=len(vals);changed+=int(np.count_nonzero(at((A!=B).any(2),pts)))
    def energy(rows):
     return float(np.sqrt(np.mean([(at(delta,[x,y])[0]-at(delta,[x,y])[1])**2/(mm*mm)for x,y,mm in rows])))
    al=energy(G['alongPairs']);cr=energy(G['crossPairs']);ratio=cr/max(al,1e-12)
    def edge(im):return float(np.median([abs(at(im,[x,y])[0]-at(im,[x,y])[1])for x,y in G['silhouettePairs']]))
    ea=edge(LA);eb=edge(LB);rms=float(np.sqrt(np.mean(np.square(ds))));med=float(np.median(means))
    result={'corePixels':N,'changedCoreFraction':changed/N,'faceCount':len(means),'medianFaceShiftDN':med,'maxAbsFaceShiftDN':max(map(abs,means)),'centeredDeltaRmsDN':rms,'alongPairCount':len(G['alongPairs']),'crossPairCount':len(G['crossPairs']),'alongGradientRmsDNperMm':al,'crossGradientRmsDNperMm':cr,'crossToAlong':ratio,'edgePairs':len(G['silhouettePairs']),'A0SilhouetteMedianDN':ea,'BSilhouetteMedianDN':eb}
    result['pass']=N>=100 and changed/N>=.30 and .8<=rms<=15 and abs(med)<=5 and max(map(abs,means))<=8 and len(G['alongPairs'])>=20 and len(G['crossPairs'])>=20 and ratio>=1.15 and ea>=8 and eb>=.8*ea
    rr['groups'][kind]=result;allPass&=result['pass']
   # Non-target source material stays byte unchanged; indirect light transport
   # may legitimately alter its beauty pixels. Record, never use as material proof.
   for k,pts in V['nonTargetPrimary'].items():
    if pts:rr['nonTargetPrimaryDiagnostics'][k]={'pixels':len(pts),'changed':int(np.count_nonzero(at((A!=B).any(2),pts))),'medianAbsLumDelta':float(np.median(abs(at(delta,pts))))}
   r['views'][view]=rr
  if allPass:r['terminal']='WOODRACK_LOCAL_GRAIN_EDGE_ROLLBACK_PASS_VISUAL_REVIEW_PENDING'
 except Exception as e:r['error']=repr(e)
 print(json.dumps(r,indent=2));return 0 if r['terminal']!='HOLD'else 2
if __name__=='__main__':raise SystemExit(main())
