"""Blender 4.3.2 source-only BL047 component. No self-standing/admission."""
import argparse,hashlib,json,sys,zipfile
from pathlib import Path
import bpy
p=argparse.ArgumentParser();p.add_argument('--archive',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
assert bpy.app.version_string=='4.3.2'
assert sha(a.archive.read_bytes())=='02f20e37758a85a13394b4976e110703aefc119ca189f685d0b744500cdd8543'
z=zipfile.ZipFile(a.archive)
raw=z.read('generate_kz.py');assert sha(raw)=='d5269786c9f3026cbb77021ac27e91e983b16e5d2e1cac5f5dad7d530818aec6'
s=raw.decode();old_manifest=z.read('61-651-3-1.json');assert sha(old_manifest)=='2603dafde2b51f34bca1c907e45e3e229532591e7eb7b038a8bbf703962eaa77'
a.out.mkdir(parents=True,exist_ok=False)
m=json.loads(old_manifest);m.update(assetId='storeexpress-61-651-4-1-black-net-double-linked-reference',model='61-651-4-1',shapeKey='gondola-double-net-linked-non-self-standing-reference',nominalMm=[900,876,1200],placementMode='linked-component-reference',supportSurface=False)
m['fidelity']={'appearance':'Non-self-standing linked side proxy (distal post only, source body shared post excluded), source-derived existing net and 2 stages fixed: NO exact claw/clip/pin/attachment/load/stability/install proof.'}
m['sourceFacts'].update(catalogUrl='https://www.store-express.com/shop/g/g61-651-4-1/',catalogReferencePriceExTaxYen=20380,catalogReferencePriceAsOf='2026-12-26 JST',priceScope='official seller tax-exclusive listed reference only; tax-inclusive display 22418; shipping/install/quote excluded',catalogW900D876H=1200,sourceDrawing='https://www.store-express.com/img/goods/D2/61-651-4_d2.jpg',sourceUprightDrawing='https://www.store-express.com/img/goods/D1/61-651-4_d1.jpg',referencePhoto='https://www.store-express.com/img/goods/9/61-651-4_main.jpg (W1200 family photo; no exact W900 photo claim)',componentSchematic='https://www.store-express.com/img/goods/D10/renketu.jpg',assemblyManual='https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf pp3-4',sourceOnlyNominalLinkedWidthMm=900,sourceParentBody='61-651-3-1',sourceStandaloneAllowed=False,proxyBoundsMm=[899.8,876,1200],proxyLocalXMin=-436.8,proxyLocalXMax=463,sourceInterfaceLocalX=-437,nominalRelativeTranslationMm=[900,0,0],actualJointEngagementMm=None,actualPinGeometry=None,actualClawGeometry=None,actualAssemblyEnvelopeMm=None,nominalPairArithmeticMm=[1826,876,1200],approximation='Same old source proxy section/material/stages/open grid. Shared post/leg/2 feet removed on minus-X side. No claim of real anchoring or clip/fastener/slot geometry; source nominal increment 900 differs measured proxy width899.8. Original raw kept exact.')
m['sourceFacts'].pop('catalogW926D876H',None)
m['sourceFacts'].pop('assemblySecondary',None)
m['originalSourceArchiveSha256']=sha(a.archive.read_bytes());m['sourceOriginalGeneratorSha256']=sha(raw)
def once(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new,1)
once("target=m['nominalMm'];tol=.05","target=m['sourceFacts']['proxyBoundsMm'];tol=.05")
once("'placementMode':'floor','supportSurface':False,'manufacturerEndorsement':False,'state':'Static double sided open net storefront fixture; included stages only, no accessory shelf or support/load/installation claim'","'placementMode':'linked-component-reference','supportSurface':False,'manufacturerEndorsement':False,'standaloneAllowed':False,'sourceNominalMm':[900,876,1200],'nominalInterfaceLocalXMm':-437,'parentBodySku':'61-651-3-1','nominalRelativeTranslationMm':[900,0,0],'state':'Non-self-standing linked-side proxy; no actual attachment, load, installation, demand or registration proof'")
once("for x in(-450,450):","for x in(450,):")
once("[-463,-438,0]","[-436.8,-438,0]")
once("'No manufacturer visual endorsement, real assembly/anchoring/load or safety certification','No app integration'","'Non-self-standing linked component; parent body required; no confirmed joint engagement/attachment/assembly/anchor/load/stability or safety certification','No app integration or demand fulfillment'")
once("'targetMm':target,","'targetMm':target,'sourceNominalMm':m['nominalMm'],'nominalIsNotProxyAABB':True,")
(a.out/'component-manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n');(a.out/'generate_linked_derived.py').write_text(s)
sys.argv=['blender','--','--manifest',str(a.out/'component-manifest.json'),'--out',str(a.out)]
# Frozen original generator, only explicit source transforms above.
exec(compile(s,'generate_linked_derived.py','exec'),{'__name__':'__main__'})
