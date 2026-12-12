import Link from "next/link";
import type { ReactNode } from "react";
import type { CloudStatus } from "@/lib/cloud-sync";

const CLOUD_LABEL: Record<CloudStatus, string> = {
  local: "本机存储",
  syncing: "同步中...",
  synced: "云端已同步",
  error: "同步异常",
};

export function HeaderBar({
  planCount,
  gunCount,
  cloudStatus = "local",
  query,
  onQuery,
  onImport,
  onExport,
  menuOpen,
  onToggleMenu,
  onCopyAll,
  onRestore,
  onShareView,
  onRetype,
  onClear,
  backupDue,
  unsaved,
  stale,
  updateReady,
  summary,
  onBackupNow,
  onSnooze,
  onUnsavedExport,
  onReload,
  onUpdate,
  onDismissSummary,
  quick,
  file,
}: {
  planCount: number;
  gunCount: number;
  cloudStatus?: CloudStatus;
  query: string;
  onQuery: (value: string) => void;
  onImport: () => void;
  onExport: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCopyAll: () => void;
  onRestore: () => void;
  onShareView: () => void;
  onRetype: () => void;
  onClear: () => void;
  backupDue: boolean;
  unsaved: boolean;
  stale: boolean;
  updateReady: boolean;
  summary: string;
  onBackupNow: () => void;
  onSnooze: () => void;
  onUnsavedExport: () => void;
  onReload: () => void;
  onUpdate: () => void;
  onDismissSummary: () => void;
  quick: ReactNode;
  file: ReactNode;
}) {
  return (
    <header>
      <div className="head-glow" aria-hidden="true" />
      <div className="head-top">
        <div className="brand">
          <Link href="/" className="logo" title="返回网站首页" aria-label="返回网站首页">
            Δ
          </Link>
          <div>
            <h1>三角洲改枪台</h1>
            <p>烽火地带改枪码台 · 自动分类归档</p>
          </div>
        </div>
        <div className="stats" id="stats">
          <span className="pill">方案 {planCount}</span>
          <span className="pill">枪种 {gunCount}</span>
          <span className={`pill pill-sync${cloudStatus === "error" ? " err" : ""}${cloudStatus === "synced" ? " ok" : ""}`}>
            {CLOUD_LABEL[cloudStatus]}
          </span>
        </div>
        <div className="actions">
          <button className="btn-ghost" id="importBtn" type="button" title="支持 JSON 备份和 txt 清单，只添加还没有的方案" onClick={onImport}>
            合并导入
          </button>
          <button className="btn-ghost" id="exportBtn" type="button" onClick={onExport}>
            导出
          </button>
          {file}
          <div className="more">
            <button className="btn-ghost" id="moreBtn" type="button" aria-expanded={menuOpen} aria-haspopup="true" onClick={onToggleMenu}>
              更多
            </button>
            <div className="more-menu" id="moreMenu" hidden={!menuOpen}>
              <button type="button" id="copyAllBtn" onClick={onCopyAll}>
                复制全部数据
              </button>
              <button type="button" id="restoreBtn" onClick={onRestore}>
                用备份恢复
              </button>
              <button type="button" id="shareViewBtn" onClick={onShareView}>
                分享当前结果
              </button>
              <button type="button" id="retypeBtn" onClick={onRetype}>
                归类
              </button>
              <button type="button" id="clearBtn" onClick={onClear}>
                清空
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="notice" id="backupBar" hidden={!backupDue}>
        <span>已超过 14 天没有完整备份。导出或复制一份，换设备也能找回。</span>
        <button type="button" id="backupNow" onClick={onBackupNow}>
          立即导出
        </button>
        <button type="button" className="notice-x" id="backupDismiss" aria-label="14 天后再提醒" onClick={onSnooze}>
          ×
        </button>
      </div>
      <div className="notice warn" id="unsavedBar" hidden={!unsaved}>
        <span>还没保存到本机。可以先导出，刷新前会再提醒一次。</span>
        <button type="button" id="unsavedExport" onClick={onUnsavedExport}>
          立即导出
        </button>
      </div>
      <div className="notice warn" id="staleBar" hidden={!stale}>
        <span>另一个标签页改过数据。请刷新后再改，以免覆盖那边的修改。</span>
        <button type="button" id="staleReload" onClick={onReload}>
          刷新
        </button>
      </div>
      <div className="notice warn" id="updateBar" hidden={!updateReady}>
        <span>页面有新版本。刷新后才会用到新版，不会停在旧缓存。</span>
        <button type="button" id="updateReload" onClick={onUpdate}>
          刷新
        </button>
      </div>
      <div className="notice" id="summaryBar" hidden={!summary}>
        <span>{summary}</span>
        <button type="button" className="notice-x" aria-label="关闭校验摘要" onClick={onDismissSummary}>
          ×
        </button>
      </div>
      <div className="head-tools">
        <div className="search">
          <input
            id="q"
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="搜索枪名 / 改枪码 / 价格 / 备注"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
          />
        </div>
        {quick}
      </div>
    </header>
  );
}
