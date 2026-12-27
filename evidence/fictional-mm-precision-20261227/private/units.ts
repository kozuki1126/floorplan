export type LengthInputUnit = 'm' | 'mm';

/** m / cm / mm を含む四則演算を安全にメートルへ変換する（eval不使用）。
 * Bare literals use the chosen display/input unit; explicit unit suffixes are converted
 * to that unit before evaluation, so multiplication by bare numeric factors still works. */
export function parseLengthExpression(source: string, defaultUnit: LengthInputUnit = 'm'): number | null {
  const input = source.normalize('NFKC').trim().toLowerCase().replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/');
  const scale = defaultUnit === 'mm' ? .001 : 1;
  if (!input) return null;
  // An authored naked mm decimal is a direct coordinate, not an arithmetic
  // expression. Dividing by the exact integer denominator avoids the extra
  // binary error of multiplying by the approximate constant .001 (1660 -> 1.66).
  // Do not round to display precision, rewrite prior coordinates or alter the
  // existing explicit-unit/general-expression evaluator.
  if (defaultUnit === 'mm' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) {
    const metres = Number(input) / 1000;
    return Number.isFinite(metres) ? metres : null;
  }
  let index = 0;
  const skip = () => { while (/\s/.test(input[index] ?? '')) index += 1; };
  const expression = (): number => {
    let value = term();
    while (true) {
      skip();
      const operator = input[index];
      if (operator !== '+' && operator !== '-') break;
      index += 1;
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  const term = (): number => {
    let value = factor();
    while (true) {
      skip();
      const operator = input[index];
      if (operator !== '*' && operator !== '/') break;
      index += 1;
      const right = factor();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  };
  const factor = (): number => {
    skip();
    if (input[index] === '+' || input[index] === '-') {
      const sign = input[index++] === '-' ? -1 : 1;
      return sign * factor();
    }
    if (input[index] === '(') {
      index += 1;
      const value = expression();
      skip();
      if (input[index] !== ')') throw new Error('閉じ括弧がありません');
      index += 1;
      return value;
    }
    const match = input.slice(index).match(/^(\d+(?:\.\d*)?|\.\d+)\s*(mm|cm|m)?/);
    if (!match) throw new Error('数値が必要です');
    index += match[0].length;
    const value = Number(match[1]);
    return match[2] ? value * ((match[2] === 'mm' ? .001 : match[2] === 'cm' ? .01 : 1) / scale) : value;
  };
  try {
    const value = expression();
    skip();
    return index === input.length && Number.isFinite(value * scale) ? value * scale : null;
  } catch {
    return null;
  }
}

export function formatLengthInput(value: number, unit: LengthInputUnit = 'm'): string {
  const displayed = unit === 'mm' ? value * 1000 : value;
  return Number(displayed.toFixed(unit === 'mm' ? 1 : 4)).toString();
}


/** Presentation-only zone width/depth in metres, using the same authored
 * 0.1 mm input resolution as the length editor. Omit redundant trailing zeros;
 * do not modify geometry or area calculations. */
export function formatZoneDimensions(width: number, depth: number): string {
  const value=(m:number)=>Number.isFinite(m)?formatLengthInput(m,'m'):'—';
  return `${value(width)}×${value(depth)}m`;
}
