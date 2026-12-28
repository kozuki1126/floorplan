"""Independent private W5 actual readback, not public App/browser provenance."""
import json,hashlib,pathlib,zipfile,runpy,sys
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
D=P('/tmp/w5-real-source-mugi-1301-private-prereg');base=P('/tmp/offline-cg-result-mugi-current1255-w5-1301-private')
cad=P('/tmp/mugi-current1255-cad-w5-1301-private');a0=P('/tmp/offline-cg-result-mugi-current1255-w5-ordinary-1301-a0');a1=P('/tmp/offline-cg-result-mugi-current1255-w5-ordinary-1301-a1')
src='3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c';native='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b';canonical='2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7'
def J(p):return json.loads(P(p).read_text())
def supervisor(q,terminal):
 s=J(q/'supervisor.json');r=J(q/'worker/receipt.json');raw=q/'worker/offline-diagnostic.glb'
 assert s['terminal']==r['terminal']==terminal and s['sourceInventory']['sha256']==s['sourceAfter']['sha256']==src
 assert s['nativeSha']==r['nativeSha']==native and s['canonicalSha']==r['canonicalSha']==canonical and s['cadReceiptSha']==H(cad/'receipt.json')
 assert s['workerReceiptSha']==H(q/'worker/receipt.json')and s['outputSha']==r['output']['fileSha']==H(raw)
 assert not any(s[k]or r[k]for k in ('rendererAdmission','videoAdmission','packageAdmission'))
 return s,r,raw
c=J(cad/'receipt.json');assert c['terminal']=='MUGI_CURRENT1255_NATIVE_CAD_DISCOVERY_PASS_ONLY'and c['sourceInventory']['sha256']==src and c['nativeSha']==native and c['canonicalSha']==canonical and c['semanticSourceExact']and c['nativeUnchanged']and c['repeatedCadBytesExact']
for f in ['canonical.json','parsed.json','plan.svg','plan.dxf','fixtures.csv','zones.csv']:assert (cad/f).read_bytes()==(P('/tmp/mugi-current1255-cad-bl039-cg-link-1287')/f).read_bytes()
s,r,raw=supervisor(base,'MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED');w=r['w5'];assert w['outcome']=='ok'and w['calls']==1 and w['leaseIdentity']and not any(w[k]for k in ('actualAppCommittedState','browserAdmission','normalZipAdmission','packageAdmission','rendererAdmission','videoAdmission','privatePropsIncluded'))
assert w['events']==['accepted-current','lease-begin','request-fresh-enter','token-owned','create-detailed-scene','export-glb-finished','token-completed','fresh-blob-returned','library-zip-returned','same-blob-hash','private-write','lease-finished']
assert w['sidecarSHA']==H(D/'mugi-bl039-3shot.floorplan-walkthrough.json')
trace=[json.loads(x)for x in (base/'worker/trace.jsonl').read_text().splitlines()];st=[x['stage']for x in trace]
assert st.count('export:before')==st.count('export:after')==st.count('fresh-producer:raw-durable')==st.count('output:written')==1 and st.index('export:before')<st.index('export:after')<st.index('fresh-producer:raw-durable')<st.index('output:written')
assert w['freshRawSha']==w['producerBlobSha']
z=base/'worker/private-w5-diagnostic-only.zip';assert H(z)==w['archiveSha']and z.stat().st_size==w['archiveBytes'] and H(raw)==w['producerBlobSha']
oracle=P('/tmp/presentation-design-seven-20261229/verify_handoff_v4.py');assert H(oracle)=='e29106189dbabe7b648ff96cf93bcd9321841ad754fff1990f488b4fa81b925f'
o=runpy.run_path(str(oracle))['verify_zip'](z)
assert o['terminal']=='PASS_V4_ARCHIVE_INPUT_CLOSURE_ONLY_LIVE_REQUEST_NOT_ATTESTED' and o['raw']['sha256']==H(raw) and o['raw']['nativeFixtureOwners']==30 and o['raw']['nativeAssetReferences']==16 and o['raw']['externalUris']==0
with zipfile.ZipFile(z)as q:
 assert q.read('scene.cg.glb')==raw.read_bytes() and q.read('source.canonical.floorplan.json')==(cad/'canonical.json').read_bytes()
 assert json.loads(q.read('walkthrough.floorplan-walkthrough.json'))==J(D/'mugi-bl039-3shot.floorplan-walkthrough.json')
 m=json.loads(q.read('manifest.json'));assert m['source']==w['sourceLink']and m['source']['sha256']==canonical and m['plan']['id']==w['planId'] and m['plan']['frameRate']==24 and m['plan']['durationSeconds']==6 and m['plan']['shotIds']==['entry','sales','checkout-return']
 assert m['limitations']['privatePackagingProps']=='not-included'
_,ord0,raw0=supervisor(a0,'MUGI_ORDINARY_RAW_DISCOVERY_ONLY_NOT_ADMITTED');_,ord1,raw1=supervisor(a1,'MUGI_ORDINARY_RAW_DISCOVERY_ONLY_NOT_ADMITTED')
assert raw0.read_bytes()==raw1.read_bytes()==P('/tmp/offline-cg-result-mugi-current1255-bl039-ordinary-cg1287-v1/worker/offline-diagnostic.glb').read_bytes() and H(raw0)=='a6ff44d1eae316b995491d8320b09d18fafdafeeca99494d63921ad922905a1b'
assert not ord0.get('cgEvidence') and not ord1.get('cgEvidence')
assert H(raw)=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
print(json.dumps(dict(terminal='PASS_W5_REAL_NATIVE_PRIVATE_LIBRARY_ZIP_AND_ORDINARY_RAW_ONLY',sourceInventory=src,nativeSHA=native,canonicalSHA=canonical,zipSHA=H(z),freshNativeCgSHA=H(raw),ordinaryA0A1Exact=True,ordinaryRawSHA=H(raw0),headlessLeaseEvidence=w,archiveReadback=o,actualAppCommittedState=False,publicBrowserAdmission=False,normalZipAdmission=False,renderAdmission=False,videoAdmission=False,qualityAdmission=False),indent=2))
