import { useEffect, useRef, type ReactNode } from "react";
import { LoaderCircle, X, Inbox, ChevronDown } from "lucide-react";

export function Brand() {
  return (
    <div className="brand">
      <img src="/pilot.svg" alt="" />
      CareerPilot <span>AI</span>
    </div>
  );
}
export function ErrorBox({ error }: { error: string }) {
  return error ? (
    <p role="alert" className="error">
      {error}
    </p>
  ) : null;
}
export function Busy({ text = "Saving…" }: { text?: string }) {
  return (
    <>
      <LoaderCircle size={17} className="spin" />
      {text}
    </>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Inbox size={29} />
      <strong>{title}</strong>
      {children}
    </div>
  );
}
export function Modal({
  title,
  children,
  close,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (!busy && e.target === ref.current) close();
      }}
    >
      <div className="modal-body">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2>{title}</h2>
          <button
            aria-label="Close"
            className="icon-btn"
            onClick={close}
            disabled={busy}
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Select({
  value,
  set,
  choices,
  label,
}: {
  value: string;
  set: (e: string) => void;
  choices: readonly string[];
  label: string;
}) {
  return (
    <div className="select">
      <select
        value={value}
        aria-label={label}
        onChange={(e) => set(e.target.value)}
      >
        {choices.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={15} />
    </div>
  );
}
