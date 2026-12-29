"""B2 original right2 source, actual imported static camera/owner proof only; no Blender render."""
import ast,pathlib,hashlib,shutil
P=pathlib.Path
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=40*1024**2,'B2 static CPU1 pre-import budget'
raw=P('/tmp/atelier-right2-successor-v1/q2-static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='fed612b69c438161d0b5504d520dd66157f2360e'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<prior-q2-static-only>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<q2-static-wrapper>','exec'),ns)
s=ns['s'];t=ns['t'].split("  priorScoped=json.loads(read(P('/tmp/atelier-right2-successor-v1/static-actual.json')")[0]
assert 'bpy.ops.render.render' not in s+t
t+=r'''  R=P('/tmp/atelier-right2-successor-v1')
  bplan=gitread(R/'b2-browse-plan.json','ba97d8edd517cb147535992e295b6f4aa517e883')
  need(bplan['terminal']=='PASS_B2_BALANCED_GALLERY_SOURCE_GEOMETRY_CLOTH_ONLY_OCCLUSION_ONLY'and bplan['sourceTriangles']==71516 and bplan['SAFELEFTNotIncluded'] and bplan['sourceSweep']['sampleCount']==271 and len(bplan['diagnosticFrames'])==10 and len(bplan['productionFrames'])==60,'exact distinct B2 source plan')
  b1log=read(R/'b1-browse-static-actual.log','7ece3a03d702d2218b5cabfb1fa30a8b0d86a9329b75938f5378d226c629ffe9');b1text=b1log.decode().split('B1_BROWSE_STATIC_JSON:',1)[1];b1,n1=json.JSONDecoder().raw_decode(b1text);need(H(b1text[:n1].encode())=='a22436e83c450e4f5308327d77999c400b904b6e4f6080d623cea6492a46900c'and b1['terminal']=='HOLD_B1_ORIGINAL_RIGHT2_ACTUAL_STATIC'and b1['bodyPass']and b1['productionProjectionPass']and not b1['diagnosticPass']and not b1['diagnostic'][3]['gridPass']and b1['diagnostic'][3]['gridCounts']['left1Rack']==0 and b1['diagnostic'][3]['denseCounts']['left1Rack']==293,'preserve original exact B1 actual HOLD')
  pstatic=json.loads(read(R/'static-actual.json','f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1'))
  need(pstatic['widePass']and pstatic['selectedCheckout']is None and all(not x['passed']for x in pstatic['checkoutCandidates']),'prior W1 and Q0/Q1 scoped status intact')
  wc=json.loads(read(P('/tmp/atelier-right2-successor-w1-v1-actual/receipt.json'),'4a324b8d92280e3262e78fe1ff24f84e6ec209bc94c72547db96b56a46c97d87'))
  qc=json.loads(read(P('/tmp/atelier-right2-successor-q2-v1-preview-actual/receipt.json'),'e56840253ef2cbe97bd2d4b2e045122bdc14f975d23c27b1bed093ddf3c6fb73'))
  need(wc['sourceTriangleCount']==qc['sourceTriangles']==71516 and len(wc['frames'])==8 and len(qc['frames'])==1 and not wc['checkoutIncluded']and not qc['videoAdmission'],'separate existing W1 and Q2 actual evidence')
  need(full[3]==71516 and not any(('SAFELEFT'in o.name.upper()or 'KNIT'in o.name.upper()or o.name.startswith('CG_ONLY_ATELIER_IDENTITY_'))for o in scene.objects),'original source, no later experiments')
  id1='fx-atelier-left1';id2='fx-atelier-left2';names1=['CG_ONLY_ATELIER_LEFT1_GARMENT_'+str(i)+'_cloth'for i in range(1,5)];names2=['CG_ONLY_ATELIER_GARMENT_'+str(i)+'_cloth'for i in range(1,5)]
  groupsObj['left1Rack']=[o for o in meshes if src.owner(o)[0]==id1];groupsObj['left2Rack']=[o for o in meshes if src.owner(o)[0]==id2]
  need(all(groupsObj[k] for k in ('left1Rack','left2Rack')),'native rack meshes exact')
  for n in names1+names2:
   groupsObj[n]=[o for o in allMeshes if src.owner(o)[0]==n];need(len(groupsObj[n])==1,'exact each cloth owner '+n)
  pnames=['left1Rack','left2Rack']+names1+names2
  def pos(t):
   u=min(1.,max(0.,t/2.25));q=u*u*(3-2*u);w=[a+(b-a)*q for a,b in zip(bplan['start'],bplan['end'])];return dict(timeSeconds=t,position=w,aim=bplan['aim'],lens=28,eyeFLm=1.62)
  body=[]
  for i in range(271):
   v=pos(i/120);ph=physical(v);ph['timeSeconds']=i/120;body.append(ph)
  bodyPass=all(x['passed']for x in body)
  prod=[]
  for i,v in enumerate(bplan['productionFrames']):
   need(abs(v['timeSeconds']-i/24)<=1e-10 and v['position']==pos(i/24)['position']and v['aim']==bplan['aim']and v['lens']==28,'exact true24fps source pose')
   camera_pose(v,640,360);pr=projection(pnames);ok=all(x['minEdgeMarginPx']>=12 for x in pr.values())
   prod.append(dict(frame=i,pose=v,projection=pr,passed=ok))
  prodPass=all(x['passed']for x in prod)
  def counts(c):
   return dict(left1Rack=c.get(id1,0),left2Rack=c.get(id2,0),left1Cloth=sum(c.get(n,0)for n in names1),left2Cloth=sum(c.get(n,0)for n in names2),perGarment={n:c.get(n,0)for n in names1+names2},floor=c.get('Shell_Floor',0),wall=sum(v for k,v in c.items()if k.startswith('wall-atelier-')),unknown=c.get('__UNKNOWN__',0),outerGlass=sum(c.get(k,0)for k in ('opening-atelier-left-glass','opening-atelier-right-glass')))
  wide=[];masks=[]
  for i,f0 in enumerate(bplan['diagnosticFrames']):
   v=f0['pose'];need(v['timeSeconds']==i/4 and v['position']==pos(i/4)['position']and v['lens']==28 and v['aim']==bplan['aim'],'exact 4fps diagnostic source pose')
   _,gc,gh=grids(v);_,dc,m=dense(v,320,180);g=counts(gc);d=counts(dc);proj=projection(pnames)
   cg=(g['left1Cloth']>=4 and g['left2Cloth']>=6 and g['left1Rack']>=1 and g['left2Rack']>=1 and g['floor']>=30 and g['wall']>=30 and g['unknown']==g['outerGlass']==0)
   dg=(d['left1Cloth']>=700 and d['left2Cloth']>=1200 and d['left1Rack']>=60 and d['left2Rack']>=60 and d['floor']>=1000 and d['wall']>=1000 and d['unknown']==d['outerGlass']==0 and all(x>=60 for x in d['perGarment'].values())and min(d['left1Cloth'],d['left2Cloth'])/max(1,d['left1Cloth'],d['left2Cloth'])>=.65)
   pp=all(x['minEdgeMarginPx']>=12 for x in proj.values())
   masks.append(m.copy());wide.append(dict(frame=i,pose=v,gridCounts=g,denseCounts=d,gridRoleCounts=gc,gridHits=gh,denseRoleCounts=dc,projection=proj,gridPass=bool(cg),denseBalanceRatio=min(d['left1Cloth'],d['left2Cloth'])/max(1,d['left1Cloth'],d['left2Cloth']),densePass=bool(dg),projectionPass=bool(pp),ownerDigest=H(m.tobytes()),quaternion=list(cam.rotation_quaternion)))
  allPass=bool(bodyPass and prodPass and all(x['gridPass']and x['densePass']and x['projectionPass']for x in wide))
  invariant=activecheck();need(invariant['sourceImagesExact']and len(invariant['allImageRows']['rows'])==39 and len(invariant['allImageRows']['materialImageLinks'])==55 and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'source owner and image exact after B2 static')
  import io,base64
  bio=io.BytesIO();np.savez_compressed(bio,owner=np.stack(masks),roles=np.array(sorted(lookup,key=lookup.get)))
  result2=dict(terminal='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY'if allPass else 'HOLD_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC',prereg='e1b73741837be7d5b010892ee525180129a98d89',sourcePlan='ba97d8edd517cb147535992e295b6f4aa517e883',sourceCurrent='afe896e7e6b154d3453caebaf28bf918136d91ee',triangles=full[3],priorW1Actual='85ebc6942d8b1bb96056e1aa505aa852ea3829c2',priorQ2Actual='44e597d70d2666b78019f791fecbec6c2b270d24',priorQ0Q1HoldsPreserved=True,priorB1HOLD='6f3f9f4dfe683244ea6360b2588dcc889ef0d9ae',bodyPass=bodyPass,productionProjectionPass=prodPass,diagnosticPass=all(x['gridPass']and x['densePass']and x['projectionPass']for x in wide),continuous=body,productionProjection=prod,diagnostic=wide,maskSHA256=H(bio.getvalue()),maskBase64=base64.b64encode(bio.getvalue()).decode(),sourceInvariant=invariant,sourceScope='B2 balanced central-right gallery browsing only; separate W1 and Q2 context shots, no continuous multi-shot traversal',actualStatic=True,actualRender=False,actualVideo=False,productionRender=False,qualityAdmission=False,nativeMutation=False,physicalSupportAdmission=False,exteriorAdmission=False)
  print('B2_BROWSE_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))
 except Exception as e:
  import traceback
  print('B2_BROWSE_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC',failure=str(e),traceback=traceback.format_exc())))
  return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
assert 'bpy.ops.render.render' not in s+t
exec(compile(s+t,'<b2-source-actual-static-only>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
