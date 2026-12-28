"""Read-only native 720p actual image diagnostics. No filters, no image writes, no quality score."""
import argparse,hashlib,json,pathlib,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
R=P('/tmp/w5-v4-slot48-render-actual');Q=P('/tmp/w5-v4-slot48-probe-actual')
def need(v,k):
 if not v:raise ValueError(k)
def main():
 p=argparse.ArgumentParser();p.add_argument('receipt_sha');p.add_argument('audit',type=P);p.add_argument('audit_sha');a=p.parse_args()
 rp=(R/'receipt.json').read_bytes();ap=a.audit.read_bytes();need(H(rp)==a.receipt_sha and H(ap)==a.audit_sha,'receipt-pins');r=json.loads(rp);au=json.loads(ap)
 need(r['terminal']=='CAPTURED_PRIVATE_V4_SLOT48_BENCHMARK_PENDING_INDEPENDENT_REVIEW' and au['terminal']=='PASS_PRIVATE_V4_SLOT48_CAPTURE_STRUCTURE_ONLY_VISUAL_AND_LEDGER_BLOCKED','actual-technical-capture')
 b=(R/'candidate-slot-000048.png').read_bytes();need(H(b)==r['candidate']['fileSha256']==au['png']['fileSha256'],'png-sha')
 m=(R/'owner-mask-i16le.bin').read_bytes();need(m==(Q/'owner-mask-i16le.bin').read_bytes() and H(m)==r['owner']['maskSha256']=='afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59','owner-sha')
 M=np.frombuffer(m,dtype='<i2').reshape(720,1280);rgb=np.asarray(Image.open(R/'candidate-slot-000048.png'))
 need(rgb.shape==(720,1280,3)and rgb.dtype==np.uint8,'original-rgb')
 names=r['owner']['ownerNames'];need(int(M.min())>=0 and int(M.max())<len(names),'owner-index')
 Y=rgb.astype(np.float32)@np.array([.2126,.7152,.0722],dtype=np.float32);clip=(rgb>=250).all(axis=-1);dark=Y<20
 # Diagnostic high-pass restricted to 3x3 same-owner interiors; includes true texture, geometry and shading.
 center=M[1:-1,1:-1];eroded=np.ones(center.shape,dtype=bool);summ=np.zeros(center.shape,dtype=np.float32)
 for dy in range(3):
  for dx in range(3):
   eroded &= M[dy:dy+718,dx:dx+1278]==center
   summ+=Y[dy:dy+718,dx:dx+1278]
 high=Y[1:-1,1:-1]-summ/9
 targets=['__anonymous_architecture__','ceiling-fictional-bakery-mugi-reference-v1','wall-fictional-bakery-mugi-20261227-partition','opening-fictional-bakery-mugi-20261227-production-view']+['fixture-fictional-bakery-mugi-20261227-'+q for q in ('bread-b','bread-c','cash')]
 rows=[]
 for k in targets:
  i=names.index(k);mask=M==i;mm=eroded&(center==i);v=Y[mask];vv=high[mm];yy,xx=np.where(mask)
  need(v.size>0 and vv.size>=100,'owner-interior-count:'+k)
  rows.append({'sourceOwner':k,'pixels':int(v.size),'bboxPxInclusive':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())],'lumaMeanDN':float(v.mean(dtype=np.float64)),'lumaMedianDN':float(np.median(v)),'darkBelow20Fraction':float(dark[mask].mean()),'allRgbAtLeast250Fraction':float(clip[mask].mean()),'sameOwner3x3InteriorPixels':int(vv.size),'highpassRmsDN':float(np.sqrt(np.mean(vv.astype(np.float64)**2))),'highpassAbsMedianDN':float(np.median(np.abs(vv)))})
 print(json.dumps({'terminal':'PASS_DIAGNOSTIC_RAW_W5_720P_METRICS_ONLY','sourcePngSHA':H(b),'sourceReceiptSHA':a.receipt_sha,'independentAuditSHA':a.audit_sha,'ownerMaskSHA':H(m),'size':[1280,720],'samples':96,'wholeLumaMeanDN':float(Y.mean(dtype=np.float64)),'wholeLumaMedianDN':float(np.median(Y)),'wholeDarkBelow20Fraction':float(dark.mean()),'wholeAllRgbAtLeast250Fraction':float(clip.mean()),'owners':rows,'scope':'actual raw pixels only, no image modification; high-pass contains texture/geometry/shading/noise and is NOT an isolated noise estimator; anonymous architecture mixes surfaces; no cross-resolution convergence or quality claim','qualityAdmission':False,'videoAdmission':False,'newRendererExecution':False},sort_keys=True,indent=2))
if __name__=='__main__':main()
