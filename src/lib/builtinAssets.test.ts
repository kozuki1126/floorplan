import { describe, expect, it } from 'vitest';
import { Box3, FrontSide, Group, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { builtinAssetForPreset, getBuiltinAssetBlob, isBuiltinAssetStorageKey, builtinManifestForPreset } from './builtinAssets';
import { getAssetBlob, putAssetBlob, deleteAssetBlob } from './assetStore';
import { authenticateVerifiedNativeAsset } from './verifiedImportRegistry';

describe('immutable offline original model catalogue',()=>{
  it.each([['maruzen-mgtx126f-backguard1000','near'],['maruzen-mgtx126f-backguard1000','far'],['panasonic-sar-es120fu-open-glass','near'],['panasonic-sar-es120fu-open-glass','far'],['hoshizaki-rft120mtcj-handle476','near'],['hoshizaki-rft120mtcj-handle476','far'],['combiwith-bkw62k-open-reference','near'],['combiwith-bkw62k-open-reference','far'],['daikin-f40ztep-w-indoor-closed','near'],['daikin-f40ztep-w-indoor-closed','far'],['daikin-byfp56d-visible8','near'],['daikin-byfp56d-visible8','far'],['chiyoda-epd0945c-m-closed','near'],['chiyoda-epd0945c-m-closed','far'],['okamura-6h75lg-za75-single1240','near'],['okamura-6h75lg-za75-single1240','far'],['ikea-metod-h80-5-open-drawers','near'],['ikea-metod-h80-5-open-drawers','far'],['hoshizaki-ft90snj-handle626','near'],['hoshizaki-ft90snj-handle626','far'],['maruzen-bw126-bg950','near'],['maruzen-bw126-bg950','far'],['tanico-tre3s120-bg1000','near'],['tanico-tre3s120-bg1000','far'],['ikea-vedbo-10417456-white','near'],['ikea-vedbo-10417456-white','far'],['sdrs-agvg390x-handle4745','near'],['sdrs-agvg390x-handle4745','far'],['zap-a25706-single-mesh-925515','near'],['zap-a25706-single-mesh-925515','far'],['rakudana-fos-900-470-1500-single-2shelf','near'],['rakudana-fos-900-470-1500-single-2shelf','far'],['fujimak-frbc121eb-closed','near'],['fujimak-frbc121eb-closed','far'],['maruzen-bsm1-126r-bg950','near'],['maruzen-bsm1-126r-bg950','far'],['maruzen-mehx-t126-closed632','near'],['maruzen-mehx-t126-closed632','far'],['storeexpress-61-753-26-4-black-wire-maxdepth','near'],['storeexpress-61-753-26-4-black-wire-maxdepth','far'],['jcm-jcmc310-closed','near'],['jcm-jcmc310-closed','far'],['yamazaki-cl513000xmb-closed','near'],['yamazaki-cl513000xmb-closed','far'],['storeexpress-61-778-61-2-black-net-basket-three-tier','near'],['storeexpress-61-778-61-2-black-net-basket-three-tier','far'],['ikea-kallax-20351884-white-upright','near'],['ikea-kallax-20351884-white-upright','far'],['ikea-billy-80-202','near'],['ikea-billy-80-202','far'],['cimbali-mod2-empty-hopper','near'],['cimbali-mod2-empty-hopper','far'],['cimbali-m26dt2cptts-handle600','near'],['cimbali-m26dt2cptts-handle600','far'],['maruzen-ssc05msd-fixed740625715','near'],['maruzen-ssc05msd-fixed740625715','far'],['toshibatec-ssu1-156-20deg','near'],['toshibatec-ssu1-156-20deg','far'],['toshibatec-qt30h-12-black-18deg','near'],['toshibatec-qt30h-12-black-18deg','far'],['toshibatec-qt300-15-white-max419','near'],['toshibatec-qt300-15-white-max419','far'],['panasonic-xfx450denle9','near'],['panasonic-xfx450denle9','far'],['maruzen-mshc30se-ramp-reference','near'],['maruzen-mshc30se-ramp-reference','far'],['teraoka-webspeeza-sl-s','near'],['teraoka-webspeeza-sl-s','far'],['fujitsu-as-x404r2','near'],['fujitsu-as-x404r2','far'],['storeexpress-lateral-showcase-90-180','near'],['storeexpress-lateral-showcase-90-180','far'],['maruzen-meg066','near'],['maruzen-meg066','far'],['maruzen-bs2-126n','near'],['maruzen-bs2-126n','far'],['first-comabo-cm691-yellow-open','near'],['first-comabo-cm691-yellow-open','far'],['storeexpress-61-139-7-1-shoe-mirror-stool','near'],['storeexpress-61-139-7-1-shoe-mirror-stool','far'],['storeexpress-61-427-34-1-white-curtainless','near'],['storeexpress-61-427-34-1-white-curtainless','far'],['storeexpress-61-818-91-2-black-min1160','near'],['storeexpress-61-818-91-2-black-min1160','far'],['yamato-sl20-red-darkgray-folded','near'],['yamato-sl20-red-darkgray-folded','mid'],['yamato-sl20-red-darkgray-folded','far'],['yamato-pvn901ec100','near'],['yamato-pvn901ec100','far'],['yamazaki-yb168lwn','near'],['yamazaki-yb168lwn','far'],['yamazaki-yb173lle-min600','near'],['yamazaki-yb173lle-min600','far'],['maruzen-mbrc620','near'],['maruzen-mbrc620','far'],['yamazaki-yo52lpc','near'],['yamazaki-yo52lpc','far'],['yamazaki-yg41lpc','near'],['yamazaki-yg41lpc','far'],['yamazaki-ya97lidbl','near'],['yamazaki-ya97lidbl','far'],['yamazaki-ca387000xmb','near'],['yamazaki-ca387000xmb','far'],['maruzen-msdl5151','near'],['maruzen-msdl5151','far'],['maruzen-mcf085b','near'],['maruzen-mcf085b','far'],['hoshizaki-pte100h3wb-wh-min840','near'],['hoshizaki-pte100h3wb-wh-min840','far'],['yamazaki-yw20lid','near'],['yamazaki-yw20lid','far'],['maruzen-bshd064h','near'],['maruzen-bshd064h','far'],['hoshizaki-rt120mncgml','near'],['hoshizaki-rt120mncgml','far'],['hoshizaki-mic3a-min403','near'],['hoshizaki-mic3a-min403','far'],['maruzen-bds156','near'],['maruzen-bds156','far'],['maruzen-cr44','near'],['maruzen-cr44','far'],['maruzen-mef5tae','near'],['maruzen-mef5tae','far'],['yamato-uds211w10-min168','near'],['yamato-uds211w10-min168','far'],['hoshizaki-diw30ap','near'],['hoshizaki-diw30ap','far'],['tiger-jno-a361xs','near'],['tiger-jno-a361xs','far'],['hoshizaki-jwe400tuc','near'],['hoshizaki-jwe400tuc','far'],['hoshizaki-hmn18d','near'],['hoshizaki-hmn18d','far'],['hoshizaki-im25m2','near'],['hoshizaki-im25m2','far'],['mitsubishi-pl-zrp80ea-plp-p160ewf-panel','near'],['mitsubishi-pl-zrp80ea-plp-p160ewf-panel','far'],['ikea-stig-10498419-black-63','near'],['ikea-stig-10498419-black-63','far'],['lixil-ybc-s40s-dv-s826-bw1','near'],['lixil-ybc-s40s-dv-s826-bw1','far'],['toto-ls705-nw1','near'],['toto-ls705-nw1','far'],['storeexpress-61-809-53-2-white','near'],['storeexpress-61-809-53-2-white','far'],['ikea-norden-70422394-white-one-leaf','near'],['ikea-norden-70422394-white-one-leaf','far'],['tanico-tic-a2cpi','near'],['tanico-tic-a2cpi','far'],['okamura-63y6am-za75','near'],['okamura-63y6am-za75','far'],['hoshizaki-rts120std','near'],['hoshizaki-rts120std','far'],['panasonic-cslx903d2','near'],['panasonic-cslx903d2','far'],['teraoka-web3800p-g3-customer104','near'],['teraoka-web3800p-g3-customer104','far'],['ikea-sandsberg-chair-80605430-black','near'],['ikea-sandsberg-chair-80605430-black','far'],['ikea-sandsberg-09420394-black','near'],['ikea-sandsberg-09420394-black','far'],['hoshizaki-hr75bt3','near'],['hoshizaki-hr75bt3','far'],['maruzen-m822e','near'],['maruzen-m822e','far'],['hoshizaki-ssb48dt','near'],['hoshizaki-ssb48dt','far'],['tanico-tre-pr-150','near'],['tanico-tre-wt180nb','near'],['tanico-tre-pr-150','far'],['tanico-tre-wt180nb','far'],['maruzen-bsm1-126rn','near'],['maruzen-bsm1-126rn','far']] as const)('authenticates actual compiled model %s / %s',async(id,lod)=>{
    const asset=builtinAssetForPreset(id,lod)!;
    expect(asset).not.toBeNull();
    expect(builtinAssetForPreset(id,lod)).toEqual(asset);
    expect(Object.isFrozen(asset)).toBe(true);
    const blob=await getAssetBlob(asset.storageKey);
    expect(blob?.size).toBe(asset.byteLength);
    expect(await authenticateVerifiedNativeAsset(await blob!.arrayBuffer())).toEqual(builtinManifestForPreset(id,lod));
    expect(isBuiltinAssetStorageKey(asset.storageKey)).toBe(true);
    await expect(putAssetBlob(asset.storageKey,new Blob(['bad']))).rejects.toThrow('読み取り専用');
    await deleteAssetBlob(asset.storageKey);
    expect((await getBuiltinAssetBlob(asset.storageKey))?.size).toBe(asset.byteLength);
  });
  it.each([['near',4072,3964],['far',488,380]] as const)('matches 61-830-39-2 complete envelope, closed physical glazing panes, RGBA and four exact shelf plates %s',async(lod,triangles,opaqueTriangles)=>{
    const id='storeexpress-lateral-showcase-90-180',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(954,2);expect(size.y).toBeCloseTo(1800,2);expect(size.z).toBeCloseTo(419,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const meshes:Mesh[]=[];gltf.scene.traverse(o=>{if(o instanceof Mesh)meshes.push(o);});
    const tri=(o:Mesh)=>(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;
    expect(meshes).toHaveLength(4);expect(meshes.reduce((s,o)=>s+tri(o),0)).toBe(triangles);
    const glass=meshes.filter(o=>!Array.isArray(o.material)&&o.material.transparent);
    const solid=meshes.find(o=>!Array.isArray(o.material)&&!o.material.transparent)!;
    expect(glass).toHaveLength(3);expect(tri(solid)).toBe(opaqueTriangles);
    expect(solid.geometry.getAttribute('color').itemSize).toBe(3);
    expect((solid.material as MeshStandardMaterial).vertexColors).toBe(true);
    for(const o of glass){
      const mat=o.material as MeshStandardMaterial;
      expect(mat).toBeInstanceOf(MeshStandardMaterial);expect(mat.name).toBe('Illustrative clear physical-thickness glass');
      expect(mat.transparent).toBe(true);expect(mat.depthWrite).toBe(false);expect(mat.depthTest).toBe(true);
      expect(mat.side).toBe(FrontSide);expect(mat.opacity).toBe(1);expect(mat.vertexColors).toBe(true);
      const attr=o.geometry.getAttribute('color');
      expect(attr.itemSize).toBe(4);expect(attr.normalized).toBe(true);expect(attr.array).toBeInstanceOf(Uint16Array);
      expect(attr.count).toBe(o.geometry.getAttribute('position').count);
      const alphas=new Set<number>();for(let i=0;i<attr.count;i++)alphas.add(Math.round(attr.getW(i)*65535));
      expect([...alphas].sort((a,b)=>a-b)).toEqual([2294,34734]);
    }
    const interior=glass.find(o=>o.name.includes('interiorAndSideGlass'))!;
    const doorL=glass.find(o=>o.name.includes('leftDoorGlass'))!,doorR=glass.find(o=>o.name.includes('rightDoorGlass'))!;
    expect(tri(interior)).toBe(84);expect(tri(doorL)).toBe(12);expect(tri(doorR)).toBe(12);
    for(const door of [doorL,doorR]){
      const s=new Box3().setFromObject(door,true).getSize(new Vector3()).multiplyScalar(1000);
      expect(s.x).toBeCloseTo(462,2);expect(s.y).toBeCloseTo(1418,2);expect(s.z).toBeCloseTo(5,2);
    }
    const pos=interior.geometry.getAttribute('position');
    for(const h of [.6374,.9218,1.2062,1.4906]){
      const plate=new Box3();
      for(let i=0;i<pos.count;i++){
        const v=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(interior.matrixWorld);
        if(Math.abs(v.y-h)<.0025002)plate.expandByPoint(v);
      }
      const s=plate.getSize(new Vector3()).multiplyScalar(1000);
      expect(s.x).toBeCloseTo(898,2);expect(s.y).toBeCloseTo(5,2);expect(s.z).toBeCloseTo(348,2);
    }
    for(const x of [-.4645,.4645])for(const z of [-.197,.197]){
      const foot=new Raycaster(new Vector3(x,-.02,z),new Vector3(0,1,0)).intersectObject(gltf.scene,true)[0];
      expect(foot?.point.y*1000).toBeCloseTo(0,2);
    }
    for(const x of [-.20,.20])for(const y of [.5,.8,1.1,1.4]){
      const front=new Raycaster(new Vector3(x,y,.3),new Vector3(0,0,-1)).intersectObject(gltf.scene,true)[0];
      expect(front?.object).toBe(x<0?doorL:doorR);
      const rear=new Raycaster(new Vector3(x,y,-.3),new Vector3(0,0,1)).intersectObject(gltf.scene,true)[0];
      expect(rear?.object).toBe(solid);expect(rear?.point.z*1000).toBeCloseTo(-189.5,2);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',3358,4],['far',470,4]] as const)('matches MEG-066 fixed projected envelope, plate, recess and four static feet %s',async(lod,triangles,draws)=>{
    const id='maruzen-meg066',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(600,2);expect(size.y).toBeCloseTo(400,2);expect(size.z).toBeCloseTo(630,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(Math.abs(box.getCenter(new Vector3()).z)).toBeLessThan(3e-6);
    let count=0,meshes=0,colored=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;if(o.geometry.getAttribute('color'))colored++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);expect(colored).toBe(1);
    for(const x of [-.265,-.13,0,.13,.265])for(const z of [-.27,-.13,0,.12,.17]){
      const hit=new Raycaster(new Vector3(x,.45,z),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
      expect(hit?.point.y*1000).toBeCloseTo(300,2);
    }
    for(const x of [-.248,.248])for(const z of [-.2635,.2335]){
      const foot=new Raycaster(new Vector3(x,-.02,z),new Vector3(0,1,0)).intersectObject(gltf.scene,true)[0];
      expect(foot?.point.y*1000).toBeCloseTo(0,2);
    }
    for(const [x,h] of [[-.16,287],[0,281],[.16,287]]){
      const pocket=new Raycaster(new Vector3(x,.45,.22),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
      expect(pocket?.point.y*1000).toBeCloseTo(h,2);
    }
    for(const x of [-.26,0,.26]){
      const rear=new Raycaster(new Vector3(x,.45,-.2925),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
      expect(rear?.point.y*1000).toBeCloseTo(400,2);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',1416,4],['far',492,4]] as const)('matches PTE-100H3WB-WH nominal minimum-height tabletop envelope envelope %s',async(lod,triangles,draws)=>{
    const id='hoshizaki-pte100h3wb-wh-min840',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(450,2);expect(size.y).toBeCloseTo(840,2);expect(size.z).toBeCloseTo(527,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',2088,4],['far',472,4]] as const)('matches MSD-L5151 nominal open receiver envelope %s',async(lod,triangles,draws)=>{
    const id='maruzen-msdl5151',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(530,2);expect(size.y).toBeCloseTo(900,2);expect(size.z).toBeCloseTo(640,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    const top=new Box3();
    gltf.scene.traverse(o=>{
      if(!(o instanceof Mesh))return;
      const pos=o.geometry.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const v=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
        if(Math.abs(v.y-.900)<1e-5)top.expandByPoint(v);
      }
    });
    const topSize=top.getSize(new Vector3()).multiplyScalar(1000);
    expect(topSize.x).toBeCloseTo(510,2);expect(topSize.z).toBeCloseTo(510,2);
    // Source native front +Z; the verified importer has an independent 180° wrapper.
    expect(top.getCenter(new Vector3()).z*1000).toBeCloseTo(55,2);

    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',2612,4],['far',468,4]] as const)('matches X-J deployed nominal envelope and open bag %s',async(lod,triangles,draws)=>{
    const id='yamazaki-ca387000xmb',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(710,2);expect(size.y).toBeCloseTo(950,2);expect(size.z).toBeCloseTo(660,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    for(const x of [-.10,0,.10])for(const z of [-.12,0,.12]){
      const ray=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0));
      const hit=ray.intersectObject(gltf.scene,true)[0];
      expect(hit?.point.y*1000).toBeCloseTo(181.5,2);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',2148,4],['far',492,4]] as const)('matches P-24 nominal sloping open stand %s',async(lod,triangles,draws)=>{
    const id='yamazaki-ya97lidbl',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(972,2);expect(size.y).toBeCloseTo(540,2);expect(size.z).toBeCloseTo(208,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    for(let i=0;i<12;i++)for(const z of [-.052,.052]){
      const ray=new Raycaster(new Vector3(-.486+(i+.5)*.081,.60,z),new Vector3(0,-1,0));
      const hit=ray.intersectObject(gltf.scene,true)[0];
      expect(hit?.point.y*1000).toBeCloseTo(97,2);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',2648,4],['far',476,4]] as const)('matches YG guide pole nominal retracted envelope %s',async(lod,triangles,draws)=>{
    const id='yamazaki-yg41lpc',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(406,2);expect(size.y).toBeCloseTo(972,2);expect(size.z).toBeCloseTo(406,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    const cap=new Raycaster(new Vector3(.096,.2,-.045),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
    expect(cap?.point.y*1000).toBeCloseTo(102,2);
    const top=new Raycaster(new Vector3(0,1.1,0),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
    expect(top?.point.y*1000).toBeCloseTo(972,2);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',924,4],['far',476,4]] as const)('matches YO sign C blank body envelope %s',async(lod,triangles,draws)=>{
    const id='yamazaki-yo52lpc',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(460,2);expect(size.y).toBeCloseTo(680,2);expect(size.z).toBeCloseTo(300,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    const top=new Raycaster(new Vector3(0,.9,0),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
    expect(top?.point.y*1000).toBeCloseTo(680,2);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',3392,4],['far',488,4]] as const)('matches MBRC nominal empty twenty-level rail cart %s',async(lod,triangles,draws)=>{
    const id='maruzen-mbrc620',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(495,2);expect(size.y).toBeCloseTo(1705,2);expect(size.z).toBeCloseTo(620,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    for(let i=0;i<20;i++){
      const y=.200+i*.073;
      const clear=new Raycaster(new Vector3(0,y+.025,.35),new Vector3(0,0,-1)).intersectObject(gltf.scene,true);
      expect(clear).toHaveLength(0);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',2616,4],['far',424,3]] as const)('matches YB-173L-LE minimum fixed standing support %s',async(lod,triangles,draws)=>{
    const id='yamazaki-yb173lle-min600',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(430,2);expect(size.y).toBeCloseTo(600,2);expect(size.z).toBeCloseTo(375,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    for(const x of [-.10,0,.10])for(const z of [-.06,-.02,.02]){
      const hit=new Raycaster(new Vector3(x,.65,z),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
      expect(hit?.point.y).toBeGreaterThan(.53);expect(hit?.point.y).toBeLessThanOrEqual(.601);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',3024,4],['far',492,4]] as const)('matches MCF-085B nominal closed four-door envelope %s',async(lod,triangles,draws)=>{
    const id='maruzen-mcf085b',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(850,2);expect(size.y).toBeCloseTo(1530,2);expect(size.z).toBeCloseTo(500,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1624,4],['far',472,4]] as const)('matches YW-20L-ID nominal full two-facing inlet envelope envelope %s',async(lod,triangles,draws)=>{
    const id='yamazaki-yw20lid',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(500,2);expect(size.y).toBeCloseTo(990,2);expect(size.z).toBeCloseTo(500,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1408,4],['far',488,4]] as const)('matches BSHD-064H nominal total backsplash height and dry basin envelope %s',async(lod,triangles,draws)=>{
    const id='maruzen-bshd064h',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(600,2);expect(size.y).toBeCloseTo(1250,2);expect(size.z).toBeCloseTo(450,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1940,4],['far',496,4]] as const)('matches RT-120MNCG-ML nominal fixed height and full handle depth envelope %s',async(lod,triangles,draws)=>{
    const id='hoshizaki-rt120mncgml',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1200,2);expect(size.y).toBeCloseTo(800,2);expect(size.z).toBeCloseTo(626,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1840,4],['far',480,4]] as const)('matches MIC-3A full handle depth and minimum-height closed oven envelope %s',async(lod,triangles,draws)=>{
    const id='hoshizaki-mic3a-min403',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(500,2);expect(size.y).toBeCloseTo(403,2);expect(size.z).toBeCloseTo(553,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',1756,4],['far',500,4]] as const)('matches BDS-156 nominal full closed cupboard envelope %s',async(lod,triangles,draws)=>{
    const id='maruzen-bds156',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1500,2);expect(size.y).toBeCloseTo(1800,2);expect(size.z).toBeCloseTo(600,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1416,4],['far',488,4]] as const)('matches CR-44 full handle envelope (not its deck height) envelope %s',async(lod,triangles,draws)=>{
    const id='maruzen-cr44',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(450,2);expect(size.y).toBeCloseTo(150,2);expect(size.z).toBeCloseTo(450,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1992,4],['far',472,4]] as const)('matches static empty-well MEF-5TAE envelope %s',async(lod,triangles,draws)=>{
    const id='maruzen-mef5tae',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(300,2);expect(size.y).toBeCloseTo(200,2);expect(size.z).toBeCloseTo(420,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',1260,4],['far',308,4]] as const)('matches blank-display Yamato scale fixed minimum-height envelope %s',async(lod,triangles,draws)=>{
    const id='yamato-uds211w10-min168',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(248,2);expect(size.y).toBeCloseTo(168,2);expect(size.z).toBeCloseTo(270,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',1860,4],['far',492,4]] as const)('matches the listed nominal countertop water dispenser envelope %s',async(lod,triangles,draws)=>{
    const id='hoshizaki-diw30ap',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(260,2);expect(size.y).toBeCloseTo(660,2);expect(size.z).toBeCloseTo(500,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',3624,3],['far',488,3]] as const)('matches the listed approximate nominal closed-lid Tiger envelope %s',async(lod,triangles,draws)=>{
    const id='tiger-jno-a361xs',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(360,2);expect(size.y).toBeCloseTo(383,2);expect(size.z).toBeCloseTo(426,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',1816,4],['far',332,4]] as const)('retains exact fixed closed-door Hoshizaki dishwasher %s',async(lod,triangles,draws)=>{
    const id='hoshizaki-jwe400tuc',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(600,2);expect(size.y).toBeCloseTo(800,2);expect(size.z).toBeCloseTo(600,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',2880,4],['far',348,4]] as const)('retains exact fixed closed-door Hoshizaki microwave %s',async(lod,triangles,draws)=>{
    const id='hoshizaki-hmn18d',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(422,2);expect(size.y).toBeCloseTo(337,2);expect(size.z).toBeCloseTo(476,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',2580,4],['far',432,2]] as const)('retains exact fixed closed-door Hoshizaki ice maker %s',async(lod,triangles,draws)=>{
    const id='hoshizaki-im25m2',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(395,2);expect(size.y).toBeCloseTo(770,2);expect(size.z).toBeCloseTo(450,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1164],['far',468]] as const)('retains exact Mitsubishi visible ceiling panel %s',async(lod,triangles)=>{
    const id='mitsubishi-pl-zrp80ea-plp-p160ewf-panel',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(950,2);expect(size.y).toBeCloseTo(40,2);expect(size.z).toBeCloseTo(950,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(2);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('ceiling');
  });
  it.each([['near',1864],['far',320]] as const)('retains exact STIG counter chair %s',async(lod,triangles)=>{
    const id='ikea-stig-10498419-black-63',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(400,2);expect(size.y).toBeCloseTo(900,2);expect(size.z).toBeCloseTo(420,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(2);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',2548],['far',372]] as const)('retains exact fixed closed-lid SATIS exterior %s',async(lod,triangles)=>{
    const id='lixil-ybc-s40s-dv-s826-bw1',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(400,2);expect(size.y).toBeCloseTo(542,2);expect(size.z).toBeCloseTo(650,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(3);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',2784,2],['far',384,1]] as const)('retains exact round vessel size and open ceramic center %s',async(lod,triangles,draws)=>{
    const id='toto-ls705-nw1',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(400,2);expect(size.y).toBeCloseTo(125,2);expect(size.z).toBeCloseTo(400,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
    const ray=new Raycaster(new Vector3(0,.2,0),new Vector3(0,-1,0));
    expect(ray.intersectObject(gltf.scene,true)).toHaveLength(0);
  });
  it.each([['near',2496],['far',368]] as const)('retains exact fixed mobile counter exterior %s',async(lod,triangles)=>{
    const id='storeexpress-61-809-53-2-white',asset=builtinAssetForPreset(id,lod)!;
    // The former generic lateral listing now has its own authenticated 61-830-39-2 model.
    // Never alias that exact new native asset to the independent mobile counter.
    const lateral=builtinAssetForPreset('storeexpress-lateral-showcase-90-180',lod,'0.1.2');
    expect(lateral).not.toBeNull();
    expect(lateral?.id).not.toBe(asset.id);
    expect(lateral?.storageKey).not.toBe(asset.storageKey);
    expect(builtinManifestForPreset('storeexpress-lateral-showcase-90-180',lod,'0.1.2')).toMatchObject({
      presetId:'storeexpress-lateral-showcase-90-180',revision:'0.1.2',lod,dimensionsMm:{width:954,depth:419,height:1800},placementMode:'floor',
    });
    expect(builtinManifestForPreset(id,lod)).toMatchObject({presetId:id,revision:'0.1.0',lod,dimensionsMm:{width:900,depth:450,height:920},placementMode:'floor'});
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(900,2);expect(size.y).toBeCloseTo(920,2);expect(size.z).toBeCloseTo(450,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(3);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',3096],['far',360]] as const)('retains separate fixed one-leaf NORDEN exact exterior %s',async(lod,triangles)=>{
    const id='ikea-norden-70422394-white-one-leaf',asset=builtinAssetForPreset(id,lod)!;
    expect(builtinAssetForPreset('ikea-norden-drop-leaf',lod)).toBeNull();
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(890,2);expect(size.y).toBeCloseTo(740,2);expect(size.z).toBeCloseTo(800,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(2);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1164],['far',132]] as const)('retains separate single-plate TIC-A2CPI exterior %s',async(lod,triangles)=>{
    const id='tanico-tic-a2cpi',asset=builtinAssetForPreset(id,lod)!;
    expect(builtinAssetForPreset('tanico-tic-2cpi',lod)).toBeNull();
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(300,2);expect(size.y).toBeCloseTo(125,2);expect(size.z).toBeCloseTo(450,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(4);
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('surface');
  });
  it.each([['near',3896,2],['far',440,1]] as const)('retains exact distinct Okamura six-shelf model %s',async(lod,triangles,draws)=>{
    const id='okamura-63y6am-za75',asset=builtinAssetForPreset(id,lod)!;
    expect(builtinAssetForPreset('okamura-6h-shelf',lod)).toBeNull();
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1200,2);expect(size.y).toBeCloseTo(2100,2);expect(size.z).toBeCloseTo(450,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,meshes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;meshes++;}});
    expect(count).toBe(triangles);expect(meshes).toBe(draws);
    const ray=new Raycaster(new Vector3(0,2.2,0),new Vector3(0,-1,0));const hits=ray.intersectObject(gltf.scene,true);
    for(const y of [2.05,1.664,1.278,.892,.506,.12])expect(hits.some(h=>Math.abs(h.point.y-y)<.002)).toBe(true);
  });
  it.each([['near',4312,'0.1.1'],['far',304,'0.1.0']] as const)('retains RTS exact envelope and independently loadable glass %s',async(lod,triangles,revision)=>{
    const id='hoshizaki-rts120std',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true), size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1200,2);expect(size.y).toBeCloseTo(800,2);expect(size.z).toBeCloseTo(450,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let count=0,draws=0,panes=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;draws++;if(o.userData.assetRole==='glassPane')panes++;}});
    expect(count).toBe(triangles);expect(draws).toBe(4);expect(panes).toBe(2);
    expect(builtinManifestForPreset(id,lod)?.revision).toBe(revision);
  });
  it.each([['near',4080],['far',384]] as const)('matches exact WebSpeezaSL-S native checkout body/tower, real bays and closed rear %s',async(lod,triangles)=>{
    const id='teraoka-webspeeza-sl-s',asset=builtinAssetForPreset(id,lod)!;
    expect(builtinAssetForPreset('teraoka-webspeeza-sl',lod)).toBeNull();
    expect(builtinManifestForPreset('teraoka-webspeeza-sl',lod)).toBeNull();
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1700,2);expect(size.y).toBeCloseTo(1380,2);expect(size.z).toBeCloseTo(450,2);expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const tower=new Box3();let count=0,draws=0;
    gltf.scene.traverse(o=>{if(o instanceof Mesh){
      count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;draws++;
      const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){const v=new Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(v.y>=.62999&&Math.abs(v.x)<.35)tower.expandByPoint(v);}
    }});
    expect(count).toBe(triangles);expect(draws).toBe(4);
    const towerSize=tower.getSize(new Vector3()).multiplyScalar(1000);
    expect(towerSize.x).toBeCloseTo(480,2);expect(towerSize.y).toBeCloseTo(750,2);expect(towerSize.z).toBeCloseTo(170,2);
    for(const x of [-.70,-.55,-.40,.34,.50,.67])for(const y of [.17,.39]){
      const hit=new Raycaster(new Vector3(x,y,.30),new Vector3(0,0,-1)).intersectObject(gltf.scene,true)[0];expect(hit?.point.z*1000).toBeCloseTo(-189,2);
    }
    for(const x of [-.73,-.45,.45,.73])for(const z of [-.15,0,.15]){
      const hit=new Raycaster(new Vector3(x,.70,z),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];expect(hit?.point.y*1000).toBeCloseTo(630,2);
      expect((hit?.object as Mesh)?.material).toBeInstanceOf(MeshStandardMaterial);
      expect(((hit?.object as Mesh)?.material as MeshStandardMaterial).name).toContain('Off-white');
    }
    for(const x of [-.795,.795])for(const z of [-.181,.181]){
      const hit=new Raycaster(new Vector3(x,-.02,z),new Vector3(0,1,0)).intersectObject(gltf.scene,true)[0];expect(hit?.point.y).toBeCloseTo(0,6);
    }
    for(const x of [-.72,-.44,-.1,.3,.66])for(const y of [.15,.36,.55]){
      const hit=new Raycaster(new Vector3(x,y,-.30),new Vector3(0,0,1)).intersectObject(gltf.scene,true)[0];expect(hit?.point.z*1000).toBeCloseTo(-215,2);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('floor');
  });
  it.each([['near',1840,22,16],['far',468,8,6]] as const)('matches AS-X404R2W static nominal enclosure, two pod vents, top grille and separate rear cover %s',async(lod,triangleCount,nb,nTop)=>{
    const id='fujitsu-as-x404r2',asset=builtinAssetForPreset(id,lod)!;
    const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true),size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(798,2);expect(size.y).toBeCloseTo(293,2);expect(size.z).toBeCloseTo(396,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;draws++;}});
    expect(triangles).toBe(triangleCount);expect(draws).toBe(4);
    for(const sx of [-1,1])for(let i=0;i<nb;i++){
      const y=.151+(i/(nb-1)-.5)*.194;
      const hit=new Raycaster(new Vector3(sx*.45,y,.022),new Vector3(-sx,0,0)).intersectObject(gltf.scene,true)[0];
      expect(Math.abs(hit?.point.x*1000)).toBeCloseTo(399,2);
      if(i<nb-1){
        const gap=new Raycaster(new Vector3(sx*.45,y+.194/(2*(nb-1)),.022),new Vector3(-sx,0,0)).intersectObject(gltf.scene,true)[0];
        expect(Math.abs(gap?.point.x*1000)).toBeCloseTo(393,2);
      }
    }
    for(let i=0;i<nTop;i++){
      const z=-.137+i*.214/(nTop-1);
      const hit=new Raycaster(new Vector3(0,.36,z),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
      expect(hit?.point.y*1000).toBeCloseTo(293,2);
      if(i<nTop-1){const gap=new Raycaster(new Vector3(0,.36,z+.214/(2*(nTop-1))),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];expect(gap?.point.y*1000).toBeCloseTo(290,2);}
    }
    for(const x of [-.2,0,.2])for(const y of [.06,.15,.24]){
      const rear=new Raycaster(new Vector3(x,y,-.3),new Vector3(0,0,1)).intersectObject(gltf.scene,true)[0];expect(rear?.point.z*1000).toBeCloseTo(-198,2);
    }
    for(const [x,y] of [[0,.115],[0,.205],[-.245,.15],[.245,.15]]){
      const rear=new Raycaster(new Vector3(x,y,-.3),new Vector3(0,0,1)).intersectObject(gltf.scene,true)[0];expect(rear?.point.z*1000).toBeCloseTo(-194,2);
    }
    expect(builtinManifestForPreset(id,lod)?.placementMode).toBe('wall');
  });
  it.each([['near',488,4],['far',104,3]] as const)('retains wall-type Panasonic exterior %s',async(lod,triangleCount,drawCount)=>{
    const asset=builtinAssetForPreset('panasonic-cslx903d2',lod)!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);const box=new Box3().setFromObject(gltf.scene,true);const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(799,3);expect(size.y).toBeCloseTo(295,3);expect(size.z).toBeCloseTo(385,3);expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;draws++;}});
    expect(triangles).toBe(triangleCount);expect(draws).toBe(drawCount);
    expect(builtinManifestForPreset('panasonic-cslx903d2',lod)?.placementMode).toBe('wall');
  });
  it('keeps explicit POS revision pairs and preferred improved version distinct',async()=>{
    const id='teraoka-web3800p-g3-customer104';
    for(const lod of ['near','far'] as const){
      const current=builtinAssetForPreset(id,lod)!;const previous=builtinAssetForPreset(id,lod,'0.1.0')!;
      expect(current.id).not.toBe(previous.id);
      expect(builtinManifestForPreset(id,lod)?.revision).toBe('0.1.1');
      expect((await getBuiltinAssetBlob(previous.storageKey))?.size).toBe(previous.byteLength);
      expect((await authenticateVerifiedNativeAsset(await (await getBuiltinAssetBlob(previous.storageKey))!.arrayBuffer()))?.revision).toBe('0.1.0');
    }
  });
  it.each([['near',1344],['far',88]] as const)('retains support-bottom 10.4 customer display POS envelope %s',async(lod,triangleCount)=>{
    const asset=builtinAssetForPreset('teraoka-web3800p-g3-customer104',lod)!;
    expect(builtinAssetForPreset('teraoka-web3800p')).toBeNull();
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(360,2);expect(Math.abs(size.y-332)).toBeLessThan(1);expect(size.z).toBeCloseTo(368,2);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,5);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,5);
    let triangles=0,draws=0;gltf.scene.traverse(o=>{if(o instanceof Mesh){triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;draws++;}});
    expect(triangles).toBe(triangleCount);expect(draws).toBe(4);
  });
  it('preserves prior chair near bytes and unchanged far while preferring improved near',async()=>{
    const improved=builtinAssetForPreset('ikea-sandsberg-chair-80605430-black')!;
    const old=builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','near','0.1.2')!;
    const far=builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','far')!;
    expect(improved.id).not.toBe(old.id);expect(improved.byteLength).toBe(216456);
    expect(old.byteLength).toBe(135432);expect(far.byteLength).toBe(26732);
    expect((await getBuiltinAssetBlob(old.storageKey))?.size).toBe(135432);
    expect(builtinManifestForPreset('ikea-sandsberg-chair-80605430-black','far')?.sha256).toBe('a311fbb5bc5435a23c3f3dc87e1a0842b1d302c61c1cf86f5625697d2e764665');
  });
  it.each([['near',6472],['far',440]] as const)('retains the exact standalone SANDSBERG chair envelope %s',async(lod,triangleCount)=>{
    const asset=builtinAssetForPreset('ikea-sandsberg-chair-80605430-black',lod)!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(390,3);expect(size.y).toBeCloseTo(770,3);expect(size.z).toBeCloseTo(470,3);
    expect(box.min.y).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;
    gltf.scene.traverse(o=>{if(o instanceof Mesh){triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;draws++;}});
    expect(triangles).toBe(triangleCount);expect(draws).toBe(3);
  });
  it.each([['near',2444],['far',156]] as const)('retains the exact independent SANDSBERG table-only envelope %s',async(lod,triangleCount)=>{
    const asset=builtinAssetForPreset('ikea-sandsberg-09420394-black',lod)!;
    expect(builtinAssetForPreset('ikea-sandsberg-table')).toBeNull();
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1100,3);expect(size.y).toBeCloseTo(750,3);expect(size.z).toBeCloseTo(670,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;
    gltf.scene.traverse(o=>{if(o instanceof Mesh){triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;draws++;}});
    expect(triangles).toBe(triangleCount);expect(draws).toBe(3);
  });
  it('retains the SSB-48DT support-centered envelope and forward transparent planes',async()=>{
    const asset=builtinAssetForPreset('hoshizaki-ssb48dt')!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(485,3);
    expect(size.z).toBeCloseTo(450,3);
    expect(size.y).toBeCloseTo(1410,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const glazing: Mesh[]=[];
    gltf.scene.traverse(object=>{
      if(object instanceof Mesh && !Array.isArray(object.material) && object.material.transparent) glazing.push(object);
    });
    expect(glazing).toHaveLength(2);
    for(const panel of glazing){
      expect(new Box3().setFromObject(panel,true).getCenter(new Vector3()).z).toBeGreaterThan(0);
    }
    // Geometry/material representation only: WebGL sorting and installation remain unverified.
  });
  it('retains the TRE-PR-150 support-centered envelope, four shelves and front/back symmetry',async()=>{
    const asset=builtinAssetForPreset('tanico-tre-pr-150')!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1500,3);
    expect(size.z).toBeCloseTo(600,3);
    expect(size.y).toBeCloseTo(1850,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const keys=new Set<string>();
    const shelfLevels=new Set<number>();
    let triangles=0;
    const key=(p:Vector3)=>[p.x,p.y,p.z].map(v=>Math.round(v*1e5)).join(',');
    gltf.scene.traverse(object=>{
      if(!(object instanceof Mesh))return;
      const positions=object.geometry.getAttribute('position');
      triangles+=(object.geometry.index?.count??positions.count)/3;
      for(let i=0;i<positions.count;i++){
        const position=new Vector3().fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);
        keys.add(key(position));
      }
      if(object.name.startsWith('Shelf_end_rim')) shelfLevels.add(Math.round(new Box3().setFromObject(object,true).getCenter(new Vector3()).y*1000));
    });
    expect(triangles).toBe(5232);
    expect(shelfLevels.size).toBe(4);
    for(const vertex of keys){
      const [x,y,z]=vertex.split(',').map(Number);
      expect(keys.has([x,y,-z].join(','))).toBe(true);
    }
    // Symmetric authored geometry, not a structural/load or hardware certification.
  });
  it('retains the backguard-free TRE-WT-180NB envelope and actual 850mm top surface',async()=>{
    const asset=builtinAssetForPreset('tanico-tre-wt180nb')!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1800,3);
    expect(size.z).toBeCloseTo(600,3);
    expect(size.y).toBeCloseTo(850,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const worktop=gltf.scene.getObjectByName('Worktop_sheet')!;
    expect(worktop).toBeDefined();
    const topBounds=new Box3().setFromObject(worktop,true);
    expect(topBounds.max.y).toBeCloseTo(box.max.y,6);
    expect(topBounds.max.y*1000).toBeCloseTo(850,3);
    expect((topBounds.max.y-topBounds.min.y)*1000).toBeCloseTo(1.2,3);
    const topSize=topBounds.getSize(new Vector3()).multiplyScalar(1000);
    expect(topSize.x).toBeCloseTo(1800,3);
    expect(topSize.z).toBeCloseTo(600,3);
    // This only verifies the modeled flat support plane, not its load or installation safety.
    expect(builtinAssetForPreset('tanico-tre-wt180')).toBeNull();
    expect(builtinManifestForPreset('tanico-tre-wt180nb')?.dimensionsMm).toEqual({width:1800,depth:600,height:850});
  });
  it.each([
    ['hoshizaki-hr75bt3',[750,1910,650],300,4,4,25976],
    ['tanico-tre-pr-150',[1500,1850,600],432,2,2,32888],
    ['tanico-tre-wt180nb',[1800,850,600],392,2,2,28080],
  ] as const)('authenticates separate opaque compact geometry for %s without changing near attachment',async(id,dimensions,triangleCount,drawCount,materialCount,bytes)=>{
    const near=builtinAssetForPreset(id)!;
    const far=builtinAssetForPreset(id,'far')!;
    expect(near).toEqual(builtinAssetForPreset(id,'near'));
    expect(far.id).not.toBe(near.id);
    expect(far.storageKey).not.toBe(near.storageKey);
    expect(far.byteLength).toBe(bytes);
    const blob=await getBuiltinAssetBlob(far.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    size.toArray().forEach((n,index)=>expect(n).toBeCloseTo(dimensions[index],3));
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;
    const materials=new Set();
    gltf.scene.traverse(object=>{
      if(!(object instanceof Mesh))return;
      triangles+=(object.geometry.index?.count??object.geometry.getAttribute('position').count)/3;
      expect(Array.isArray(object.material)).toBe(false);
      const material=Array.isArray(object.material)?object.material[0]:object.material;
      expect(material.transparent).toBe(false);
      expect(material.opacity).toBe(1);
      materials.add(material);
      draws++;
    });
    expect(triangles).toBe(triangleCount);
    expect(draws).toBe(drawCount);
    expect(materials.size).toBe(materialCount);
    // Lightweight offline candidates do not substitute the near export asset.
  });
  it('preserves the original HR-75BT3 native export while authenticating the new compact revision separately',async()=>{
    const near=builtinAssetForPreset('hoshizaki-hr75bt3')!;
    const far=builtinAssetForPreset('hoshizaki-hr75bt3','far')!;
    const nearManifest=builtinManifestForPreset('hoshizaki-hr75bt3')!;
    const farManifest=builtinManifestForPreset('hoshizaki-hr75bt3','far')!;
    expect(nearManifest.revision).toBe('0.1.0');
    expect(nearManifest.sha256).toBe('705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff');
    expect(near.byteLength).toBe(268784);
    expect(farManifest.revision).toBe('0.1.1');
    expect(farManifest.derivedFromNearSha256).toBe(nearManifest.sha256);
    expect(farManifest.sha256).toBe('2c5518f1fd7fdb579bd5c69c69df6852b41cfbc248d5706be8d8937146665f97');
    expect(far.storageKey).not.toBe(near.storageKey);
  });
  it('keeps the SSB-48DT transparent compact asset separate from its near export',async()=>{
    const near=builtinAssetForPreset('hoshizaki-ssb48dt')!;
    const far=builtinAssetForPreset('hoshizaki-ssb48dt','far')!;
    expect(near).toEqual(builtinAssetForPreset('hoshizaki-ssb48dt','near'));
    expect(near.byteLength).toBe(293728);
    expect(builtinManifestForPreset('hoshizaki-ssb48dt')?.sha256).toBe('b037ca42022340a29cb941a582c0b482fdbf49d8fd679fed89d4f1214079fb9d');
    expect(far.id).not.toBe(near.id);
    expect(far.storageKey).not.toBe(near.storageKey);
    expect(far.byteLength).toBe(37968);
    const blob=await getBuiltinAssetBlob(far.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(485,3);
    expect(size.y).toBeCloseTo(1410,3);
    expect(size.z).toBeCloseTo(450,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;
    const materials=new Set();
    const panes: Mesh[]=[];
    gltf.scene.traverse(object=>{
      if(!(object instanceof Mesh))return;
      triangles+=(object.geometry.index?.count??object.geometry.getAttribute('position').count)/3;
      expect(Array.isArray(object.material)).toBe(false);
      const material=Array.isArray(object.material)?object.material[0]:object.material;
      materials.add(material);
      draws++;
      if(material.transparent) {
        panes.push(object);
        expect(material.opacity).toBeCloseTo(.16,5);
        expect(material.depthWrite).toBe(false);
        expect(material.depthTest).toBe(true);
        expect((object.geometry.index?.count??object.geometry.getAttribute('position').count)/3).toBe(2);
        expect(new Box3().setFromObject(object,true).getCenter(new Vector3()).z).toBeGreaterThan(0);
      } else expect(material.opacity).toBe(1);
    });
    expect(triangles).toBe(268);
    expect(draws).toBe(24);
    expect(materials.size).toBe(5);
    expect(panes.map(pane=>pane.name).sort()).toEqual(['Panel_0_glazing','Panel_1_glazing']);
    // GLTF source properties only; the viewport sorting and through-glass visuals require a separate gate.
  });
  it.each([['near',2284,125044],['far',448,31884]] as const)('retains the open left bowl and right drainboard on the BSM1-126RN %s',async(lod,triangleCount,bytes)=>{
    const asset=builtinAssetForPreset('maruzen-bsm1-126rn',lod)!;
    expect(asset.byteLength).toBe(bytes);
    expect(builtinAssetForPreset('maruzen-bsm1-126r')).toBeNull();
    expect(builtinAssetForPreset('maruzen-bsm1-126rn')).toEqual(builtinAssetForPreset('maruzen-bsm1-126rn','near'));
    expect(builtinAssetForPreset('maruzen-bsm1-126rn','far')?.id).not.toBe(builtinAssetForPreset('maruzen-bsm1-126rn','near')?.id);
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1200,3);
    expect(size.y).toBeCloseTo(800,3);
    expect(size.z).toBeCloseTo(600,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;
    const materials=new Set();
    gltf.scene.traverse(object=>{
      if(!(object instanceof Mesh))return;
      triangles+=(object.geometry.index?.count??object.geometry.getAttribute('position').count)/3;
      expect(Array.isArray(object.material)).toBe(false);
      const material=Array.isArray(object.material)?object.material[0]:object.material;
      expect(material.transparent).toBe(false);
      expect(material.opacity).toBe(1);
      materials.add(material);
      draws++;
    });
    expect(triangles).toBe(triangleCount);
    expect(draws).toBe(3);
    expect(materials.size).toBe(3);
    const heightAt=(root:Group,x:number)=>new Raycaster(new Vector3(x,1.2,0),new Vector3(0,-1,0)).intersectObject(root,true)[0].point.y;
    expect(heightAt(gltf.scene,-.28)).toBeCloseTo(.557,3);
    expect(heightAt(gltf.scene,.28)).toBeCloseTo(.7825,3);
    // Source glTF +Z front -> floorplan -Z front. Camera-relative right remains right.
    const frontAlignment=new Group();
    frontAlignment.rotation.y=Math.PI;
    frontAlignment.add(gltf.scene);
    frontAlignment.updateMatrixWorld(true);
    expect(heightAt(frontAlignment,.28)).toBeCloseTo(.557,3);
    expect(heightAt(frontAlignment,-.28)).toBeCloseTo(.7825,3);
    // Illustrative geometry, no plumbing, fabrication or installed safety certification.
  });
  it.each([
    ['tanico-tre-pr-150',57020,32888,'5e0043acb196d7f4f962dafd7f250464fb9005350718947c97a1ebe45a249378','20e9106abd8c2c670362f46563b473375ce8c8aff1bb89d91cc4488edc921a50','cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35'],
    ['tanico-tre-wt180nb',41912,28080,'cca9b6726e5d8eeffc66e6aa4bf0047a467a470b48f26cc03dd0ef9ac1ae630d','0c42153aaea2406ccbcc3144e6cde6d64d46462e8af94c386d74c8ba6265adbb','6da7a17a2970de848137fb943520c35833c4efc4cc9151174485ab0caecb11c7'],
  ] as const)('prefers the batched far revision for %s but restores the legacy storage key unchanged',async(id,oldBytes,newBytes,oldSha,newSha,nearSha)=>{
    const near=builtinAssetForPreset(id)!;
    const preferred=builtinAssetForPreset(id,'far')!;
    const legacy=builtinAssetForPreset(id,'far','0.1.0')!;
    expect(builtinManifestForPreset(id)?.sha256).toBe(nearSha);
    expect(builtinManifestForPreset(id,'far')?.revision).toBe('0.1.1');
    expect(builtinManifestForPreset(id,'far')?.derivedFromFarSha256).toBe(oldSha);
    expect(builtinManifestForPreset(id,'far')?.sha256).toBe(newSha);
    expect(preferred.storageKey).not.toBe(near.storageKey);
    expect(preferred.storageKey).not.toBe(legacy.storageKey);
    expect(legacy.storageKey).toBe(`builtin:${id}-0.1.0-far-${oldSha.slice(0,12)}`);
    expect(legacy.id).toBe(`builtin-${id}-0.1.0-far-${oldSha.slice(0,12)}`);
    expect(legacy.byteLength).toBe(oldBytes);
    expect(preferred.byteLength).toBe(newBytes);
    const oldBlob=await getAssetBlob(legacy.storageKey);
    const newBlob=await getAssetBlob(preferred.storageKey);
    expect(oldBlob?.size).toBe(oldBytes);
    expect(newBlob?.size).toBe(newBytes);
    expect((await authenticateVerifiedNativeAsset(await oldBlob!.arrayBuffer()))?.sha256).toBe(oldSha);
    expect((await authenticateVerifiedNativeAsset(await newBlob!.arrayBuffer()))?.sha256).toBe(newSha);
    expect(isBuiltinAssetStorageKey(legacy.storageKey)).toBe(true);
  });
  it('does not resolve unregistered preset or keys to arbitrary sources',async()=>{
    expect(builtinAssetForPreset('unknown')).toBeNull();
    expect(builtinManifestForPreset('tanico-tre-pr-150')?.dimensionsMm).toEqual({width:1500,depth:600,height:1850});
    expect(builtinManifestForPreset('hoshizaki-ssb48dt')?.dimensionsMm).toEqual({width:485,depth:450,height:1410});
    expect(await getAssetBlob('builtin:https://bad.invalid/')).toBeNull();
  });
});

it.each([['near',3084],['far',444]] as const)('authenticates actual MSHC separated body and 300mm reference ramp geometry %s',async(lod,triangles)=>{
 const id='maruzen-mshc30se-ramp-reference',asset=builtinAssetForPreset(id,lod)!;
 expect(builtinAssetForPreset('maruzen-mshc-30se',lod)).toBeNull();
 expect(builtinManifestForPreset('maruzen-mshc-30se',lod)).toBeNull();
 const gltf=await new GLTFLoader().parseAsync(await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),'');
 gltf.scene.updateMatrixWorld(true);
 const all=new Box3().setFromObject(gltf.scene,true);
 const body=new Box3();let tris=0,draws=0;
 gltf.scene.traverse(o=>{if(o instanceof Mesh){
   const a=o.geometry.getAttribute('position');tris+=(o.geometry.index?.count??a.count)/3;draws++;
   for(let i=0;i<a.count;i++){const v=new Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(v.z<=.350001)body.expandByPoint(v);}
 }});
 const size=all.getSize(new Vector3()).multiplyScalar(1000),bodySize=body.getSize(new Vector3()).multiplyScalar(1000);
 expect(size.x).toBeCloseTo(1350,2);expect(size.y).toBeCloseTo(2000,2);expect(size.z).toBeCloseTo(1300,2);
 expect(bodySize.x).toBeCloseTo(1350,2);expect(bodySize.y).toBeCloseTo(2000,2);expect(bodySize.z).toBeCloseTo(1000,2);
 expect(all.min.y).toBeCloseTo(0,6);expect(all.getCenter(new Vector3()).z).toBeCloseTo(0,6);expect(tris).toBe(triangles);expect(draws).toBe(4);
 for(const x of [-.55,0,.55])for(const z of [.375,.45,.525,.60,.6375]){
  const hit=new Raycaster(new Vector3(x,.15,z),new Vector3(0,-1,0)).intersectObject(gltf.scene,true)[0];
  expect(hit?.point.y*1000).toBeCloseTo((.65-z)/.3*25,2);
 }
 for(const x of [-.55,-.30,.30,.55])for(const y of [.2,.7,1.4,1.6]){
  const hit=new Raycaster(new Vector3(x,y,.75),new Vector3(0,0,-1)).intersectObject(gltf.scene,true)[0];expect(hit?.point.z*1000).toBeCloseTo(349,2);
 }
 const screen=new Raycaster(new Vector3(.481,1.913,.75),new Vector3(0,0,-1)).intersectObject(gltf.scene,true)[0];
 expect((screen?.object as Mesh)?.material).toBeInstanceOf(MeshStandardMaterial);
 expect(((screen?.object as Mesh)?.material as MeshStandardMaterial).name).toContain('Charcoal');
 expect(builtinManifestForPreset(id,lod)?.dimensionsMm).toEqual({width:1350,depth:1300,height:2000});
});

describe('P0 strict refrigeration offline catalogue',()=>{
 it.each([['hoshizaki-rts90std-front459','near',900,459,800,1384,4],['hoshizaki-rts90std-front459','far',900,459,800,414,4],['hoshizaki-hrf120bt3-handle683','near',1200,683,1910,1864,5],['hoshizaki-hrf120bt3-handle683','far',1200,683,1910,416,5]] as const)('%s %s exact immutable bytes and envelope',async(id,lod,w,d,h,triangles,draws)=>{
 const asset=builtinAssetForPreset(id,lod)!;
 const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
 expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod));
 const model=await new GLTFLoader().parseAsync(buf,'');model.scene.updateMatrixWorld(true);
 const b=new Box3().setFromObject(model.scene,true),size=b.getSize(new Vector3()).multiplyScalar(1000);
 expect(size.x).toBeCloseTo(w,2);expect(size.y).toBeCloseTo(h,2);expect(size.z).toBeCloseTo(d,2);expect(b.min.y).toBeCloseTo(0,6);
 const meshes:Mesh[]=[];model.scene.traverse(o=>{if(o instanceof Mesh)meshes.push(o);});
 expect(meshes).toHaveLength(draws);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
 });
});

describe('P0 BW width variant immutable catalogue',()=>{
 it.each([['maruzen-bw096-bg950','near',900,600,950,1408,2],['maruzen-bw096-bg950','far',900,600,950,248,2],['maruzen-bw156-bg950','near',1500,600,950,1408,2],['maruzen-bw156-bg950','far',1500,600,950,248,2]] as const)('%s %s exact native envelope and batches',async(id,lod,w,d,h,triangles,draws)=>{
  const asset=builtinAssetForPreset(id,lod)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod));
  const model=await new GLTFLoader().parseAsync(buf,'');model.scene.updateMatrixWorld(true);
  const b=new Box3().setFromObject(model.scene,true),size=b.getSize(new Vector3()).multiplyScalar(1000);
  expect(size.x).toBeCloseTo(w,2);expect(size.y).toBeCloseTo(h,2);expect(size.z).toBeCloseTo(d,2);expect(b.min.y).toBeCloseTo(0,6);
  const meshes:Mesh[]=[];model.scene.traverse(o=>{if(o instanceof Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(draws);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
 });
});

describe('P0 RT150 MNCJ immutable catalogue',()=>{
 it.each([['hoshizaki-rt150mncj-handle626','near',1500,626,800,1492,5],['hoshizaki-rt150mncj-handle626','far',1500,626,800,496,5]] as const)('%s %s exact native envelope and batches',async(id,lod,w,d,h,triangles,draws)=>{
  const asset=builtinAssetForPreset(id,lod)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(await authenticateVerifiedNativeAsset(buf)).toEqual(builtinManifestForPreset(id,lod));
  const model=await new GLTFLoader().parseAsync(buf,'');model.scene.updateMatrixWorld(true);
  const b=new Box3().setFromObject(model.scene,true),size=b.getSize(new Vector3()).multiplyScalar(1000);
  expect(size.x).toBeCloseTo(w,2);expect(size.y).toBeCloseTo(h,2);expect(size.z).toBeCloseTo(d,2);expect(b.min.y).toBeCloseTo(0,6);
  const meshes:Mesh[]=[];model.scene.traverse(o=>{if(o instanceof Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(draws);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
 });
});

describe('P0 checkout flat and MBKH4E immutable catalogue',()=>{
 it.each([['storeexpress-61-838-6-1-black-flat-open-h910-reference','near',1200,600,910,956],['storeexpress-61-838-6-1-black-flat-open-h910-reference','far',1200,600,910,392],['maruzen-mbkh4e-handle680-closed','near',770,680,1000,1550],['maruzen-mbkh4e-handle680-closed','far',770,680,1000,462]] as const)('%s %s exact envelope, raw 5 batches',async(id,lod,w,d,h,triangles)=>{
  const asset=builtinAssetForPreset(id,lod)!;const buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  const manifest=builtinManifestForPreset(id,lod)!;
  expect(await authenticateVerifiedNativeAsset(buf)).toEqual(manifest);
  expect(manifest.dimensionScope).toBe(id.startsWith('storeexpress')?'manufacturer-reference-h910-catalog-h900-setting-unverified':'derived-closed-body-with-handle-open-installation-clearance-unverified');
  const model=await new GLTFLoader().parseAsync(buf,'');model.scene.updateMatrixWorld(true);
  const b=new Box3().setFromObject(model.scene,true),size=b.getSize(new Vector3()).multiplyScalar(1000);
  expect(size.x).toBeCloseTo(w,2);expect(size.y).toBeCloseTo(h,2);expect(size.z).toBeCloseTo(d,2);expect(b.min.y).toBeCloseTo(0,6);
  const meshes:Mesh[]=[];model.scene.traverse(o=>{if(o instanceof Mesh)meshes.push(o);});
  expect(meshes).toHaveLength(5);expect(meshes.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0)).toBe(triangles);
 });
});
