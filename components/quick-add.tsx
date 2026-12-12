export function QuickAdd({
  value,
  onChange,
  onSubmit,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="quick-add">
      <textarea
        id="quickAdd"
        rows={1}
        inputMode="text"
        enterKeyHint="go"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="粘贴改枪码、枪名+方案名清单、DG1 分享码或备份 JSON，按回车生成"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            onSubmit();
          }
        }}
      />
      <button className="btn-primary" id="quickAddBtn" type="button" onClick={onSubmit}>
        生成
      </button>
    </div>
  );
}
