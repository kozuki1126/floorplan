import * as THREE from 'three';

/** Authored visual reference only, in the legacy leaf's exact local envelope.
 * Stiles span full height; top/bottom rails fill inner span; pane fills inner
 * rectangle with no coplanar duplicate surfaces. Not a product/optical spec. */
export function buildGlazedDoorLeafReference3D(width:number,height:number,depth:number,frame:THREE.Material,pane:THREE.Material):THREE.Group{
 if(![width,height,depth].every(value=>Number.isFinite(value)&&value>0))throw new Error('Invalid glazed door reference envelope');
 const stile=Math.min(.045,width*.18,height*.18);
 const top=stile,bottom=Math.min(.070,height*.24,width*.22);
 const innerWidth=width-2*stile,innerHeight=height-top-bottom;
 const paneDepth=Math.min(.008,depth*.35);
 const root=new THREE.Group();
 const add=(role:string,w:number,h:number,d:number,x:number,y:number,material:THREE.Material,isPane=false)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.name='Opening_DoorGlazed_'+role;
  mesh.userData={doorLeafGlazedReferenceRole:role};
  mesh.position.set(x,y,0);mesh.castShadow=!isPane;
  if(isPane)mesh.renderOrder=4;
  root.add(mesh);
 };
 add('stile-left',stile,height,depth,-width/2+stile/2,0,frame);
 add('stile-right',stile,height,depth,width/2-stile/2,0,frame);
 add('rail-top',innerWidth,top,depth,0,height/2-top/2,frame);
 add('rail-bottom',innerWidth,bottom,depth,0,-height/2+bottom/2,frame);
 add('pane',innerWidth,innerHeight,paneDepth,0,(bottom-top)/2,pane,true);
 return root;
}
