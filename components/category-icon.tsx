const PATHS: Record<string, string> = {
  all: "M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z",
  ar: "M2 9h9l2-2h6v2h2v3h-2v1H11l-2 2H2z",
  smg: "M2 8h8l2-2h4v2h3v3h-3v2H10l-2 2H2z",
  dmr: "M2 9h8l1-3h3v3h5v3H11l-2 2H2z",
  lmg: "M1 8h12l2-2h5v2h2v4h-3v2H12l-2 2H1z",
  sg: "M2 8h7l2 2h4l3-2h2v4H12l-2 2H2z",
  sr: "M1 9h14l1-3h2v3h3v2H16v2H1z",
  pistol: "M4 6h9v3h2v3H9v4H6V12H4z",
  other: "M8 2l1.6 4.2L14 8l-4.4 1.8L8 14l-1.6-4.2L2 8l4.4-1.8z",
};

export function CategoryIcon({ id }: { id: string }) {
  return (
    <svg className="cat-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path fill="currentColor" d={PATHS[id] || PATHS.other} />
    </svg>
  );
}
