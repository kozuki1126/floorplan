"""Current1255 private actual MUGI raw same-view sales diagnostic. All old historical gates preserved as historical source witnesses; fresh current raw lineage independently pinned."""
import pathlib,hashlib,ast,os
P=pathlib.Path;HERE2=P(__file__).resolve().parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
old=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/MUGI-xfx-presentation-prereg/studio.py')
ext=P('/tmp/mugi-industry-audit-1255-source/extension.py')
assert H(old)=='c0a48c87f5c057e46c5101249785ce06d22c3b3d3fe0486100c761cb6583154b' and H(ext)=='da0b729a2b861ca8b5e9cb02b145a8efc56b6f22a5baf7c534d94511aa838f9e'
oldRaw='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
newRaw='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a'
s=old.read_text()
def rep(src,a,b):
 assert src.count(a)==1,a
 return src.replace(a,b)
s=rep(s,"H(glb)=='"+oldRaw+"'","H(glb)=='"+newRaw+"'")
# The old public source/CAD and old raw receipt remain pinned to the historical raw, never presented as current validation.
s=rep(s,"term['candidatePassiveSHA']==H(glb)","term['candidatePassiveSHA']=='"+oldRaw+"'")
s=rep(s,"r['glbSha256']==H(glb)","r['glbSha256']=='"+oldRaw+"'")
marker="assert original_receipt['header']['resolution']"
ix=s.index(marker)
s=s[:ix]+'''# Separate exact current1255 CAD/raw comparator and full graph/decoded image diagnostics.
currentCad=pathlib.Path('/tmp/mugi-current1255-cad-v1/receipt.json')
currentRaw=pathlib.Path('/tmp/offline-cg-result-mugi-current1255-v1/supervisor.json')
currentGraph=pathlib.Path('/tmp/mugi-current1255-independent-raw-compare-v2.json')
currentImage=pathlib.Path('/tmp/mugi-current1255-image-source-comparison-v1.json')
assert H(currentCad)=='958c1d12e280e57dff78a02d0e47ba76fca69997655a6981e96d94c872a0752e' and H(currentRaw)=='a17bf7ac5abd4e43bef87436d77df97f831341e3e7dc98feade77a48d6d7302a'
assert H(currentGraph)=='6ad1ecb2a3eb30b4708518e5a2d0d1192167d642a7417f47d1426fc7269bc185' and H(currentImage)=='9d3a210cb6249156ceb03c2ef697174e8c114f7bbc1daa3c4b5c1be7578bd8ad'
cc,cr,cg,ci=[json.loads(p.read_text())for p in [currentCad,currentRaw,currentGraph,currentImage]]
assert cc['terminal']=='MUGI_CURRENT1255_NATIVE_CAD_DISCOVERY_PASS_ONLY' and cc['nativeSha']==H(project) and cc['semanticSourceExact'] and cc['criticalStorageParseDiff']==[]
assert cr['terminal']=='MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and cr['nativeSha']==H(project) and cr['canonicalSha']==cc['canonicalSha'] and cr['outputSha']==H(glb) and cr['sourceInventory']==cc['sourceInventory']
assert cg['terminal']=='PASS_MUGI_CURRENT1255_INDEPENDENT_FIXTURE_ARCHITECTURE_ONLY_V2' and cg['currentSHA']==H(glb) and cg['fixturePassCount']==29 and cg['architectureTerminal']=='PASS_830_ARCHITECTURE_ONLY'
assert ci['currentSHA']==H(glb) and ci['decodedImageExactCount']==14 and ci['nonImageChangedViewIds']==[] and len(ci['imageRows'])==16
assert all(ci['graphFieldExact'][k] for k in ('nodes','meshes','images','textures','samplers','materials','accessors'))
assert [(q['bufferView'],q['changedComponents'],q['maxDN'])for q in ci['imageRows']if q['changedComponents']]==[(3835,58278,2),(3840,28,1)]
''' +s[ix:]
x=ext.read_text()
x=rep(x,"source=json.loads((HERE2/'static.json').read_text())","source=json.loads(pathlib.Path('/tmp/mugi-industry-audit-1255-source/static.json').read_text())")
# static source references old raw asset source (explicit) and new comparison established above.
x=rep(x,"source['sourceFrozenActualCGSHA']==H(glb)","source['sourceFrozenActualCGSHA']=='"+oldRaw+"'")
x=rep(x,"results={k:camera_probe(k,v)for k,v in source['poses'].items()}","results={'sales':camera_probe('sales',source['poses']['sales'])}")
x=rep(x,"H(HERE2/'static.json')","H(pathlib.Path('/tmp/mugi-industry-audit-1255-source/static.json'))")
x=rep(x,"'historicalRawSourceNotFreshCurrentAppExport':True","'current1255PrivateOfflineRaw':True,'publicBrowserEquivalent':False,'historicalGeometryMaterialGraphPass':True,'historicalDecodedImageExact14of16':True,'currentImageProofSHA':H(currentImage),'historicalImageByteEqualityNotClaimed':True")
x=rep(x,"/tmp/mugi-industry-audit-1255-probe-actual/source-preflight.json","/tmp/mugi-current1255-sales-probe-actual/source-preflight.json")
x=rep(x,"assert os.environ['MUGI_AUDIT_PROBE_SHA']==H(old)==H(out/'source-preflight.json') and selected and len(set(selected))==len(selected)and all(k in G['readyShots']for k in selected)","assert os.environ['MUGI_AUDIT_PROBE_SHA']==H(old)==H(out/'source-preflight.json') and selected==['sales']and G['readyShots']==['sales']")
marker="for arm in ['A0','B','A1']:";assert s.count(marker)==1;s=s[:s.index(marker)]+x
ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old),'HERE2':HERE2})
