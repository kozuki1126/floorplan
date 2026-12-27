/** Fixture CSV numeric representation only. No authored-data rounding.
 * Numeric representation only; not physical measurement accuracy or CAD precision.
 * X/Y authored metres: minimum 3 decimals, up to 6 (0.001 mm).
 * Calculated projection mm: up to 3 decimals (0.001 mm).
 * Keep legacy exact integer-mm rows unchanged; retain meaningful fractional source values. */
function finiteFixed(value:number,digits:number,minimum:number,label:string):string {
 if(!Number.isFinite(value))throw new RangeError(label+'が有限数ではないため出力できません');
 let out=value.toFixed(digits);
 if(/[eE]/.test(out))throw new RangeError(label+'の値がCSV数値表記範囲外です');
 if(Number(out)===0)out=(0).toFixed(digits);
 while(out.includes('.')&&out.endsWith('0')&&out.length-out.indexOf('.')-1>minimum)out=out.slice(0,-1);
 return out.endsWith('.')?out.slice(0,-1):out;
}
export const fixtureCsvPositionMetres=(m:number,label='什器XY座標')=>finiteFixed(m,6,3,label);
export const fixtureCsvProjectedMm=(mm:number,label='什器平面投影')=>finiteFixed(mm,3,0,label);
export const FIXTURE_CSV_REPRESENTATION_NOTE='XY最大6桁(m)、投影最大3桁(mm)の数値表現。実物・測定精度やDXF精度とは別。';
