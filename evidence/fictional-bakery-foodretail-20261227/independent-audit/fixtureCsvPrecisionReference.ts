/** Proposed standalone formatter, not wired into exporters. No data rounding.
 * Numeric representation only; not physical measurement accuracy or CAD precision.
 * X/Y authored metres: minimum 3 decimals, up to 6 (0.001 mm).
 * Calculated projection mm: up to 3 decimals (0.001 mm).
 * Keep legacy exact integer-mm rows unchanged; retain meaningful fractional source values. */
function finiteFixed(value:number,digits:number,minimum:number):string {
 if(!Number.isFinite(value))throw new RangeError('finite CSV coordinate required');
 let out=value.toFixed(digits);
 if(/[eE]/.test(out))throw new RangeError('unsupported CSV coordinate magnitude');
 if(Number(out)===0)out=(0).toFixed(digits);
 while(out.includes('.')&&out.endsWith('0')&&out.length-out.indexOf('.')-1>minimum)out=out.slice(0,-1);
 return out.endsWith('.')?out.slice(0,-1):out;
}
export const fixtureCsvPositionMetres=(m:number)=>finiteFixed(m,6,3);
export const fixtureCsvProjectedMm=(mm:number)=>finiteFixed(mm,3,0);
export const FIXTURE_CSV_REPRESENTATION_NOTE='XY最大6桁(m)、投影最大3桁(mm)の数値表現。実物・測定精度やDXF精度とは別。';
