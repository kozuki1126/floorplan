/** A direct footprint geometry witness; not a certificate for every child extent. */
export type FitWitnessRect2D=Readonly<{left:number;top:number;right:number;bottom:number}>;
export type FitWitnessBox2D=Readonly<{x:number;y:number;width:number;height:number}>;
export type FitWitnessMatrix2D=Readonly<{a:number;b:number;c:number;d:number;e:number;f:number}>;
export type FitWitnessPose2D=Readonly<{x:number;y:number;scale:number}>;
const EPS=0.1; // Internal stale-layout detection only; never a public pixel acceptance tolerance.
const finite=(values:readonly number[])=>values.every(Number.isFinite);
const within=(a:number,b:number)=>Math.abs(a-b)<=EPS;
export function footprintFitWitness2D(root:FitWitnessMatrix2D|null,actual:FitWitnessRect2D,local:FitWitnessBox2D,view:FitWitnessPose2D):'coherent'|'stale'|'unsupported'{
  if(!root||!finite([root.a,root.b,root.c,root.d,root.e,root.f])||root.a!==1||root.d!==1||root.b!==0||root.c!==0)return 'unsupported';
  if(!finite([actual.left,actual.top,actual.right,actual.bottom,local.x,local.y,local.width,local.height,view.x,view.y,view.scale])||local.width<=0||local.height<=0||view.scale<=0)return 'unsupported';
  const left=root.e+view.x+local.x*view.scale,top=root.f+view.y+local.y*view.scale;
  const right=left+local.width*view.scale,bottom=top+local.height*view.scale;
  return within(actual.left,left)&&within(actual.top,top)&&within(actual.right,right)&&within(actual.bottom,bottom)?'coherent':'stale';
}
