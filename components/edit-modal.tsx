import { useEffect, useRef, useState } from "react";
import { TYPES, dictionaryWeapon } from "@/lib/catalog";
import { chooseType } from "@/lib/plans";
import { normalizePrice } from "@/lib/prices";
import type { Plan, TypeOverrides } from "@/lib/types";

export function EditModal({
  item,
  typeOverrides,
  onClose,
  onSave,
  onDelete,
}: {
  item: Plan | null;
  typeOverrides: TypeOverrides;
  onClose: () => void;
  onSave: (draft: { name: string; type: string; price: string; note: string; code: string; hipfire: boolean }) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(item?.name || "");
  const [type, setType] = useState(item?.type || "other");
  const [price, setPrice] = useState(item?.price || "");
  const [note, setNote] = useState(item?.note || "");
  const [hipfire, setHipfire] = useState(item?.hipfire === true);
  const [code, setCode] = useState(item?.code || "");
  const nameAtFocus = useRef(item?.name || "");
  const nameInputRef = useRef<HTMLInputElement>(null);
  const open = !!item;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    nameInputRef.current?.focus();
    return () => {
      prev?.focus();
    };
  }, [open]);

  return (
    <div
      className={`overlay${open ? " show" : ""}`}
      id="editOverlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editTitle"
      aria-hidden={!open}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" style={{ width: "min(520px,100%)" }}>
        <h3 id="editTitle">编辑方案</h3>
        <p className="sub">每条改枪码都可以单独改枪名、分类、价格和备注。</p>
        <div className="form-grid">
          <div>
            <label htmlFor="editName">枪械名称</label>
            <input
              ref={nameInputRef}
              className="field"
              id="editName"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={name}
              onChange={(event) => setName(event.target.value)}
              onFocus={() => {
                nameAtFocus.current = name;
              }}
              onBlur={() => {
                if (name === nameAtFocus.current) return;
                const known = dictionaryWeapon(name);
                const nextName = known ? known.name : name;
                if (nextName !== name) setName(nextName);
                setType(chooseType({ name: nextName.trim(), code, hint: type }, typeOverrides));
              }}
            />
          </div>
          <div>
            <label htmlFor="editType">枪械种类</label>
            <select id="editType" value={type} onChange={(event) => setType(event.target.value)}>
              {TYPES.filter((entry) => entry.id !== "all").map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="editPrice">价格</label>
            <input
              className="field"
              id="editPrice"
              inputMode="decimal"
              placeholder="例如 30w，可留空"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              onBlur={(event) => setPrice(normalizePrice(event.target.value))}
            />
          </div>
          <div>
            <label htmlFor="editNote">备注</label>
            <input className="field" id="editNote" placeholder="可选" value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <div>
            <label htmlFor="editHipfire">瞄准方式</label>
            <select id="editHipfire" value={hipfire ? "hipfire" : "ads"} onChange={(event) => setHipfire(event.target.value === "hipfire")}>
              <option value="ads">开镜</option>
              <option value="hipfire">腰射</option>
            </select>
          </div>
        </div>
        <label htmlFor="editCode">改枪码</label>
        <textarea id="editCode" style={{ minHeight: 120 }} value={code} onChange={(event) => setCode(event.target.value)} />
        <div className="modal-ops">
          <button id="deleteEdit" className="btn-del" type="button" style={{ marginRight: "auto" }} onClick={onDelete}>
            删除
          </button>
          <button id="cancelEdit" type="button" onClick={onClose}>
            取消
          </button>
          <button className="btn-primary" id="saveEdit" type="button" onClick={() => onSave({ name, type, price, note, code, hipfire })}>
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
