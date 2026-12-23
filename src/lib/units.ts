/** m / cm / mm を含む四則演算を安全にメートルへ変換する（eval不使用）。 */
export function parseLengthExpression(source: string): number | null {
  const input = source.trim().toLowerCase().replace(/，/g, ',').replace(/,/g, '');
  if (!input) return null;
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
    return value * (match[2] === 'mm' ? 0.001 : match[2] === 'cm' ? 0.01 : 1);
  };
  try {
    const value = expression();
    skip();
    return index === input.length && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function formatLengthInput(value: number): string {
  return Number(value.toFixed(4)).toString();
}

