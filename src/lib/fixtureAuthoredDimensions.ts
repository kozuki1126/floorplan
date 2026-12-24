/** Registered (authored) fixture dimensions only. Do not use for architectural
 * dimensions, coordinate/projection metadata, or inferred geometry. */
export const fixtureAuthoredMm=(metres:number):number=>Number((metres*1000).toFixed(6));
export function hasFractionalAuthoredMm(metres:number|undefined):boolean {
  if(metres===undefined||!Number.isFinite(metres))return false;
  const mm=fixtureAuthoredMm(metres);
  return Number.isFinite(mm)&&!Number.isInteger(mm);
}
