#!/usr/bin/env python3
"""Independent SHIORI CG-only stock actual receipt + raw geometry + image verification; no aesthetic auto-PASS."""
import argparse,hashlib,ast,json,struct,collections
from pathlib import Path
import numpy as np
from PIL import Image
P=Path; H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x: raise ValueError(m)
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\x00'+b).hexdigest()
ap=argparse.ArgumentParser();ap.add_argument('--stock-manifest',type=P,required=True);ap.add_argument('--actual',type=P,required=True);ap.add_argument('--out',type=P,required=True);a=ap.parse_args()
need(not a.out.exists(),'fresh independent verifier output')
r={'terminal':'HOLD_SHIORI_CG_STOCK','qualityAdmission':False,'nativeAdmission':False,'sourceStockCountChanged':False,'sourcePriceChanged':False}
try:
 mb=a.stock_manifest.read_bytes();need(git(mb)=='6599cff1f33ec27b4a561b5efd448f7d3bec4c1f','exact stock plan');spec=json.loads(mb);rows=spec['props']
 raw=P('/tmp/shiori-1255-A-raw/offline-diagnostic.glb').read_bytes();native=P('/tmp/shiori-margin.project.json').read_bytes();need(H(raw)==spec['sourceRawSha'] and H(native)==spec['sourceNativeSha'],'native/raw bytes exact')
 src=P('/tmp/render_industry_source_stills_hibiki.py').read_bytes();need(H(src)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8','raw parser exact')
 ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5)
 exec(compile(ast.Module(body=[x for x in ast.parse(src.decode()).body if isinstance(x,ast.FunctionDef) and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'raw-only','exec'),ctx)
 j,n,tris,labels,pts=ctx['glb_raw'](raw);need(len(tris)==102384,'actual raw tri count')
 q=json.loads((a.actual/'receipt.json').read_bytes());old=json.load(open('/tmp/shiori-1255-source-stills-v2/receipt.json'))
 need(q['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING' and q['planSHA']=='4f1612d41b343eef6c70e63c4437be969634798dafe4eafd7074c802cb1ea28c','actual terminal / fixed plan')
 need(q['import']==old['import'],'actual original import all nodes/bounds/owners/sourceFingerprint exact prior')
 need(q['sourceGeometryUnchanged'] and q['lighting']==old['lighting'] and q['profile']==old['profile'],'unchanged source light/profile')
 need(q['cameraProof'][0]==old['cameraProof'][0],'wide camera exact prior')
 need(all(not q[k] for k in ['nativeAdmission','rendererAdmission','videoAdmission','qualityAdmission']),'no inflated admission')
 sc=q['stockScope'];need(sc['sourceManifestSHA256']==H(mb) and sc['sourceManifestGit']==git(mb) and sc['sourceGeometryUnchanged'] and sc['physicalLoadAnchorNotAssessed'] and not sc['nativeStockCountChanged'],'CG-only actual scope')
 rr={x['id']:x for x in sc['actualRows']};need(len(rr)==len(rows)==401 and len(sc['actualRows'])==401,'actual exact prop roster')
 need(sc['actualTriangles']==sum(12+(16 if p['band'] else 0) for p in rows),'actual triangle budget')
 g=set();mn=tris.min(axis=1);mx=tris.max(axis=1);boxes=[]
 for p in rows:
  a0=rr[p['id']];need([a0[k]for k in ('ownerFixtureId','tier','band','coverSRGB')]==[p[k]for k in ('ownerFixtureId','tier','band','coverSRGB')],'owner/role identity')
  need(a0['actualVertexCount']==(16 if p['band'] else 8),'closed vertex-ring structure')
  lo,hi=map(np.array,a0['actualBoundsM']);need(np.max(np.abs(np.r_[lo,hi]-np.array(p['minM']+p['maxM'])))<2e-6,'actual box exact')
  need(not np.any(np.all(mx>lo+.0002,axis=1)&np.all(mn<hi-.0002,axis=1)),'all raw triangle AABB collision')
  for a1,b1 in boxes:need(not np.all(np.minimum(hi,b1)-np.maximum(lo,a1)>0),'no stock overlap')
  boxes.append((lo,hi));g.add((p['ownerFixtureId'],p['tier']))
  for x,y,z in p['supportWitnessM']:
   # independent source triangles in XY ray path only (strict conservative prefilter)
   ok=(mn[:,0]<=x+1e-8)&(mx[:,0]>=x-1e-8)&(mn[:,1]<=y+1e-8)&(mx[:,1]>=y-1e-8)&(mn[:,2]<=lo[2]+.002)&(mx[:,2]>=lo[2]-.008)
   hit=ctx['raw_ray'](tris[ok],labels[ok],[x,y,lo[2]+.002],[0,0,-1],.01)
   need(hit and hit['uniqueSourceOwner']==p['ownerFixtureId'] and abs(hit['pointM'][2]-z)<2e-6,'independent shelf geometry witness')
 need(len(g)==30 and len({x[0]for x in g})==5,'exact 30 tiers / 5 owners')
 f={(x['phase'],x['id']):x for x in q['frames']};need(len(f)==len(q['frames'])==6,'exact six actual outputs')
 report=[]
 for shot in ['SHIORI-sales-whole','SHIORI-bookstore-context']:
  images={}
  for phase in ['A0','B','A1']:
   e=f[(phase,shot)];p=a.actual/e['file'];data=p.read_bytes();need(H(data)==e['sha256'] and len(data)==e['bytes'],'actual PNG bytes')
   im=Image.open(p);need(im.size==(640,360)and im.mode=='RGB','exact raster profile');images[phase]=np.array(im)
  need(np.array_equal(images['A0'],images['A1']),'A0/A1 decoded exact, no tolerance')
  delta=np.any(images['A0']!=images['B'],axis=2);need(delta.any(),'B rendered actual visual change')
  ys,xs=np.nonzero(delta);row={'id':shot,'A0A1DecodedPixelsExact':True,'changedPixelsObserved':int(delta.sum()),'changedBoundingBoxObserved':[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())],'visualHumanReviewRequired':True}
  if shot=='SHIORI-sales-whole':
   prior=np.array(Image.open('/tmp/shiori-1255-source-stills-v2/SHIORI-sales-whole.png'));row['priorWideDecodedExactObserved']=bool(np.array_equal(prior,images['A0']))
  report.append(row)
 r.update(terminal='SHIORI_CG_STOCK_GEOMETRY_AND_FIXED_STILLS_PASS_VISUAL_REVIEW_REQUIRED',actualReceiptSha=H((a.actual/'receipt.json').read_bytes()),actualProps=401,actualTriangles=sc['actualTriangles'],owners=5,tiers=30,shelfWitnesses=2005,images=report,wholeVisualStatus='HOLD_UNTIL_HUMAN_AND_OTHER_MISSING_CEILING_LIGHTING_ANCHOR_PRODUCT_CONTEXT_GATES')
except Exception as e:r['error']=str(e)
a.out.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('VISUAL_REVIEW_REQUIRED') else 2)
