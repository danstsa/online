import { useEffect, useRef, useState } from "react";
import { TYPES } from "@/lib/catalog";

export function ConfirmModal({
  open,
  title,
  text,
  okLabel,
  okClass,
  altLabel,
  typeValue,
  requirePassword,
  passwordError,
  busy,
  onCancel,
  onOk,
  onAlt,
}: {
  open: boolean;
  title: string;
  text: string;
  okLabel: string;
  okClass: string;
  altLabel?: string;
  typeValue?: string;
  requirePassword?: boolean;
  passwordError?: string | null;
  busy?: boolean;
  onCancel: () => void;
  onOk: (type?: string, password?: string) => void;
  onAlt?: () => void;
}) {
  const [picked, setPicked] = useState(typeValue || "other");
  const [password, setPassword] = useState("");
  const [prevSyncKey, setPrevSyncKey] = useState(`${open}:${typeValue || ""}:${Boolean(requirePassword)}`);
  const showType = typeValue !== undefined;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const syncKey = `${open}:${typeValue || ""}:${Boolean(requirePassword)}`;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    setPicked(typeValue || "other");
    setPassword("");
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (requirePassword) {
      passwordRef.current?.focus();
    } else {
      cancelRef.current?.focus();
    }
    return () => {
      prev?.focus();
    };
  }, [open, requirePassword]);

  return (
    <div
      className={`overlay${open ? " show" : ""}`}
      id="confirmOverlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmTitle"
      aria-hidden={!open}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="modal" style={{ width: "min(420px,100%)" }}>
        <h3 id="confirmTitle">{title}</h3>
        <p className="sub" id="confirmText">
          {text}
        </p>
        <label id="confirmTypeWrap" htmlFor="confirmType" hidden={!showType}>
          枪械种类
          <select
            id="confirmType"
            value={picked}
            onChange={(event) => setPicked(event.target.value)}
          >
            {TYPES.filter((entry) => entry.id !== "all").map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        {requirePassword ? (
          <label htmlFor="confirmPassword">
            彻底删除密码
            <input
              ref={passwordRef}
              id="confirmPassword"
              type="password"
              autoComplete="current-password"
              placeholder="输入彻底删除密码"
              value={password}
              disabled={busy}
              onChange={(event) => setPassword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !busy) {
                  event.preventDefault();
                  onOk(showType ? picked : undefined, password);
                }
              }}
            />
            {passwordError ? <span className="modal-error">{passwordError}</span> : null}
          </label>
        ) : null}
        <div className="modal-ops">
          <button ref={cancelRef} id="confirmCancel" type="button" disabled={busy} onClick={onCancel}>
            取消
          </button>
          <button id="confirmAlt" type="button" hidden={!altLabel} disabled={busy} onClick={onAlt}>
            {altLabel || "合并"}
          </button>
          <button
            id="confirmOk"
            type="button"
            className={okClass}
            disabled={busy}
            onClick={() => onOk(showType ? picked : undefined, requirePassword ? password : undefined)}
          >
            {busy ? "验证中..." : okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
