/** Developer build gate, independent of editable document state and Vite .env
 * discovery. Only the exact process flag literal "1" can enable the private
 * W5 input-package reference. Existing alternate pilot components have not
 * been ported; any combined explicit enablement fails configuration closed. */
export function resolvePrivateWalkthroughBuildV4(env:Readonly<Record<string,string|undefined>>):boolean{
 const enabled=env.VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE==='1';
 if(enabled&&(env.VITE_FLOOR_POINT_PLACEMENT_PILOT==='1'||env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1'))
  throw Error('Private W5 package cannot be combined with floor-point or fictional-catalog pilots.');
 return enabled;
}
// Injected only by vite.config.ts from the explicit developer process flag.
// Missing define (non-Vite consumers) fails closed, never reads user storage.
declare const __FLOORPLAN_PRIVATE_W5_V4__:boolean|undefined;
export const PRIVATE_W5_ENABLED_V4=typeof __FLOORPLAN_PRIVATE_W5_V4__!=='undefined'&&__FLOORPLAN_PRIVATE_W5_V4__===true;
