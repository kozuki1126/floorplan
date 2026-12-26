/** Diagnostic-only BL007 Near source-cavity response. Never import into App.
 * One verified cloned white-paper material, original geometry and direct/specular terms unchanged.
 * The 40mm falloff / 18% bound are illustrative contact cues, not measured BRDF/lighting.
 */
export const ID='storeexpress-61-830-2-1-white-cutaway-h900-reference';
export const SHA='5b91d0c30f763b310abb7e4ac5f8f79f28bf9b40ee2dd98e62f7c26e2e6eb15a';
export const SHELVES=Object.freeze([[-.5779,-.0101,.31],[.0101,.5779,.31],[-.5779,-.0101,.55]].map(Object.freeze));
export const RULE=Object.freeze({nearDistanceM:.040,maxIndirectAttenuation:.18,frontExclusionM:.03,edgeClearanceM:.0001,scope:'invented preview contact scale, exact authored geometry not real material'});
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const check=(x,msg)=>{if(!x)throw Error(msg)};
export function cavityFactor(p,n){
 if(!p.every(Number.isFinite)||!n.every(Number.isFinite)||n[1]<.999||p[2]<-.278901||p[2]>.267)return 1;
 const row=SHELVES.find(([x0,x1,y])=>Math.abs(p[1]-y)<.000001&&p[0]>=x0-.000001&&p[0]<=x1+.000001);
 if(!row)return 1;
 const [x0,x1]=row,d=Math.max(0,Math.min(p[0]-x0+.0001,x1-p[0]+.0001,p[2]+.279));
 const q=Math.min(1,d/.040),front=Math.max(0,Math.min(1,(p[2]-.237)/.030));return 1-.18*(1-q*q*(3-2*q))*(1-front*front*(3-2*front));
}
/** caller must have fetched exact raw SHA and invoked production verified loader,
 * and must verify fixture/package/geometry in actual independent receipt before use.
 * No change to any authorized loader or renderer settings.
 */
export function createBl007CavityLease(THREE,root,rawSha){
 const d=root.userData;check(rawSha===SHA&&d.importedAssetVerifiedPresetId===ID&&d.importedAssetVerifiedSha256===SHA&&d.importedAssetVerifiedLod==='near'&&d.importedAssetScalePolicy==='manufacturer-envelope-native'&&d.importedAssetUniformScaleMicrounits===1000000&&d.importedAssetRenderedTriangleCount===3624&&d.importedAssetRenderableMeshCount===4,'exact source loader identity');
 const roles=new Map();root.traverse(m=>{if(!m.isMesh)return;check(!roles.has(m.name),'unique source role');roles.set(m.name,m)});
 check(same([...roles.keys()].sort(),['dark_fittings','silver_lock','white_melamine','white_paper']),'exact source roles');
 const mesh=roles.get('white_paper'),source=mesh.material,g=mesh.geometry;check(source instanceof THREE.MeshStandardMaterial&&!(source instanceof THREE.MeshPhysicalMaterial)&&source.name==='white_paper'&&source.metalness===0&&Math.abs(source.roughness-.64)<1e-6&&source.opacity===1&&!source.transparent&&source.side===THREE.DoubleSide&&!source.vertexColors&&!Object.values(source).some(x=>x instanceof THREE.Texture)&&source.onBeforeCompile===THREE.Material.prototype.onBeforeCompile&&source.customProgramCacheKey===THREE.Material.prototype.customProgramCacheKey,'exact no texture dielectric source, no prior shader override');
 check(g.index?.count===796*3&&g.getAttribute('position')?.itemSize===3&&g.getAttribute('normal')?.itemSize===3&&!g.getAttribute('color'),'exact raw material geometry');
 const pos=g.getAttribute('position'),nor=g.getAttribute('normal');
 // Four corner source points per known shelf-top, no invented surface.
 for(const [x0,x1,y]of SHELVES){const expected=[[x0,y,-.2789],[x1,y,-.2789],[x0,y,.297],[x1,y,.297]];
  for(const v of expected){let found=false;for(let k=0;k<pos.count;k++){if(Math.abs(pos.getX(k)-v[0])<1e-6&&Math.abs(pos.getY(k)-v[1])<1e-6&&Math.abs(pos.getZ(k)-v[2])<1e-6&&nor.getY(k)>.9999){found=true;break}}check(found,'exact shelf plane corners');}
 }
 const before=source,clone=source.clone();let compiled=0,active=false,disposed=false;
 clone.customProgramCacheKey=()=> 'diagnostic-bl007-white-paper-indirect-cavity-v1';
 clone.onBeforeCompile=(shader)=>{
  const v='#include <begin_vertex>',f='#include <aomap_fragment>';
  check(shader.vertexShader.split(v).length===2&&shader.fragmentShader.split(f).length===2,'actual Three shader insertion point exact');
  shader.vertexShader='varying vec3 vBl007CavityP; varying float vBl007CavityNy;\n'+shader.vertexShader.replace(v,v+'\n vBl007CavityP = position; vBl007CavityNy = normal.y;');
  shader.fragmentShader='varying vec3 vBl007CavityP; varying float vBl007CavityNy;\n'+shader.fragmentShader.replace(f,f+`
   // Shelf-top authored local coordinate; excludes front edge, side and exterior.
   vec3 cp=vBl007CavityP; float cavityD=1.0;
   if(vBl007CavityNy>=0.999 && cp.z>=-0.278901 && cp.z<=0.267) {
    bool hi=abs(cp.y-0.55)<0.000001, low=abs(cp.y-0.31)<0.000001;
    if((hi||low)&&cp.x>=-0.577901&&cp.x<=-0.010099)
      cavityD=min(min(cp.x+0.578, -0.010-cp.x),cp.z+0.279);
    else if(low&&cp.x>=0.010099&&cp.x<=0.577901)
      cavityD=min(min(cp.x-0.010,0.578-cp.x),cp.z+0.279);
   }
   // No change to directDiffuse/directSpecular/indirectSpecular/geometry.
   reflectedLight.indirectDiffuse *= (1.0-0.18*(1.0-smoothstep(0.0,0.040,max(0.0,cavityD)))*(1.0-smoothstep(0.237,0.267,cp.z)));
  `);
  compiled++;
 };
 return {original:before,candidate:clone,mesh,activate(){check(!disposed&&!active&&mesh.material===before,'exact fresh source');mesh.material=clone;clone.needsUpdate=true;active=true;},restore(){check(active&&!disposed&&mesh.material===clone,'restore source ownership');mesh.material=before;active=false;clone.dispose();disposed=true;},dispose(){if(disposed)return;if(active){mesh.material=before;active=false}clone.dispose();disposed=true;},audit(){return {compiled,active,disposed,sourceSame:mesh.material===before,geometrySame:mesh.geometry===g,rule:RULE};}};
}

