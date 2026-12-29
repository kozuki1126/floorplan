"""Source-only hierarchy proposal, no generated SVG/PDF. Exact font geometry preflight."""
from pathlib import Path as P
from lxml import etree as E
from fontTools.ttLib import TTFont
import json,hashlib,zipfile,base64,io,sys
D=P('/tmp/yoru-native-vector-v1-1452-actual');S=D/'source-FP-01.svg';C=D/'source-native.json'
F=P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/candidate-private/src/lib/a3NativeVectorFontPackV1.json')
Z=P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/raw-B/private-full-native-pdf-v2-package.zip')
O=P(sys.argv[1]);assert not O.exists()
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(S.read_bytes())=='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296' and H(C.read_bytes())=='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'and H(F.read_bytes())=='4f8e83e1608b4b670f13b30cc1c719cbcad6f83d3c14c01a6aaa6c0557b13071'
r=E.fromstring(S.read_bytes());nd=json.loads(C.read_bytes());assert not nd['ceilings'] and not nd['verticalConnections'];pack=json.loads(F.read_bytes());fonts={False:TTFont(io.BytesIO(base64.b64decode(pack['regularBase64']))),True:TTFont(io.BytesIO(base64.b64decode(pack['boldBase64'])))}
def text(e):return ''.join(e.itertext())
def path(e):
 p=[]
 while e.getparent()is not None:
  q=e.getparent();p.append(str(q.index(e)));e=q
 return '/'.join(reversed(p))
def bbox(s,font_size,x,y,bold=False,anchor='start',central=False,stroke=0):
 f=fonts[bold];mp=f.getBestCmap();assert all(ord(c)in mp for c in s),(s,''.join(c for c in s if ord(c)not in mp))
 scale=font_size/f['head'].unitsPerEm;at=0;boxes=[]
 for c in s:
  g=mp[ord(c)];glyph=f['glyf'][g]
  if glyph.numberOfContours!=0:
   boxes.append([at+glyph.xMin,glyph.yMin,at+glyph.xMax,glyph.yMax])
  at+=f['hmtx'][g][0]
 adv=at*scale;left=x-(adv/2 if anchor=='middle'else adv if anchor=='end'else 0);baseline=y+(.38*font_size if central else 0)
 return [left+min(b[0]for b in boxes)*scale-stroke/2,baseline-max(b[3]for b in boxes)*scale-stroke/2,left+max(b[2]for b in boxes)*scale+stroke/2,baseline-min(b[1]for b in boxes)*scale+stroke/2],adv
def inset(box,cell):return min(box[0]-cell[0],box[1]-cell[1],cell[2]-box[2],cell[3]-box[3])
names=['厨房','サービスカウンター','客席','レジ待ち','出入口'];source_names=['厨房 kitchen','サービスカウンター service','客席 table-dining','レジ待ち queue','出入口 entrance'];dims=['8×3.8','3.7×2.1','2.4×5.1','3×2.8','1.6×1'];areas=['30.4','7.8','12.2','8.4','1.6']
zones=[];plan=[]
for i,(z,name,old,dim,area)in enumerate(zip(nd['zones'],names,source_names,dims,areas),1):
 assert z['name']==old
 g=r.xpath('//*[@data-schedule-zone="'+str(i)+'"]')[0]
 assert text(g[1])==str(i)+'. '+old and text(g[2])==area+'㎡' and text(g[3])==name+' · '+dim+'m'
 row_y=160+(i-1)*28;cells=[('name',str(i)+'. '+name,979,row_y,True,'start',[977,row_y-18,1141,row_y+6]),('dimensions',dim,1228,row_y,False,'end',[1147,row_y-18,1232,row_y+6]),('area',area,1316,row_y,False,'end',[1238,row_y-18,1320,row_y+6])]
 shown=[]
 for role,s,x,y,bo,an,cell in cells:
  q,w=bbox(s,14,x,y,bo,an);margin=inset(q,cell);assert margin>=2,(role,s,margin)
  shown.append({'role':role,'display':s,'x':x,'baselineY':y,'fontSize':14,'bold':bo,'anchor':an,'cell':cell,'glyphBBox':q,'minimumGlyphInset':margin,'advanceSvg':w})
 zones.append({'number':i,'sourceZoneId':z['id'],'sourceName':old,'sourceKindCode':z['kind'],'sourceNotes':z['notes'],'sourceWidthM':z['width'],'sourceDepthM':z['depth'],'sourceAreaM2Unrounded':z['width']*z['depth'],'oldDisplayTexts':[text(g[j])for j in (1,2,3)],'oldSchedulePath':path(g),'sourceSwatchAttributes':dict(g[0].attrib),'candidateSwatch':[953,row_y-16,22,20],'proposedCells':shown})
 marks=r.xpath('//*[@data-zone-label="'+str(i)+'"]')
 if i==5:assert not marks;continue
 assert len(marks)==1;g=marks[0];e=g[1];assert text(e)==str(i)+'. '+old;card=g[0];bounds=[float(card.get('x')),float(card.get('y')),float(card.get('x'))+float(card.get('width')),float(card.get('y'))+float(card.get('height'))]
 q,w=bbox(str(i)+'. '+name,float(e.get('font-size')),float(e.get('x')),float(e.get('y')),True,'middle',e.get('dominant-baseline')=='central',float(e.get('stroke-width','0')));margin=inset(q,bounds);assert margin>=3,(name,margin)
 plan.append({'sourceZoneId':z['id'],'sourcePath':path(e),'sourceText':text(e),'displayText':str(i)+'. '+name,'sourceAttributesExact':dict(e.attrib),'cardBoundsUnchanged':bounds,'estimatedGlyphBBoxWithStroke':q,'fontMetricInset':margin,'geometryLeaderDimensionsUnchanged':True})
assert len(plan)==4 and len(zones)==5
openings=[]
specs=[('D01','仮定入口（施工未確認）','扉 1600×2100｜壁端4500｜引違い'),('W01','仮定固定窓','窓 2400×1650｜壁端1800｜窓下端650・固定'),('W02','仮定固定窓','窓 1600×1650｜壁端6600｜窓下端650・固定')]
for i,(raw,(code,name,line2))in enumerate(zip(nd['openings'],specs)):
 e=r.xpath('//*[@data-opening-schedule-row="'+code+'"]')[0];old=e.get('data-source-text');assert old.startswith(code+' ')
 y=413+i*49;codebox,aw=bbox(code,14,970,y,True);namebox,_=bbox(' '+name,14,970+aw,y);detailbox,_=bbox(line2,14,970,y+22)
 combined=[min(codebox[0],namebox[0],detailbox[0]),min(codebox[1],namebox[1],detailbox[1]),max(codebox[2],namebox[2],detailbox[2]),max(codebox[3],namebox[3],detailbox[3])]
 bounds=[966,y-17,1288,y+33];margin=inset(combined,bounds);assert margin>=3,(code,margin)
 openings.append({'sourceOpeningId':raw['id'],'sourceHostWallId':raw['hostWallId'],'sourceName':raw['name'],'sourceKind':raw['kind'],'sourceOperation':raw['operation'],'sourceHanding':raw['handing'],'sourceWidthM':raw['width'],'sourceHeightM':raw['height'],'sourceOffsetM':raw['offset'],'sourceSillHeightM':raw['sillHeight'],'oldSourceText':old,'oldSourcePath':path(e),'oldSpanTexts':[text(x)for x in e],'proposedDisplayLines':[code+' '+name,line2],'proposedCodeStyle':{'bold':True,'rgb':'#29473f','x':970,'y':y},'proposedNameStyle':{'bold':False,'x':970+aw,'y':y},'proposedDetailStyle':{'x':970,'y':y+22},'glyphUnionBBox':combined,'rowBounds':bounds,'minimumGlyphInset':margin})
assert '施工未確認' in openings[0]['proposedDisplayLines'][0]
extras=[('5ゾーン',1314,101,14,False,'end',[1230,84,1320,109]),('番号・名称',979,132,14,True,'start',[977,115,1141,140]),('W×D（m）',1228,132,14,True,'end',[1147,115,1232,140]),('面積（㎡）',1316,132,14,True,'end',[1238,115,1320,140]),('5 出入口：平面番号未表示',979,295,14,False,'start',[975,280,1314,303]),('建築・設備表',970,336,16,True,'start',[966,315,1108,345]),('壁 新8.0m / 既0.0m / 撤0.0m',1300,336,14,False,'end',[1112,315,1306,345]),('開口・建具表',970,369,16,True,'start',[966,350,1230,377]),('3件',1300,369,14,False,'end',[1240,350,1306,377]),('寸法・壁端・窓下端（mm）',970,389,14,False,'start',[966,373,1288,399]),('垂直動線 登録なし',970,576,14,True,'start',[966,557,1306,582]),('天井 登録なし',970,604,14,True,'start',[966,585,1306,610]),('設計仮定｜施工・申請用途不可',970,638,14,False,'start',[966,621,1306,644]),('原本ID・数値・仕様コードは付属記録',970,662,14,False,'start',[966,645,1306,669])]
proposed=[]
for s,x,y,size,bo,an,cell in extras:
 q,w=bbox(s,size,x,y,bo,an);margin=inset(q,cell);assert margin>=2,(s,margin,q,cell)
 proposed.append({'text':s,'x':x,'baselineY':y,'fontSize':size,'bold':bo,'anchor':an,'cell':cell,'glyphBBox':q,'minimumGlyphInset':margin,'advanceSvg':w})
# HIBIKI source package, separate future slice; no change to 3 actual PDFs.
assert H(Z.read_bytes())=='5fd54d04617f15ba1da0320ec5b6dc4de0a015114bed3d3e94e68bc320fec630'
with zipfile.ZipFile(Z)as z:
 hsvg=z.read('sheets/FP-01.svg');hzone=z.read('sheets/FP-01-Z01.svg');hopen=z.read('sheets/FP-01-O01.svg');hmanifest=json.loads(z.read('manifest.json'))
assert H(hsvg)=='0aa105ca44df405358f8ae1cad49d06c0f9fe1eb98e3b1ac2a69841b8b76ac0d';hr=E.fromstring(hsvg)
hsource=hmanifest['sourceObservation'];assert hmanifest['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0} and len(hsource['zoneRows'])==9 and len(hsource['openingRows'])==7
assert [v['mark']for v in hsource['openingRows']]==['D01','D02','W01','W02','D03','P01','P02'] and all(v['origin']=='registered'for v in hsource['openingRows'])
assert [v['rowNumber']for v in hsource['zoneRows']]==list(range(1,10)) and hsource['verticalCount']==0 and hsource['ceilingCount']==0
assert hmanifest['ordinaryPrimaryHold'] and not hmanifest['publicExport']and not hmanifest['jisCertification']
assert H(hzone)==hmanifest['continuation'][0]['sha256']and H(hopen)==hmanifest['continuation'][1]['sha256']
hmap={1:'1. 搬入',2:'2. バックヤード',3:'3. 売場',4:'4. 日配・チルド',5:'5. レジ',8:'8. 出入口',9:'9. 共用・垂直動線'}
hplan=[]
for g in hr.xpath('//*[@data-zone-label]'):
 n=int(g.get('data-zone-label'));e=g.find('{*}text')
 if n in (6,7):continue
 assert n in hmap and text(e).startswith(hmap[n]+' ') and text(e)==str(n)+'. '+hsource['zoneRows'][n-1]['name']
 q,_=bbox(hmap[n],float(e.get('font-size')),float(e.get('x')),float(e.get('y')),True,'middle',e.get('dominant-baseline')=='central',float(e.get('stroke-width','0')))
 hplan.append({'sourcePath':path(e),'sourceZoneId':hsource['zoneRows'][n-1]['sourceId'],'sourceKindCode':hsource['zoneRows'][n-1]['kind'],'number':n,'sourceText':text(e),'proposedDisplay':hmap[n],'untouchedAttributes':dict(e.attrib),'estimatedGlyphBBox':q})
assert len(hplan)==7
hi=hr.xpath('//*[@data-role="linked-index-line"]');assert len(hi)==14
htext=[{'sourceIndex':e.get('data-index-line'),'sourceText':text(e),'sourcePath':path(e)}for e in hi]
hindex=[('図面案内（参考）',878,105,20,True,'start',[874,82,1110,115]),('全3枚',1306,105,14,True,'end',[1215,84,1310,115]),('FP-01｜本図 1:100',878,137,14,False,'start',[874,120,1310,143]),('続き表 2枚・全16行',878,166,14,True,'start',[874,148,1310,176]),('FP-01-Z01　ゾーン表',878,208,18,True,'start',[874,188,1310,218]),('9件｜平面番号 1〜9｜尺度なし（NTS）',878,236,14,False,'start',[874,218,1310,244]),('FP-01-O01　開口・建具表',878,294,18,True,'start',[874,274,1310,304]),('正本開口7件・計画由来0件｜尺度なし（NTS）',878,322,14,False,'start',[874,304,1310,330]),('D01・D02・W01・W02・D03・P01・P02',878,354,14,False,'start',[874,336,1310,362]),('建築・設備情報',878,421,16,True,'start',[874,403,1310,430]),('壁 新71.2m / 既0.0m / 撤0.0m',878,451,14,False,'start',[874,433,1310,459]),('垂直動線・天井：登録なし',878,483,14,False,'start',[874,465,1310,491]),('本図と続き表は同じ原本・対象階',878,548,14,False,'start',[874,530,1310,556]),('続き表の寸法・仕様・原本IDは付属記録',878,580,14,False,'start',[874,562,1310,588]),('参考資料｜施工・申請用途不可',878,612,14,True,'start',[874,594,1310,620])]
hproposal=[]
for s,x,y,size,bo,an,cell in hindex:
 q,w=bbox(s,size,x,y,bo,an);margin=inset(q,cell);assert margin>=2,(s,margin)
 hproposal.append({'text':s,'x':x,'baselineY':y,'fontSize':size,'bold':bo,'anchor':an,'cell':cell,'glyphBBox':q,'minimumGlyphInset':margin,'advanceSvg':w})
m={'terminal':'YORU_HIBIKI_PROFESSIONAL_DRAWING_HIERARCHY_SOURCE_PREREG_ONLY','sourceYoruSvgSHA256':H(S.read_bytes()),'sourceYoruCanonicalSHA256':H(C.read_bytes()),'sourceFontPackSHA256':H(F.read_bytes()),'sourceYoruActualPngSHA256':H((D/'source-FP-01-reference.png').read_bytes()),'sourceYoruActualPngPath':str(D/'source-FP-01-reference.png'),'sourceHibikiPackageSHA256':H(Z.read_bytes()),'sourceHibikiPrimarySvgSHA256':H(hsvg),'sourceHibikiZ01SvgSHA256':H(hzone),'sourceHibikiO01SvgSHA256':H(hopen),'sourceHibikiActualContactSheetPath':'/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/actual-full-native-pdf-contact-sheet/actual-three-pdf-reference-contact-sheet.png','sourceHibikiActualContactSheetSHA256':H(P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/actual-full-native-pdf-contact-sheet/actual-three-pdf-reference-contact-sheet.png').read_bytes()),'Y1':{'scope':'private reference display only, new source-specific package candidate; no source edits yet','paperMm':[420,297],'scale':'1:100','sourcePlanMarks4Of5':True,'missing5MarkPreservedAndExplicitScheduleNote':True,'planLabelEdits':plan,'zoneRows':zones,'openingRows':openings,'proposedPanelExtras':proposed,'existingRightPanelOuterUnchanged':[940,70,390,706],'proposedDetailPanel':[956,310,358,390],'phaseFooterUnchanged':True,'titleWarningUnchanged':True,'wallPhaseExact':True,'sourceCanonicalUnchanged':True,'sourceProjectNotesExact':nd['project']['notes'],'sourceWallPhaseExact':True,'newWarningUsesExistingVisibleTitleWarning':True,'rawCanonicalSurveyWarningRetainedInManifestNotNewVisiblePhrase':True,'fixedRoiRightPanel':[940,70,1330,712],'fixedPlanGlyphRois':[p['cardBoundsUnchanged']for p in plan],'futureAllSourceOutsideRoiByteAndPixelExact':True,'newFontPackNeeded':False,'nativePdfRequalificationRequired':True,'actualGenerated':False},'H1':{'scope':'separate subsequent primary display reflow; prior3-page PDF ZIP immutable','planLabelEdits':hplan,'corrected6And7SourceMarksUntouched':True,'primaryIndexSourceTexts':htext,'proposedIndexRows':hproposal,'sourceDocument':hmanifest['source'],'sourceZoneRows':hsource['zoneRows'],'sourceOpeningRows':hsource['openingRows'],'sourceWallPhaseLengthM':hsource['wallPhaseLengthM'],'sourceContinuationRowIds':[v['rowIds']for v in hmanifest['continuation']],'ordinaryPrimaryHoldPreserved':hmanifest['ordinaryPrimaryHold'],'linkedPagesUnchanged':['FP-01-Z01','FP-01-O01'],'zoneRows9OpeningRows7Preserve':True,'openingMarksPreserve':['D01','D02','W01','W02','D03','P01','P02'],'sourceWarningPreserve':'参考資料｜施工・申請用途不可','proposedIndexHierarchy':['図面案内（参考）｜本図1枚・続き表2枚','FP-01｜平面図 1:100','続き表 2枚・全16行','FP-01-Z01｜ゾーン表 9件・平面番号1〜9・尺度なし（NTS）','FP-01-O01｜開口・建具表 正本7件・計画由来0件・尺度なし（NTS）','建築・設備情報｜壁の新設・既存・撤去値、垂直動線／天井の登録状態を保持','同一原本・対象階・付属記録・施工申請不可を明示'], 'noNewGeometryOrInventedContent':True,'actualGenerated':False},'noNormalExportChange':True,'noJisCertification':True,'noPhysicalPrintClaim':True,'sourceOnly':True}
O.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print('Y1 zone/plan/opening glyph-fit',min(x['minimumGlyphInset']for z in zones for x in z['proposedCells']),min(z['fontMetricInset']for z in plan),min(z['minimumGlyphInset']for z in openings),min(z['minimumGlyphInset']for z in proposed))
