#!/usr/bin/env python3
"""Fixed CG-only unbranded label-band ROI from existing actual PET body masks and raw shape. No Blender/render."""
import hashlib,json,struct,sys,math
from pathlib import Path
import numpy as np
GLB='da3f85fc6e19c6a02cedc9e38991c180349c9e163393d9f7f5f27997d5eda60b';IMPORT='008fb3a5b02dd8f0e10b81170b97981e364265166c07ba86a1db7c67a86c180e';RENDER='5aeb233b9eaf5bb6639f5fbd3ae12695592a3cb4b52cde3845a4973153033cb6';SHA=lambda b:hashlib.sha256(b).hexdigest();LOW=.035;HIGH=.095;MARGIN=.001;PALETTE=['#D29D53','#D29D53','#368E78','#368E78','#4C79B2','#4C79B2']
def need(ok,m):
 if not ok:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(SHA(b)==h,'source pin '+p.name);return b
def linear(v):
 x=v/255;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def main():
 asset,imp,render,out=map(Path,sys.argv[1:]);need(not out.exists(),'fresh');raw=read(asset,GLB);I=json.loads(read(imp,IMPORT));R=json.loads(read(render,RENDER));need(I['terminal']=='PASS_LOCALMART_MERCH_EXPANSION_V2_EXACT_FLOAT32_GEOMETRY_VISIBILITY_REFERENCE_ONLY'and R['terminal']=='PASS_LOCALMART_MERCH_B2_PET6_VISIBILITY_ONLY_WHOLE_VISUAL_HOLD'and R['a0a1DecodedRgbExact']and R['a0MatchesHistoricalEightDecodedExact'],'prior exact')
 n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);buf=raw[28+n:];p=j['meshes'][0]['primitives'][0];need(j['nodes'][0]['name']=='neutral_pet_clear_exterior_proxy' and j['nodes'][1]['name']=='neutral_cap_milky_matte_proxy','source raw roles')
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5123:'<u2',5126:'<f4'}[a['componentType']];cnt={'SCALAR':1,'VEC3':3}[a['type']];s=np.dtype(dt).itemsize;return np.ndarray((a['count'],cnt),dtype=dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',s*cnt),s))
 loc=acc(p['attributes']['POSITION']).copy();loc=loc[:,[0,2,1]];loc[:,1]*=-1;ix=acc(p['indices']).ravel();need(len(ix)//3==1436,'body triangle count');body=loc[ix].reshape(-1,3,3);rings={}
 for v in loc:
  z=round(float(v[2])*1000,4);rings.setdefault(z,[]).append(math.hypot(float(v[0]),float(v[1]))*1000)
 need(13.0 in rings and 103.0 in rings and min(rings[13.0])>29.99 and min(rings[103.0])>29.99,'source cylinder region')
 cam=I['cameraProof'];eye=np.array(cam['eyeBlenderM'],dtype=float);f=np.array(cam['forward'],dtype=float);right=np.array(cam['right'],dtype=float);up=np.array(cam['up'],dtype=float);hh=36/(2*28);vv=hh*360/640;rows=[];total_band=0;total_out=0
 # Same source camera pixel-center rays, f32-translated raw body vertices.
 for m,roleMask,color in zip(I['petWorldBoundsDiagnostic'],R['fixedNewRoleMasks'],PALETTE):
  id=m['id'];need(roleMask['actorId']==id and m['actualWorldBoundsFloat32Exact'],'per actor source transform');t=np.array(m['rawPrediction']['float32TranslationM'],dtype=np.float32);world=(body+t).astype(np.float32).astype(np.float64);v0=world[:,0];e1=world[:,1]-v0;e2=world[:,2]-v0;tv=eye-v0;q=np.cross(tv,e1);dist=np.einsum('ij,ij->i',e2,q);bodypix=roleMask['roles'][id+'__neutral_pet_clear_exterior_proxy'];cappix=roleMask['roles'][id+'__neutral_cap_milky_matte_proxy'];band=[];outside=[];boundary=[];missing=[];allhits=[]
  for x,y in bodypix:
   d=f+right*((x+.5)/320-1)*hh+up*(1-(y+.5)/180)*vv;d=d/np.linalg.norm(d);pv=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,pv);good=np.abs(det)>1e-10;inv=np.zeros_like(det);inv[good]=1/det[good];u=np.einsum('ij,ij->i',tv,pv)*inv;v=(q@d)*inv;dd=dist*inv;valid=good&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(dd>0)
   if not np.any(valid):missing.append([x,y]);continue
   k=int(np.argmin(np.where(valid,dd,np.inf)));z=float((eye+d*dd[k])[2]-float(t[2]));allhits.append({'pixelXY':[x,y],'bodyLocalZM':z})
   if LOW+MARGIN<=z<=HIGH-MARGIN:band.append([x,y])
   elif z<LOW-MARGIN or z>HIGH+MARGIN:outside.append([x,y])
   else:boundary.append([x,y])
  need(not missing and len(band)>=30 and len(outside)>=30 and len(cappix)>=30,'fixed core/margins sufficient');total_band+=len(band);total_out+=len(outside);rgb=[int(color[i:i+2],16)for i in (1,3,5)];lin=[linear(x)for x in rgb];bbox=[[min(x[k]for x in band)for k in (0,1)],[max(x[k]for x in band)for k in (0,1)]];rows.append({'actorId':id,'labelSrgbHex':color,'labelLinearRgb':lin,'labelCorePixels':band,'labelCoreBBoxPx':bbox,'outsideBodyControlPixels':outside,'bandBoundaryExcludedPixels':boundary,'capControlPixels':cappix,'allBodySourceHits':allhits,'sourceBodyMaskCount':len(bodypix)})
 out.write_text(json.dumps({'terminal':'SOURCE_ONLY_PET_LABEL_BAND_FIXED_ROI_READY_NO_RENDER','scope':'fictional unbranded CG-only color band, same cage/shape/asset dimensions and cap, no product SKU/label content/stock/real optical or installation promise; raw projected body first hit region from fixed actual mask, not actual new material','sourceAssetSha256':GLB,'actualImportSha256':IMPORT,'actualRenderSha256':RENDER,'bandLocalHeightM':[LOW,HIGH],'coreExclusionMarginM':MARGIN,'sourceCylinderRingsMm':[13,103],'paletteSrgbHex':PALETTE,'totalLabelCorePixels':total_band,'totalOutsideBodyControlPixels':total_out,'rows':rows,'rendererAdmission':False,'nativeAdmission':False,'qualityAdmission':False},indent=2)+'\n');print('PASS source-only',total_band,total_out,[(r['actorId'],len(r['labelCorePixels']),len(r['outsideBodyControlPixels']),len(r['bandBoundaryExcludedPixels']),r['labelCoreBBoxPx'])for r in rows])
if __name__=='__main__':main()
