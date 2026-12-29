"""Read-only actual source/raster diagnostic, no new rendering or normal source changes."""
from pathlib import Path as P
import hashlib as H,json,xml.etree.ElementTree as E
from PIL import Image
import numpy as np
sha=lambda b:H.sha256(b).hexdigest()
base=P('/tmp')
paths={
'a0':('0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42','df0be3338fa037296e6c4ce991a94267cbddc93d57cb228b068c7bc971195d1b'),
'b':('6e08152d646db5d6b184a8ec411ebae32bb7a1c2af08b8ce9c3819616ebfcb9a','69e36c3df8b6a43a24760377bfa60248c965339695c976b0ac719f222d43c504'),
'a1':('0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42',None)}
def unique(r,k,v):
 x=r.findall(f'.//*[@{k}="{v}"]');assert len(x)==1,(k,v,len(x));return x[0]
def n(x,k):return float(x.get(k))
def box(x):return [n(x,'x'),n(x,'y'),n(x,'x')+n(x,'width'),n(x,'y')+n(x,'height')]
results={}
for arm,(ss,ps)in paths.items():
 d=base/f'atelier-xfx6-native-1317-v1-{arm}-cad';p=d/'plan.svg';raw=p.read_bytes();assert sha(raw)==ss;r=E.fromstring(raw)
 panel=unique(r,'id','zone-schedule');detail=unique(r,'id','architectural-schedules');ceil=unique(r,'data-ceiling-schedule-row','C01');phase=unique(r,'data-role','phase-legend');footer=unique(r,'data-role','zone-schedule-scale-footer');title=unique(r,'data-role','title-block');z=unique(r,'data-zone-label','7');zr=unique(z,'data-role','zone-label-knockout')
 panelBox=box(panel[0]);detailBox=box(detail[0]);titleBox=box(title);assert panelBox==[940,70,1330,776]and detailBox==[956,424,1314,700]and titleBox==[70,858,1330,980]
 cs=[n(x,'y')for x in ceil if x.get('data-role')=='ceiling-schedule-line'];assert cs==[737,754]and n(ceil,'data-row-bottom')==759
 opening=[x.get('data-opening-schedule-row')for x in r.iter()if x.get('data-opening-schedule-row')];assert opening==['D01','P01','W01','W02']
 zones=[x.get('data-schedule-zone')for x in r.iter()if x.get('data-schedule-zone')];assert zones==list('1234567')
 phaseY=[n(x,'y')for x in phase];assert phaseY==[725,738,725,738,725,738]
 footY=[n(x,'y')for x in footer];assert footY==[752,768]
 zbox=box(zr);frows=[x for x in r.iter()if x.tag.endswith('}text')and x.get('data-role')in('facade-design-label','facade-material-signage-schedule','street-label')]
 f=[dict(role=x.get('data-role'),text=''.join(x.itertext()),center=[n(x,'x'),n(x,'y')],baselineInsideCard=zbox[0]<=n(x,'x')<=zbox[2]and zbox[1]<=n(x,'y')<=zbox[3])for x in frows]
 assert [x['baselineInsideCard']for x in f]==([True,True,False]if arm=='b'else[False,False,False])
 assert z.get('data-facade-rail-repair')==('unresolved'if arm=='b'else'relocated')
 pixels=None
 if ps:
  png=base/f'ATELIER-xfx6-native-{arm}-plan.png';assert sha(png.read_bytes())==ps
  im=Image.open(png).convert('RGB');assert im.size==(1680,1188);a=np.asarray(im);x0,y0,x1,y1=940,778,1330,848
  crop=a[round(y0*1.2):round(y1*1.2),round(x0*1.2):round(x1*1.2)]
  assert np.all(crop==[252,251,247])
  pixels={'sha':ps,'boxSvg':[x0,y0,x1,y1],'pixels':int(crop.shape[0]*crop.shape[1]),'uniformRGB':[252,251,247]}
 native=json.loads((d/'canonical.json').read_bytes());counts=[len(native[k])for k in ('fixtures','zones','openings','ceilings','verticalConnections')];assert counts==([19,7,4,1,0]if arm=='b'else[13,7,4,1,0])
 results[arm]={'svgSHA':ss,'canonicalSHA':sha((d/'canonical.json').read_bytes()),'dxfSHA':sha((d/'plan.dxf').read_bytes()),'nativeCountsFixtureZoneOpeningCeilingVertical':counts,'panelBox':panelBox,'detailBox':detailBox,'titleBox':titleBox,'ceilingRowBottom':759,'overflowSVG':59,'ceilingBaselines':cs,'phaseY':phaseY,'footerBaselines':footY,'allZoneMarks':zones,'allOpeningMarks':opening,'ceilingMark':'C01','ceilingText':ceil.get('data-source-text'),'zone7Card':zbox,'railStatus':z.get('data-facade-rail-repair'),'facadeRows':f,'actualReservedStrip':pixels}
assert results['a0']['svgSHA']==results['a1']['svgSHA']
print(json.dumps({'terminal':'ATELIER_ACTUAL_SCHEDULE_OVERFLOW_AND_SEPARATE_RAIL_DEFECT_SOURCE_DIAGNOSIS','results':results,'proposal':{'referenceOnly':True,'panelBottom':[776,848],'detailBottom':[700,772],'separator':[712,784],'phaseY':[797,810],'footerBaselines':[824,840],'ceilingBottomClearanceSVG':13,'titleBoundaryClearanceSVG':10,'font14Unchanged':True,'printScaleUnchanged':True,'doNotModifyNormal':True,'entranceRailStillSeparateHold':True,'continuationCeilingUnsupported':True,'actualNewOutput':False}},indent=2,ensure_ascii=False))
