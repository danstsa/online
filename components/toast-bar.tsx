export function ToastBar({ text, undo, onUndo }: { text: string; undo: boolean; onUndo: () => void }) {
  return (
    <div className={`toast${text ? " show" : ""}`} id="toast" role="status">
      <span id="toastText">{text}</span>
      <button type="button" id="undoBtn" hidden={!undo} onClick={onUndo}>
        撤回
      </button>
    </div>
  );
}
