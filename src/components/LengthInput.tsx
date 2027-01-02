import { useEffect, useId, useRef, useState } from 'react';
import { formatLengthInput, parseLengthExpression } from '../lib/units';

interface LengthInputProps {
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  rejectBelowMin?: boolean;
  title?: string;
}
type LengthEditSession = {
  baseValue: number;
  text: string;
  active: boolean;
  composing: boolean;
  cancelBlur: boolean;
};
function freshSession(value: number, active = false): LengthEditSession {
  return { baseValue: value, text: formatLengthInput(value), active, composing: false, cancelBlur: false };
}

export function LengthInput({ value, onCommit, min, rejectBelowMin = false, title = 'm・cm・mmと四則演算に対応' }: LengthInputProps) {
  const [text, setText] = useState(() => formatLengthInput(value));
  const [error, setError] = useState<'format' | 'minimum' | null>(null);
  const invalid = error !== null;
  const session = useRef(freshSession(value));
  const errorId = useId();
  // A parent update supersedes the current draft. Never apply a draft against
  // a different authoritative value, even before this passive effect runs.
  useEffect(() => {
    session.current = freshSession(value, session.current.active);
    setText(session.current.text);
    setError(null);
  }, [value]);
  const reset = () => {
    session.current = freshSession(value);
    setText(session.current.text);
  };
  const change = (next: string) => {
    if (!session.current.active) return;
    session.current.text = next;
    setError(null);
    setText(next);
  };
  const commit = () => {
    const edit = session.current;
    // Escape and an interrupted IME composition are synchronous cancellation
    // receipts; React's setState is not a blur/commit barrier.
    if (!edit.active || edit.cancelBlur || edit.composing || edit.baseValue !== value) {
      reset();
      return;
    }
    const proposedText = edit.text;
    const unchanged = proposedText === formatLengthInput(edit.baseValue);
    reset();
    // Focus/blur alone must not round a high-precision source value or clamp
    // an unset/minimum field. Only an explicit changed expression can commit.
    if (unchanged) return;
    const parsed = parseLengthExpression(proposedText);
    if (parsed === null) {
      setError('format');
      return;
    }
    if (rejectBelowMin && min !== undefined && parsed < min) {
      setError('minimum');
      return;
    }
    setError(null);
    const next = min === undefined || rejectBelowMin ? parsed : Math.max(min, parsed);
    if (next !== value) onCommit(next);
  };

  const errorMessage = error === 'minimum'
    ? `${(min ?? 0) * 1000}mm以上。元の値を保持しました。`
    : '長さの入力形式が正しくありません。元の値へ戻しました。';
  const input = <input
      className={invalid ? 'invalid' : undefined}
      value={text}
      title={title}
      inputMode="decimal"
      aria-invalid={invalid}
      aria-errormessage={invalid ? errorId : undefined}
      onFocus={() => {
        session.current = freshSession(value, true);
        setText(session.current.text);
      }}
      onChange={(event) => change(event.target.value)}
      onCompositionStart={() => { if (session.current.active) session.current.composing = true; }}
      onCompositionEnd={(event) => {
        if (!session.current.active || session.current.cancelBlur || session.current.baseValue !== value) return;
        session.current.composing = false;
        change(event.currentTarget.value);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (session.current.composing || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          session.current.cancelBlur = true;
          setError(null);
          setText(formatLengthInput(value));
          event.currentTarget.blur();
        }
      }}
    />;
  // Opening fields opt into a visible minimum-error receipt instead of
  // silently replacing the typed value with a different valid dimension.
  // Keep the wrapper mounted across error changes so retry focus is stable.
  if (rejectBelowMin) return <span style={{ display: 'flex', flexDirection: 'column', flex: '1 1 0', minWidth: 0 }}>
    {input}
    {invalid && <span id={errorId} role="alert" style={{ fontSize: 11, lineHeight: 1.3, color: 'var(--danger)', overflowWrap: 'anywhere' }}>{errorMessage}</span>}
  </span>;
  return <>
    {input}
    {invalid && <span id={errorId} className="sr-only" role="alert">{errorMessage}</span>}
  </>;
}
