import { useEffect, useId, useState } from 'react';
import { formatLengthInput, parseLengthExpression } from '../lib/units';

interface LengthInputProps {
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  title?: string;
}

export function LengthInput({ value, onCommit, min, title = 'm・cm・mmと四則演算に対応' }: LengthInputProps) {
  const [text, setText] = useState(() => formatLengthInput(value));
  const [invalid, setInvalid] = useState(false);
  const errorId = useId();
  useEffect(() => setText(formatLengthInput(value)), [value]);
  const commit = () => {
    const parsed = parseLengthExpression(text);
    if (parsed === null) {
      setInvalid(true);
      setText(formatLengthInput(value));
      return;
    }
    setInvalid(false);
    onCommit(min === undefined ? parsed : Math.max(min, parsed));
  };
  return <>
    <input
      className={invalid ? 'invalid' : undefined}
      value={text}
      title={title}
      inputMode="decimal"
      aria-invalid={invalid}
      aria-errormessage={invalid ? errorId : undefined}
      onChange={(event) => { setInvalid(false); setText(event.target.value); }}
      onBlur={commit}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { setInvalid(false); setText(formatLengthInput(value)); event.currentTarget.blur(); } }}
    />
    {invalid && <span id={errorId} className="sr-only" role="alert">長さの入力形式が正しくありません。元の値へ戻しました。</span>}
  </>;
}
