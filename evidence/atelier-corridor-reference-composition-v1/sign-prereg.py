"""Separate SIGN1 source-only hypothesis; floor experiment HOLD unchanged."""
import pathlib as pl,hashlib,json,importlib.util
P=pl.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();here=P(__file__).parent
D=P('/tmp/atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json');G=P('/tmp/atelier-facility-raw-ref/offline-diagnostic.glb');C=P('/tmp/atelier-facility-raw-source/compare-facility-raw.py')
assert H(D)=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'and H(G)=='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba'
d=json.loads(D.read_text());plan=d['project'];layout=plan['tenantFrontageLayouts'][0];src=next(q for q in layout['elements']if q['id']=='atelier-sign-concept');r=src['rect'];assert r=={'bottomFlMm':2380,'endStationMm':5400,'startStationMm':3000,'topFlMm':2700}and src['evidence']['documentRef']=='FIC-A-04'
assert plan['facade']['signText']=='ATELIER 8.4' and plan['facade']['signLetterHeight']==.42 and plan['facade']['signIllumination']=='halo'
assert plan['tenantContext']['edges'][2]['owner']=='shared' and plan['tenantContext']['heightLimits'][0]['maxFlM']is None
sp=importlib.util.spec_from_file_location('cmp',C);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);raw=m.Raw(G);walls=m.walls(raw)
cell=[3000,2250,10740,5400,2800,10860];assert cell in walls['wall-atelier-front']
old=json.loads((here/'static-receipt.json').read_text());assert old['terminal']=='HOLD_ATELIER_COMMON_FLOOR_SOURCE_CONTEXT' and len(old['rays']['forbiddenOcclusion'])==16
assert all(.05<=x<=.95 for a in old['camera']['projection'].values()for b in a for x in b)
out={'terminal':'PASS_ATELIER_SIGN1_SOURCE_RECTANGLE_PREPARATION_ONLY','sourceNativeSHA':H(D),'sourceRawSHA':H(G),'rawGeometryParserSHA':H(C),'priorFloorHOLD':H(here/'static-receipt.json'),'signSource':src,'text':plan['facade']['signText'],'sourceFacadeNominalLetterHeightMm':420,'conceptRectHeightMm':320,'previewLetterHeightMm':200,'previewDeltaFromNominalMm':-220,'sourceNominalDoesNotFitConcept':True,'previewStyle':'unlit matte original charcoal text, no halo/installation/authorship rights claim; source signIllumination halo remains native unchanged','sourceWallCellMm':cell,'sourceWallOwner':'wall-atelier-front','signWorldBoundsM':[[-1.2,-5.46,6.58],[1.2,-5.46,6.9]],'centerWorldM':[0,-5.46,6.74],'sourceEdgeOwner':'shared reference','unknownHeightAndActualPowerRetained':True,'newCamera':old['camera'],'sourceGeometryChanged':False,'sourceDesignChanged':False,'cgOnlyGraphic':True,'corridorFloorIncluded':False,'rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False}
(here/'sign-prereg.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(out['terminal'])
