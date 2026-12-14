import type { Plan } from "@/lib/types";
import { GunBlock } from "./gun-block";

export function GunBoard({
  groups,
  gunFavs,
  collapsedGuns,
  highlight,
  empty,
  onToggleGun,
  onToggleCollapse,
  onCompare,
  onRetype,
  onToggleFav,
  onShare,
  onEdit,
  onDelete,
  onCopy,
  onCommitNote,
  onCommitPrice,
  onHover,
}: {
  groups: { key: string; type: string; name: string; list: Plan[] }[];
  gunFavs: Record<string, boolean>;
  collapsedGuns: Record<string, boolean>;
  highlight: string[];
  empty: { title: string; text: string } | null;
  onToggleGun: (name: string) => void;
  onToggleCollapse: (name: string) => void;
  onCompare: (name: string, type: string) => void;
  onRetype: (name: string) => void;
  onToggleFav: (id: string) => void;
  onShare: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onCopy: (id: string) => Promise<boolean>;
  onCommitNote: (id: string, value: string) => void;
  onCommitPrice: (id: string, value: string) => void;
  onHover: (id: string | null) => void;
}) {
  return (
    <div id="board">
      {empty ? (
        <div className="board-empty">
          <h3>{empty.title}</h3>
          <p>{empty.text}</p>
        </div>
      ) : (
        groups.map((group) => (
          <GunBlock
            key={group.key}
            name={group.name}
            type={group.type}
            plans={group.list}
            favorited={gunFavs[group.name] === true}
            collapsed={collapsedGuns[group.name] === true}
            highlight={highlight}
            onToggleGun={onToggleGun}
            onToggleCollapse={onToggleCollapse}
            onCompare={onCompare}
            onRetype={onRetype}
            onToggleFav={onToggleFav}
            onShare={onShare}
            onEdit={onEdit}
            onDelete={onDelete}
            onCopy={onCopy}
            onCommitNote={onCommitNote}
            onCommitPrice={onCommitPrice}
            onHover={onHover}
          />
        ))
      )}
    </div>
  );
}
