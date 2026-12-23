import { useEffect, useId, useRef, useState } from 'react';
import { formatLengthInput, parseLengthExpression, type LengthInputUnit } from '../lib/units';

interface LengthInputProps {
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  title?: string;
  unit?: LengthInputUnit;
}

export function LengthInput({ value, onCommit, min, unit = 'm', title = `数値のみは${unit}、m・cm・mmと四則演算に対応` }: LengthInputProps) {
  const [text, setText] = useState(() => formatLengthInput(value, unit));
  const [invalid, setInvalid] = useState(false);
  const errorId = useId();
  const dirty = useRef(false);
  useEffect(() => { dirty.current = false; setText(formatLengthInput(value, unit)); }, [value, unit]);
  const commit = (raw: string) => {
    if (!dirty.current) return;
    dirty.current = false;
    const parsed = parseLengthExpression(raw, unit);
    setText(formatLengthInput(value, unit));
    if (parsed === null) { setInvalid(true); return; }
    setInvalid(false);
    const next = min === undefined ? parsed : Math.max(min, parsed);
    if (next !== value) onCommit(next);
  };
  return <>
    <input
      className={invalid ? 'invalid' : undefined}
      value={text}
      title={title}
      inputMode="decimal"
      aria-invalid={invalid}
      aria-errormessage={invalid ? errorId : undefined}
      onChange={(event) => { dirty.current = true; setInvalid(false); setText(event.currentTarget.value); }}
      onBlur={(event) => commit(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          dirty.current = false;
          setInvalid(false);
          setText(formatLengthInput(value, unit));
          event.currentTarget.blur();
        }
      }}
    />
    {invalid && <span id={errorId} className="sr-only" role="alert">長さの入力形式が正しくありません。元の値へ戻しました。</span>}
  </>;
}
