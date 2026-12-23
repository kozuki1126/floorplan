import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type AppDialogTone = 'neutral' | 'warning' | 'danger';

export interface AppDialogCopy {
  title: string;
  message: string;
  detail?: string;
  impact?: string;
  recovery?: string;
  tone?: AppDialogTone;
  confirmLabel?: string;
  cancelLabel?: string;
}

export interface AppPromptOptions extends AppDialogCopy {
  fieldLabel: string;
  defaultValue?: string;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
}

type DialogRequest =
  | ({ kind: 'alert' } & AppDialogCopy)
  | ({ kind: 'confirm' } & AppDialogCopy)
  | ({ kind: 'prompt' } & AppPromptOptions);

type DialogResult = boolean | string | null;

interface PendingDialog {
  id: number;
  request: DialogRequest;
  resolve: (result: DialogResult) => void;
  returnFocus: HTMLElement | null;
}

export interface AppDialogController {
  alert: (options: AppDialogCopy) => Promise<void>;
  confirm: (options: AppDialogCopy) => Promise<boolean>;
  prompt: (options: AppPromptOptions) => Promise<string | null>;
  open: boolean;
  portal: ReactNode;
}

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';

/**
 * A single, queued application-dialog boundary. It intentionally exposes
 * promise-based methods so callers never depend on browser-blocking dialogs.
 */
export function useAppDialog(): AppDialogController {
  const [active, setActive] = useState<PendingDialog | null>(null);
  const activeRef = useRef<PendingDialog | null>(null);
  const queueRef = useRef<PendingDialog[]>([]);
  const idRef = useRef(0);
  const mountedRef = useRef(true);

  const enqueue = useCallback(<Result extends DialogResult>(request: DialogRequest): Promise<Result> => (
    new Promise<Result>((resolve) => {
      const pending: PendingDialog = {
        id: ++idRef.current,
        request,
        resolve: resolve as (result: DialogResult) => void,
        returnFocus: activeRef.current?.returnFocus
          ?? (typeof document === 'undefined' ? null : document.activeElement instanceof HTMLElement ? document.activeElement : null),
      };
      if (activeRef.current) {
        queueRef.current.push(pending);
      } else {
        activeRef.current = pending;
        setActive(pending);
      }
    })
  ), []);

  const settle = useCallback((id: number, result: DialogResult) => {
    const current = activeRef.current;
    if (!current || current.id !== id) return;
    current.resolve(result);
    const next = queueRef.current.shift() ?? null;
    activeRef.current = next;
    if (mountedRef.current) setActive(next);
    if (!next && current.returnFocus?.isConnected) {
      requestAnimationFrame(() => {
        if (!activeRef.current) current.returnFocus?.focus({ preventScroll: true });
      });
    }
  }, []);

  useEffect(() => {
    // React Strict Mode intentionally runs setup -> cleanup -> setup in
    // development. Restore the flag in every setup so a later settle can
    // always remove the portal instead of resolving only the hidden promise.
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const pending = [activeRef.current, ...queueRef.current].filter((item): item is PendingDialog => item !== null);
      activeRef.current = null;
      queueRef.current = [];
      pending.forEach((item) => item.resolve(item.request.kind === 'confirm' ? false : null));
    };
  }, []);

  const alert = useCallback(async (options: AppDialogCopy) => {
    await enqueue<null>({ ...options, kind: 'alert' });
  }, [enqueue]);
  const confirm = useCallback((options: AppDialogCopy) => enqueue<boolean>({ ...options, kind: 'confirm' }), [enqueue]);
  const prompt = useCallback((options: AppPromptOptions) => enqueue<string | null>({ ...options, kind: 'prompt' }), [enqueue]);

  return {
    alert,
    confirm,
    prompt,
    open: active !== null,
    portal: <AppDialogPortal pending={active} onSettle={settle} />,
  };
}

interface AppDialogPortalProps {
  pending: PendingDialog | null;
  onSettle: (id: number, result: DialogResult) => void;
}

function AppDialogPortal({ pending, onSettle }: AppDialogPortalProps) {
  if (!pending || typeof document === 'undefined') return null;
  return createPortal(<AppDialogPanel pending={pending} onSettle={(result) => onSettle(pending.id, result)} />, document.body);
}

interface AppDialogPanelProps {
  pending: Pick<PendingDialog, 'id' | 'request'>;
  onSettle: (result: DialogResult) => void;
}

/** Exported separately to keep the semantic contract testable without a DOM. */
export function AppDialogPanel({ pending, onSettle }: AppDialogPanelProps) {
  const { request } = pending;
  const dialogRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const initialButtonRef = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState(request.kind === 'prompt' ? request.defaultValue ?? '' : '');
  const titleId = `app-dialog-title-${pending.id}`;
  const descriptionId = `app-dialog-description-${pending.id}`;
  const detailId = `app-dialog-detail-${pending.id}`;
  const impactId = `app-dialog-impact-${pending.id}`;
  const validationId = `app-dialog-validation-${pending.id}`;
  const describedBy = [
    descriptionId,
    request.detail ? detailId : null,
    request.impact || request.recovery ? impactId : null,
  ].filter((id): id is string => Boolean(id)).join(' ');
  const requiredError = request.kind === 'prompt' && request.required && value.trim().length === 0
    ? `${request.fieldLabel}を入力してください。`
    : null;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (request.kind === 'prompt') {
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
      } else {
        initialButtonRef.current?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pending.id, request.kind]);

  const cancel = () => onSettle(request.kind === 'confirm' ? false : null);
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (request.kind === 'prompt') {
      if (requiredError) return;
      onSettle(value);
    } else if (request.kind === 'confirm') {
      onSettle(true);
    } else {
      onSettle(null);
    }
  };
  const trapFocus = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
      .filter((item) => item.offsetParent !== null || item === document.activeElement);
    if (focusable.length === 0) {
      event.preventDefault();
      dialogRef.current?.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  const tone = request.tone ?? 'neutral';
  const tag = request.kind === 'prompt'
    ? '入力'
    : request.kind === 'alert'
      ? tone === 'danger' ? '重要なお知らせ' : 'お知らせ'
      : tone === 'danger' ? '重要な確認' : '確認';
  const confirmLabel = request.confirmLabel ?? (request.kind === 'alert' ? '閉じる' : '続行');
  const cancelLabel = request.cancelLabel ?? 'キャンセル';

  return (
    <div className="app-dialog-backdrop" data-dialog-kind={request.kind}>
      <section
        ref={dialogRef}
        className={`app-dialog app-dialog-${tone}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        onKeyDown={trapFocus}
      >
        <form onSubmit={submit}>
          <header className="app-dialog-header">
            <span className="app-dialog-tag">{tag}</span>
            <h2 id={titleId}>{request.title}</h2>
          </header>
          <div className="app-dialog-body">
            <p id={descriptionId} className="app-dialog-message">{request.message}</p>
            {request.detail && <p id={detailId} className="app-dialog-detail">{request.detail}</p>}
            {(request.impact || request.recovery) && (
              <dl id={impactId} className="app-dialog-impact">
                {request.impact && <><dt>影響</dt><dd>{request.impact}</dd></>}
                {request.recovery && <><dt>復旧</dt><dd>{request.recovery}</dd></>}
              </dl>
            )}
            {request.kind === 'prompt' && (
              <label className="app-dialog-field">
                <span>{request.fieldLabel}{request.required && <em>必須</em>}</span>
                <input
                  ref={inputRef}
                  value={value}
                  maxLength={request.maxLength ?? 120}
                  placeholder={request.placeholder}
                  aria-invalid={requiredError ? 'true' : undefined}
                  aria-describedby={requiredError ? validationId : undefined}
                  aria-errormessage={requiredError ? validationId : undefined}
                  onChange={(event) => setValue(event.target.value)}
                />
                <small id={validationId} aria-live="polite">{requiredError ?? `最大${request.maxLength ?? 120}文字`}</small>
              </label>
            )}
          </div>
          <footer className="app-dialog-actions">
            {request.kind !== 'alert' && (
              <button ref={initialButtonRef} type="button" className="secondary" onClick={cancel}>{cancelLabel}</button>
            )}
            <button
              ref={request.kind === 'alert' ? initialButtonRef : undefined}
              type="submit"
              className={tone === 'danger' ? 'primary app-dialog-danger-action' : 'primary'}
              disabled={Boolean(requiredError)}
            >
              {confirmLabel}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
