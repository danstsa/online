import { useState } from "react";
import { TYPES } from "@/lib/catalog";

export function ConfirmModal({
  open,
  title,
  text,
  okLabel,
  okClass,
  altLabel,
  typeValue,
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
  onCancel: () => void;
  onOk: (type?: string) => void;
  onAlt?: () => void;
}) {
  const [picked, setPicked] = useState(typeValue || "other");
  const showType = typeValue !== undefined;

  return (
    <div
      className={`overlay${open ? " show" : ""}`}
      id="confirmOverlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="modal" style={{ width: "min(420px,100%)" }}>
        <h3 id="confirmTitle">{title}</h3>
        <p className="sub" id="confirmText">
          {text}
        </p>
        <label id="confirmTypeWrap" hidden={!showType}>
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
        <div className="modal-ops">
          <button id="confirmCancel" type="button" onClick={onCancel}>
            取消
          </button>
          <button id="confirmAlt" type="button" hidden={!altLabel} onClick={onAlt}>
            {altLabel || "合并"}
          </button>
          <button id="confirmOk" type="button" className={okClass} onClick={() => onOk(showType ? picked : undefined)}>
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
