"""Independent same-route MUGI B64 beauty-only edge/grain/mean gate; never retarget."""
import json,sys,hashlib,numpy as np
from pathlib import Path
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
FLAT={"ceiling":[410,25,550,70],"partitionWall":[450,210,550,300],"centerAisleFloor":[420,445,550,515]}
# Source ray proof: exact transitions 371,587,397,886. Last low-contrast
# boundary source window narrowed BEFORE any filter outcome, explicitly in pin.
EDGE={"leftBreadDisplayRightUpright":[365,282,380,325],"rightBreadDisplayLeftUpright":[580,282,592,325],"productionWindowRightJamb":[395,182,407,246],"replenishmentOpeningRightJamb":[883,192,892,245]}
ANCHOR={"leftBreadDisplayRightUpright":371,"rightBreadDisplayLeftUpright":587,"productionWindowRightJamb":397,"replenishmentOpeningRightJamb":886}
FORMAL_EDGES=["leftBreadDisplayRightUpright","rightBreadDisplayLeftUpright","productionWindowRightJamb"]
AMBIGUOUS_EDGE="replenishmentOpeningRightJamb"
HIGHLIGHT=[260,165,335,176]
THRESH={"madRatioMax":.8,"meanDeltaAbsMax":3,"highlightsGt250Max":.01,"edgeLocationDeltaPxMax":1,"edgeSignedGradientMagnitudeRatioMin":.8,"sourceAnchorTolerancePx":2,"glassHighlightMeanDeltaAbsMax":3}
def pixels(p):
 x=np.asarray(Image.open(p).convert('RGB'));assert x.shape==(540,960,3);return x
def stats(im):
 l=im.astype(np.float64)@np.array([.2126,.7152,.0722]);flat={};edge={}
 for k,(x0,y0,x1,y1)in FLAT.items():
  q=l[y0:y1,x0:x1];hp=q[1:-1,1:-1]-(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])/4;med=np.median(hp)
  flat[k]={"mean":float(q.mean()),"highPassRobustMAD":float(1.4826*np.median(abs(hp-med))),"highlightsGt250Fraction":float((q>250).mean())}
 for k,(x0,y0,x1,y1)in EDGE.items():
  q=np.median(l[y0:y1,x0:x1],axis=0);d=np.diff(q);i=int(np.argmax(abs(d)));edge[k]={"locationPx":x0+i,"signedGradientDN":float(d[i]),"profile":q.tolist()}
 x0,y0,x1,y1=HIGHLIGHT
 return {"flat":flat,"edge":edge,"glassHighlightMean":float(l[y0:y1,x0:x1].mean())}
def diff(x,y):
 q=np.abs(x.astype(np.int16)-y.astype(np.int16));return {"changedPixels":int(np.any(q!=0,axis=2).sum()),"maxChannelDelta":int(q.max()),"meanAbsChannelDelta":float(q.mean())}
def pins(cap,pin):
 pr=json.loads(pin.read_bytes());r=json.loads((cap/'guide-receipt.json').read_bytes());g=json.loads((cap/'guide-range.json').read_bytes())
 assert pr['terminal']=='PREREG_MUGI_B64_BEAUTY_ONLY_NO_OUTPUT_YET' and pr['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
 assert pr['captureReceiptSHA']==H(cap/'guide-receipt.json') and pr['rangeReceiptSHA']==H(cap/'guide-range.json') and pr['rawImageSHA']==H(cap/'B64.png')
 assert pr['roiSourceRaySHA']==H(pin.parent/'ROI-source-rays.json') and pr['flatROIs']==FLAT and pr['edgeROIs']==EDGE and pr['sourceAnchors']==ANCHOR and pr['formalEdges']==FORMAL_EDGES and pr['ambiguousEdgeDiagnostic']==AMBIGUOUS_EDGE and pr['glassHighlightROI']==HIGHLIGHT and pr['thresholds']==THRESH and pr['rawImageStats']==stats(pixels(cap/'B64.png'))
 assert r['sourceGLBSHA']==pr['sourceGLBSHA'] and g['sourceGLBSHA']==pr['sourceGLBSHA'] and g['terminal']=='HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE' and g['guide']['beauty']['pass']is True and g['guide']['albedo']['pass']is False
 return pr,r,g
def main():
 mode=sys.argv[1];root=Path(sys.argv[2]);cap=Path(sys.argv[3]);pin=Path(sys.argv[4]);pr,r,g=pins(cap,pin);rd=root/'ROUNDTRIP'
 rt=json.loads((rd/'roundtrip-receipt.json').read_bytes());assert rt['terminal']=='PASS_MUGI_B64_BEAUTY_PFM_TECHNICAL_RGB_CHECK_PENDING' and rt['preregSHA']==H(pin) and rt['rangeReceiptSHA']==H(cap/'guide-range.json') and rt['beautyOnly'] is True and rt['albedoAndNormalAccessed']is False
 assert rt['beauty']['independentFFmpegTopDownRGBExact'] is True and H(rd/'beauty.pfm')==rt['beauty']['PFMSHA'] and not (rd/'albedo.pfm').exists() and not (rd/'normal.pfm').exists()
 a=pixels(rd/'A0-PFM.png');direct=pixels(rd/'A0-direct-exr.png');capture=pixels(cap/'B64.png')
 assert rt['A0DirectImageSHA']==H(rd/'A0-direct-exr.png') and rt['A0PFMRoundtripImageSHA']==H(rd/'A0-PFM.png')
 route=diff(a,direct);capture_route=diff(a,capture);st=stats(a)
 anchors={k:{'sourcePx':v,'A0Px':st['edge'][k]['locationPx'],'delta':st['edge'][k]['locationPx']-v,'gating':k in FORMAL_EDGES,'pass':abs(st['edge'][k]['locationPx']-v)<=THRESH['sourceAnchorTolerancePx']}for k,v in ANCHOR.items()}
 base={'terminal':'HOLD_MUGI_B64_BEAUTY_AGX_OR_SOURCE_EDGE_ROUTE','directEXRVsPFM':route,'captureVsNewRoute':capture_route,'preregSHA':H(pin),'captureReceiptSHA':H(cap/'guide-receipt.json'),'roundtripReceiptSHA':H(rd/'roundtrip-receipt.json'),'rangeReceiptSHA':H(cap/'guide-range.json'),'A0NewRouteStats':st,'sourceAnchorAdmission':anchors,'sourceGLBSHA':pr['sourceGLBSHA'],'scope':'valid beauty-only, no guide use; prior E and current MUGI invalid guide HOLD preserved'}
 if route['changedPixels']!=0 or capture_route['maxChannelDelta']>2 or not all(anchors[k]['pass']for k in FORMAL_EDGES):print(json.dumps(base,indent=2));sys.exit(2)
 base['terminal']='PASS_MUGI_B64_BEAUTY_DIRECT_EXR_PFM_ROUTE_EXACT_RGB'
 gate=rd/'roundtrip-exact-gate.json'
 if mode=='roundtrip':
  assert not gate.exists();gate.write_text(json.dumps(base,indent=2)+'\n');print(json.dumps(base,indent=2));sys.exit(0)
 assert mode=='compare' and json.loads(gate.read_text())==base
 q=root/'DENOISED';br=json.loads((q/'roundtrip-receipt.json').read_bytes());oidn=json.loads((root/'oidn-beauty-only-receipt.json').read_bytes())
 assert br['terminal']=='PASS_MUGI_B64_BEAUTY_OIDN_DISPLAY_TECHNICAL_RGB_AUDIT_PENDING' and br['preregSHA']==H(pin) and br['A0GateSHA']==H(gate)
 assert oidn['terminal']=='PASS_OFFICIAL_MUGI_B64_BEAUTY_ONLY_OIDN_FLOAT_OUTPUT_ONLY' and oidn['outputSHA']==H(root/'B-beauty-only-oidn.pfm') and oidn['beautyOnly']is True and oidn['albedoAndNormalAccessed']is False and br['denoisedPFMSHA']==oidn['outputSHA']
 assert br['BImageSHA']==H(q/'B-OIDN.png') and br['A1ImageSHA']==H(q/'A1-raw-replay.png')
 b=pixels(q/'B-OIDN.png');a1=pixels(q/'A1-raw-replay.png');rep=diff(a,a1)
 if rep['changedPixels']!=0:base['terminal']='HOLD_MUGI_B64_BEAUTY_A1_RAW_REPLAY';base['A1RawReplay']=rep;print(json.dumps(base,indent=2));sys.exit(2)
 z=stats(b);flat={};edge={}
 for k,v in st['flat'].items():
  w=z['flat'][k];ratio=None if v['highPassRobustMAD']<=0 else w['highPassRobustMAD']/v['highPassRobustMAD'];md=w['mean']-v['mean'];flat[k]={'A0':v,'B':w,'MADRatio':ratio,'meanDelta':md,'pass':ratio is not None and ratio<=THRESH['madRatioMax'] and abs(md)<=THRESH['meanDeltaAbsMax'] and w['highlightsGt250Fraction']<THRESH['highlightsGt250Max']}
 for k,v in st['edge'].items():
  w=z['edge'][k];ratio=None if v['signedGradientDN']==0 else abs(w['signedGradientDN']/v['signedGradientDN']);delta=w['locationPx']-v['locationPx'];edge[k]={'A0':v,'B':w,'gradientRatio':ratio,'locationDelta':delta,'gating':k in FORMAL_EDGES,'pass':ratio is not None and ratio>=THRESH['edgeSignedGradientMagnitudeRatioMin'] and abs(delta)<=THRESH['edgeLocationDeltaPxMax'] and w['signedGradientDN']*v['signedGradientDN']>0}
 md=z['glassHighlightMean']-st['glassHighlightMean'];h={'A0Mean':st['glassHighlightMean'],'BMean':z['glassHighlightMean'],'meanDelta':md,'pass':abs(md)<=THRESH['glassHighlightMeanDeltaAbsMax']}
 passed=all(v['pass']for v in list(flat.values())+[edge[k]for k in FORMAL_EDGES]+[h])
 base.update({'terminal':'PASS_MUGI_B64_BEAUTY_ONLY_GRAIN_DIAGNOSTIC_ONLY'if passed else'HOLD_MUGI_B64_BEAUTY_ONLY_NOISE_OR_EDGE','A1RawReplay':rep,'flat':flat,'edge':edge,'glassHighlight':h,'ambiguousEdgeDiagnostic':'fourth weak source edge metrics recorded but not a formal location/gradient gate; fixed before any output','visualReview':'PENDING; never AAA or guide validity'})
 print(json.dumps(base,indent=2));sys.exit(0 if passed else 2)
if __name__=='__main__':main()
