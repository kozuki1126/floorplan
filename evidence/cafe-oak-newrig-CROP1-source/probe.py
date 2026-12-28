"""Exact existing dining source setup; root-only no-render preflight on fixed native virtual border, no pixel interpolation."""
import ast,hashlib,json,pathlib,os,sys,importlib.util,math
import numpy as np
P=pathlib.Path('/tmp/cafe-oak-newrig-REVAL1-source');H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
OR=pathlib.Path('/tmp/cafe-p0-dining-128spp-source/render-dining-128spp.py')
pins=json.loads((P/'source-pins.json').read_text())['fixedFiles'];assert all(H(k)==v for k,v in pins.items())
Q='/tmp/cafe-p0-dining-128spp-actual/receipt.json';RV='/tmp/cafe-p0-dining-128spp-actual-review.json'
assert H(Q)=='44531477e6bc8140cf78c909ad56d52bec1e192effcc2d52c7019d048f0d59cb' and H(RV)=='6be549ed836b20e4a7fe2da08be802613234ec9c00e8257aeeec529ce4b9919c'
assert H('/tmp/cafe-oak-newrig-REVAL1-probe-actual/source-mask-receipt.json')=='5f9693a7ff0c4369a804c640240f316860fb7fbeb41fcc31e1348ca938f562ea' and H('/tmp/cafe-oak-newrig-REVAL1-probe-actual/frozen-newrig-source-masks.npz')=='190755756e7f3c2e8fa8402ae0c510ac36733b3dbd84580b89b5f24e79c68718'
prior=json.loads(pathlib.Path(Q).read_text());review=json.loads(pathlib.Path(RV).read_text())
assert prior['terminal']=='PASS_DINING_128SPP_LOCAL_CG_WARM_LIGHT_REFERENCE_ONLY' and prior['decodedCC1Exact'] and prior['localAudit']['allLocalPass'] and [z['tag']for z in prior['frames']]==['C','B','C1'] and review['terminal'].startswith('PASS_')
R=pathlib.Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg');F=pathlib.Path('/tmp/cafe-oak-FOH-FIGURE1-prereg')
def mod(n,p):
 sp=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
sys.path.insert(0,str(F));import atlas
c=mod('old_phase_candidate',R/'candidate.py');ff=mod('old_figure_candidate',F/'candidate.py')
# reuse literal, already pinned source point evaluator; no PIL, no renderer or prior candidate image
s=(F/'static.py').read_text();env={'np':np,'rows':atlas.rows,'seeds':atlas.seeds,'gain':atlas.gain}
exec(compile(s[s.index('def pointfield('):s.index('sy,sx=np.where(t);xw=')],str(F/'static.py'),'exec'),env)
pointfield=env['pointfield'];L=np.array([.2126,.7152,.0722]);W=1280;HH=200;VIRTUAL=(2560,1440);CROP=(640,1240,1920,1440)
def preflight(scene,native,added,base,tree,e,direction,outdir,guard,prior,out,k,old,kp,dp,proxy_record):
 assert not any(z['tag']for z in out['frames']);guard(12,4);assert out['settings']==prior['settings'] and out['diningProxies']==prior['diningProxies'] and out['fixedSourceMasks']==prior['fixedSourceMasks']
 imported=native+added;before=c.snapshot(imported);geo=c.shape(imported);digest=base.digest(imported)
 floor=next(o for o in native if o.name=='Shell_Floor');assert floor.material_slots[0].material.name=='Material_0';mat=floor.material_slots[0].material;nt=mat.node_tree
 # Original adapters each enforce exact owner, old native graph links and source image bytes.
 a=c.attach(scene,imported);b=ff.attach(scene,imported,c);ev=[a[-1],b[-1]];assert c.shape(imported)==geo and base.digest(imported)!=digest
 ff.detach(imported,b,c);c.detach(imported,a);assert c.shape(imported)==geo and c.snapshot(imported)==before and base.digest(imported)==digest;guard(12,4)
 roles=np.zeros((HH,W),'u1');points=np.zeros((HH,W,2),dtype='<f8')
 for y in range(HH):
  for x in range(W):
   # Exact virtual pixel center mapped in prior camera's normalized coordinate system. No pixel-image resampling.
   p,n,i,d=tree[0].ray_cast(e,direction((CROP[0]+x+.5)/4-.5,(CROP[1]+y+.5)/4-.5).normalized(),100)
   if i is None or tree[2][i]!='Shell_Floor':continue
   if n.z<=.99:roles[y,x]=4;continue
   points[y,x]=p.x+4.5,p.y+5.75
   roles[y,x]=1 if p.y<2.5 and 0<=math.floor((p.y+5.75)/.15)<55 else 2
 t=roles==1;kit=roles==2;dx=np.linalg.norm(np.diff(points,axis=1),axis=2);dy=np.linalg.norm(np.diff(points,axis=0),axis=2)
 # Require both adjacent same owner samples in each axis and pitch ≤10.5mm.
 ok=np.zeros_like(t);ok[1:-1,1:-1]=t[1:-1,1:-1]&t[:-2,1:-1]&t[2:,1:-1]&t[1:-1,:-2]&t[1:-1,2:]&(dx[1:-1,:-1]<=.0105)&(dx[1:-1,1:]<=.0105)&(dy[:-1,1:-1]<=.0105)&(dy[1:,1:-1]<=.0105)
 sy,sx=np.where(ok);xw=points[sy,sx,0];yw=points[sy,sx,1]
 fields={'roles':roles,'eligible':ok.astype('u1'),'worldXY':points};groups=[]
 def fill(name,sel):
  z=np.zeros_like(roles);z[sy[sel],sx[sel]]=1;fields[name]=z;return int(z.sum())
 if len(sy):
  at=np.concatenate(list(atlas.chunks()))[:,:,:3];fx=xw/.005-.5;fy=yw/.005-.5;ix=np.floor(fx).astype(int);iy=np.floor(fy).astype(int);tx=fx-ix;ty=fy-iy
  def sample(dx,dy):return at[np.clip(iy+dy,0,1649),np.clip(ix+dx,0,1799)]
  bil=(1-ty[:,None])*((1-tx[:,None])*sample(0,0)+tx[:,None]*sample(1,0))+ty[:,None]*((1-tx[:,None])*sample(0,1)+tx[:,None]*sample(1,1));v=bil@L;fill('bright',v>=1.06);fill('dark',v<=.94)
  _,gr,ids,uu,vv=pointfield(np.clip(xw,.000001,8.999999),np.clip(yw,.000001,8.249999));inside=(uu>=.020)&(uu<=1.780)&(vv>=.010)&(vv<=.140)
  for row,board in np.unique(ids,axis=0):
   z=(ids[:,0]==row)&(ids[:,1]==board)&inside;hi=z&(gr>=.45);lo=z&(gr<=-.45)
   if hi.sum()>=40 and lo.sum()>=40:
    j=len(groups);groups.append({'row':int(row),'board':int(board),'highPixels':fill(f'{j}-high',hi),'lowPixels':fill(f'{j}-low',lo)})
  row=ids[:,0];u=(xw/1.8*512)%512;r=[atlas.rows[int(i)]for i in row];old=np.array([i['originalSeamPx']for i in r]);new=np.array([i['targetSeamPx']for i in r]);o=np.minimum((u-old)%512,(old-u)%512);n=np.minimum((u-new)%512,(new-u)%512)
  rb=c.Q['fixedSourceRayBands'];rr=yw/.15;rp=np.minimum(rr-np.floor(rr),1-(rr-np.floor(rr)))*512/12;sel=rp>=rb['rowMarginTexels'];mn=rb['neighborInnerRadiusTexels'];mx=rb['neighborOuterRadiusTexels'];j=rb['shortJointRadiusTexels']
  for k,v in [('oldJoint',sel&(o<=j)&(n>mx)),('newJoint',sel&(n<=j)&(o>mx)),('oldNeighbor',sel&(o>=mn)&(o<=mx)&(n>mx)),('newNeighbor',sel&(n>=mn)&(n<=mx)&(o>mx))]:fill(k,v)
 counts={k:int(v.sum())for k,v in fields.items()if k not in ('roles','worldXY')};gates={'sourceAttachDetachExact':True,'eligibleFOH':int(ok.sum())>=2000,'brightDark':all(counts.get(k,0)>=1000 for k in ('bright','dark')),'withinBoard':len(groups)>=8,'jointBands':all(counts.get(k,0)>=100 for k in ('oldJoint','newJoint','oldNeighbor','newNeighbor'))}
 dest=outdir/'frozen-crop-source-masks.npz';np.savez_compressed(dest,**fields)
 r={'terminal':'PASS_REVAL_CROP1_SOURCE_MASKS_ONLY'if all(gates.values())else'HOLD_REVAL_CROP1_SOURCE_SUPPORT','virtualRaster':list(VIRTUAL),'cropTopOriginXYXY':list(CROP),'nativeCropResolution':[W,HH],'gates':gates,'counts':counts,'roleCounts':{'FOH':int(t.sum()),'kitchenFloor':int(kit.sum()),'sideBottom':int((roles==4).sum())},'kitchenVisualControl':bool(kit.sum()>=200),'groups':groups,'maskSHA':H(dest),'fieldSHA':{k:hashlib.sha256(v.tobytes()).hexdigest()for k,v in fields.items()},'sourceGeometrySHA':geo,'sourceFingerprint':digest,'candidateEvidence':ev,'priorCurrentReceiptSHA':H(Q),'priorCurrentReviewSHA':H(RV),'scope':'actual source native virtual border crop first-hit and attach/detach only, NO RENDERS; source support failure stops render; not full image/video, no visual kitchen/room if outside crop'}
 (outdir/'source-mask-receipt.json').write_text(json.dumps(r,indent=2)+'\n');out['terminal']=r['terminal'];return all(gates.values())
s=OR.read_text();i=s.index('  # No new A0:');j=s.index(' except Exception as err:',i)
s=s[:i]+'''  added=add_refs(native);tree=static.tree(meshes+added,base);need(tree[3]==201718 and mask(tree)==masks,'actual preflight exact prior role masks')
  dp=[dining_proxy(scene,row)for row in side['presentation']['newOptionalDiningProxies']];bpy.context.view_layer.update();dpr=[proxy_record(z)for z in dp];need(dpr==prior32['diningProxies'],'same current source four dining proxies');out['diningProxies']=dpr
  PREFLIGHT(scene,native,added,base,tree,e,direction,a.out,guard,PRIOR,out,k,old,kp,dp,proxy_record)
'''+s[j:]
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__file__':str(OR),'__name__':'__main__','PREFLIGHT':preflight,'PRIOR':prior})
