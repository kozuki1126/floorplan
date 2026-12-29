"""Diagnostic only: decompose unchanged fixed ROI centroid offsets by exact native glyph advance cells.
No acceptance threshold/ROI changes, no output edits, no new render.
"""
from pathlib import Path as P
from PIL import Image
from fontTools.ttLib import TTFont
import json,hashlib,base64,io,sys,math
import numpy as np
D=P('/tmp/yoru-explicit-font-reference-v1-1456-actual');OLD=P('/tmp/yoru-native-pdf-v1-1454-actual');T=P('/tmp/yoru-native-vector-v1-1452-actual');F=P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/candidate-private/src/lib/a3NativeVectorFontPackV1.json');PIN=P('/tmp/a3-yoru-native-pdf-sink-v1-payload/independent-yoru-raster-prereg.json');OUT=P(sys.argv[1]);assert not OUT.exists()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((D/'independent-raster/independent-raster-receipt.json').read_bytes());assert r['terminal']=='YORU_EXPLICIT_FONT_REFERENCE_RASTER_FIXED_SCOPE_HOLD'
a=D/'independent-raster/explicit-font-reference.svg.png';b=D/'independent-raster/native-FP-01.pdf.png';assert H(a)==r['sourcePngSHA256']and H(b)==r['pdfPngSHA256']
assert H(F)=='4f8e83e1608b4b670f13b30cc1c719cbcad6f83d3c14c01a6aaa6c0557b13071'
pack=json.loads(F.read_bytes());fonts={False:TTFont(io.BytesIO(base64.b64decode(pack['regularBase64']))),True:TTFont(io.BytesIO(base64.b64decode(pack['boldBase64'])))}
for f in fonts.values():assert not any(k in f for k in ('GSUB','GPOS','kern'))
m=json.loads((OLD/'actual-result.json').read_bytes())['manifest'];t=json.loads((T/'actual-tape.json').read_bytes());ops={o['sourcePath']:o for o in t['ops']};p=json.loads(PIN.read_bytes());im=[np.asarray(Image.open(z).convert('RGB'))for z in (a,b)];out={}
ids={'service':'23/1','D01Schedule':'39/3/4/1','W01Schedule':'39/3/4/2','W02Schedule':'39/3/4/3'}
for name,path in ids.items():
 roi=(p['centralRois']|p['mixedRowsRois'])[name]['roi'];x0,y0,x1,y1=roi;yy,xx=np.indices((y1-y0,x1-x0));X=xx+x0+.5;Y=yy+y0+.5
 masks=[z[y0:y1,x0:x1].max(axis=2)<=p['criteria']['darkThresholdRgbMax']for z in im]
 runs=[a for a in m['textAudit']if a['sourcePath']==path];s=ops[path]['style'];size=s['fontSize'];lines=sorted({a['line']for a in runs});line_base=[next(a['baselineSvg']for a in runs if a['line']==l)for l in lines]
 cuts=[y0]+[(x+y)/2-size*.38 for x,y in zip(line_base,line_base[1:])]+[y1]
 parts=[];assigned=np.zeros_like(X,dtype=int)
 for li,l in enumerate(lines):
  cell_y=(Y>=cuts[li])&(Y<cuts[li+1]);rr=[a for a in runs if a['line']==l]
  first=rr[0]['leftSvg'];last=rr[-1]['leftSvg']+rr[-1]['advanceSvg'];bins=[('before',x0,first)]
  for a in rr:
   f=fonts[a['bold']];cmap=f.getBestCmap();x=a['leftSvg']
   for ch in a['text']:
    w=f['hmtx'][cmap[ord(ch)]][0]*size/f['head'].unitsPerEm
    bins.append((ch,x,x+w));x+=w
   assert abs(x-a['leftSvg']-a['advanceSvg'])<1e-8
  bins.append(('after',last,x1))
  for j,(ch,lo,hi) in enumerate(bins):
   if hi<lo:continue
   # Cell boundaries are exact expected source/PDF font advances, rounded only
   # by testing fixed pixel center coordinates. Avoid overlaps at boundaries.
   cell=cell_y&(X>=lo)&(X<hi);assigned+=cell
   cc=[];nn=[]
   for mask in masks:
    z=mask&cell;n=int(z.sum());nn.append(n)
    cc.append([float(X[z].mean()),float(Y[z].mean())]if n else [(lo+hi)/2,(cuts[li]+cuts[li+1])/2])
   parts.append({'line':l,'index':j,'char':ch,'cellX':[lo,hi],'cellY':cuts[li:li+2],'sourceCount':nn[0],'pdfCount':nn[1],'sourceCenter':cc[0],'pdfCenter':cc[1]})
 assert np.all(assigned==1)
 counts=[sum(v[k]for v in parts)for k in ('sourceCount','pdfCount')];assert counts==[int(z.sum())for z in masks]==[r['metrics'][name]['source']['count'],r['metrics'][name]['pdf']['count']]
 A=np.array([v['sourceCenter']for v in parts]);B=np.array([v['pdfCenter']for v in parts]);wa=np.array([v['sourceCount']for v in parts])/counts[0];wb=np.array([v['pdfCount']for v in parts])/counts[1]
 pos=np.sum(wb[:,None]*(B-A),axis=0);density=np.sum((wb-wa)[:,None]*A,axis=0);shift=np.sum(wb[:,None]*B,axis=0)-np.sum(wa[:,None]*A,axis=0)
 assert np.max(np.abs(pos+density-shift))<1e-8
 measured=np.array(r['metrics'][name]['pdf']['center'])-np.array(r['metrics'][name]['source']['center']);assert np.max(np.abs(shift-measured))<1e-8
 out[name]={'sourcePath':path,'sourceFontSizeSvg':size,'sourceTextBaselinesSvg':line_base,'cellPartitionUsesExactFontAdvance':True,'counts':counts,'measuredAggregateShiftXY':shift.tolist(),'inkDensityRedistributionTermXY':density.tolist(),'withinCellCentroidMotionTermXY':pos.tolist(),'positionTermNorm':float(np.linalg.norm(pos)),'densityTermNorm':float(np.linalg.norm(density)),'sourceBBox':r['metrics'][name]['source']['bbox'],'pdfBBox':r['metrics'][name]['pdf']['bbox'],'glyphCells':parts}
m={'terminal':'YORU_EXPLICIT_FONT_RASTER_HOLD_CENTROID_DECOMPOSITION_DIAGNOSTIC_ONLY','sourcePngSHA256':H(D/'independent-raster/explicit-font-reference.svg.png'),'pdfPngSHA256':H(D/'independent-raster/native-FP-01.pdf.png'),'priorRasterReceiptSHA256':H(D/'independent-raster/independent-raster-receipt.json'),'originalFixedThresholdAndROIsUnchanged':True,'noRerender':True,'noSourceChange':True,'noAcceptanceClaim':True,'metrics':out}
OUT.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
for k,v in out.items():print(k,'shift',v['measuredAggregateShiftXY'],'density',v['inkDensityRedistributionTermXY'],'cellPosition',v['withinCellCentroidMotionTermXY'])
