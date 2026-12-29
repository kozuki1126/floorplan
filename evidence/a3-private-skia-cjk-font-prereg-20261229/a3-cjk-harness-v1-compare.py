"""Root-only actual PDF image audit for private CJK font selection. No PDF rebuild, no source mutation."""
from pathlib import Path as P
import hashlib,json,io,math,re
import fitz,numpy as np
from PIL import Image
ROOT=P('/tmp');SOURCE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5'];PREFIX='a3-cjk-harness-v1-'
H=lambda b:hashlib.sha256(b).hexdigest()
STACK="'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif";EXPLICIT="'Noto Sans CJK JP'"
PRIOR=ROOT/'a3-worker-raster-parity-v2-b'
SH={'ordinary-source.svg':'3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1','ordinary-source.dxf':'05024d215afca13aed7f623bc04595123b247f4381b8815dba505f9bfc233815','source-original.json':'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'}
def image(p):
 d=fitz.open(p);assert len(d)==1;page=d[0];rect=list(page.rect);assert abs(rect[2]-1190.55)<.02 and abs(rect[3]-841.89)<.02,rect
 rows=page.get_images();assert len(rows)==1 and rows[0][2:5]==(3360,2376,8)and rows[0][5]=='DeviceRGB'
 im=Image.open(io.BytesIO(d.extract_image(rows[0][0])['image'])).convert('RGB');assert im.size==(3360,2376);return np.array(im),rect
def prepare(arm):
 p=ROOT/(PREFIX+arm);r=json.loads((p/'receipt.json').read_bytes());t=json.loads((p/'font-paint-trace.json').read_bytes());assert r['terminal']=='PRIVATE_SKIA_FONT_SELECTION_ARM_PASS_ONLY'and r['arm']==arm and r['source']==SOURCE and r['sourceUnchanged']and r['ordinarySVGExact']and r['ordinaryDXFExact']and not r['actualBrowser']and not r['normalProductOutputClaim']
 for n,h in SH.items():assert H((p/n).read_bytes())==h,n
 pdf=p/'private-skia-cjk-reference.pdf';assert H(pdf.read_bytes())==r['pdfSHA']and pdf.stat().st_size==r['pdfBytes']
 assert r['realJPProbeInk']==([853,2541]if arm=='b'else[0,0]);assert len(t['paint'])==r['actualPaintCount']and len(t['fontMappings'])==r['fontMappingCount']
 return p,r,t,pdf
def mapfont(s,arm):return s[:-len(STACK)]+EXPLICIT if arm=='b'and s.endswith(STACK)else s
def envelope(row):
 # Native whole-run width is authoritative for this reference mask. Skia
 # actualBoundingBoxRight may report only the first fallback glyph, so use
 # max with measured advance; use reported font ascent+descent on both sides
 # of baseline for conservative transformed text-only paint envelope.
 x,y=row['x'],row['y'];l,r,a,d=row['actual'];fa,fd=row['fontBounds'];width=row['width']
 assert all(math.isfinite(v)for v in [x,y,l,r,a,d,fa,fd,width,*row['matrix'],row['lineWidth']])and width>=0 and fa>=0 and fd>=0
 left=x-max(0,l);right=x+max(width,r);top=y-max(a,fa+fd);bottom=y+max(d,fa+fd)
 aa,bb,cc,dd,ee,ff=row['matrix'];points=[(aa*u+cc*v+ee,bb*u+dd*v+ff)for u in (left,right)for v in (top,bottom)]
 pad=(row['lineWidth']/2*max(math.hypot(aa,bb),math.hypot(cc,dd))if row['kind']=='strokeText'else 0)+2
 return max(0,math.floor(min(x for x,y in points)-pad)),max(0,math.floor(min(y for x,y in points)-pad)),min(3360,math.ceil(max(x for x,y in points)+pad)),min(2376,math.ceil(max(y for x,y in points)+pad))
def run():
 a0,ar,at,ap=prepare('a0');b,br,bt,bp=prepare('b');a1,cr,ct,cp=prepare('a1')
 old=(PRIOR/'ordinary.pdf').read_bytes();assert H(old)=='94df8a7890d4e0fe64ebf06fd8a4efe60716c8b6431d5536835670f305c69c7c'
 assert ap.read_bytes()==cp.read_bytes()==old and bp.read_bytes()!=old
 assert at==ct;assert len(at['paint'])==len(bt['paint'])>0 and len(at['fontMappings'])==len(bt['fontMappings'])
 for a,z in zip(at['fontMappings'],bt['fontMappings']):
  assert a['requested']==z['requested']and a['applied']==mapfont(a['requested'],'a0')and z['applied']==mapfont(z['requested'],'b')
 mask=np.zeros((2376,3360),dtype=bool)
 for a,z in zip(at['paint'],bt['paint']):
  for k in ('kind','text','requestedFont','textAlign','textBaseline','matrix','lineWidth'):assert a[k]==z[k],(k,a['text'])
  assert a['appliedFont']==mapfont(a['requestedFont'],'a0')and z['appliedFont']==mapfont(z['requestedFont'],'b')
  for row in (a,z):
   x,y,X,Y=envelope(row);mask[y:Y,x:X]=True
 A,page=image(ap);B,pageB=image(bp);C,pageC=image(cp);assert page==pageB==pageC and np.array_equal(A,C)
 changed=np.any(A!=B,axis=2);outside=int(np.count_nonzero(changed&~mask));assert int(changed.sum())>0
 # Precisely declared pure Japanese source text labels and empty prior ROIs,
 # coordinate bounds are in canonical 1400×990 SVG units, mapped 2.4x.
 rois=[('zone-heading',(870,83,970,107)),('equipment-heading',(884,390,1010,415)),('legend-kitchen',(107,950,143,970))]
 values=[]
 for k,r in rois:
  x,y,z,w=[round(n*2.4)for n in r];a=A[y:w,x:z];b=B[y:w,x:z];oldInk=int(np.count_nonzero(a.max(axis=2)<160));newInk=int(np.count_nonzero(b.max(axis=2)<160))
  values.append({'id':k,'sourceSVGBox':r,'pixelBox':[x,y,z,w],'oldInk':oldInk,'newInk':newInk,'pass':oldInk==0 and newInk>=80})
 checks={'sameSourceSVGDXFAndNative':True,'originalA0A1PDFBytesExact':True,'sameActualTextPaintRosterAndMatrices':True,'fontMappingOnlyDeclaredStack':True,'outsideActualTextPaintEnvelopeExact':outside==0,'threeCJKSourceLabelInkRestored':all(x['pass']for x in values)}
 ok=all(checks.values());out={'terminal':'PRIVATE_SKIA_CJK_FONT_SELECTION_LOCAL_RASTER_PASS_ONLY'if ok else'PRIVATE_SKIA_CJK_FONT_SELECTION_LOCAL_RASTER_HOLD','source':SOURCE,'checks':checks,'changedPixels':int(changed.sum()),'maskPixels':int(mask.sum()),'outsideChangedPixels':outside,'actualTextPaintCount':len(at['paint']),'rois':values,'A0PDFSHA':ar['pdfSHA'],'BPDFSHA':br['pdfSHA'],'A1PDFSHA':cr['pdfSHA'],'sourceSVGUnchanged':True,'privateHarnessOnly':True,'actualBrowser':False,'wholeQualityAdmitted':False,'normalProductClaim':False,'jisCertification':False,'physicalMeasurementCertified':False}
 p=ROOT/'a3-cjk-harness-v1-independent.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2));return 0 if ok else 2
if __name__=='__main__':
 raise SystemExit(run())
