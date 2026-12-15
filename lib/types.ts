export type PriceBand = "all" | "none" | "low" | "mid" | "high";

export type Plan = {
  id: string;
  name: string;
  type: string;
  code: string;
  price: string;
  note: string;
  favorite: boolean;
  hipfire?: boolean;
  createdAt: number;
};

export type ParsedRow = {
  name: string;
  type: string;
  code: string;
  price: string;
  note: string;
  ownGun?: boolean;
  favorite?: boolean;
  hipfire?: boolean;
};

export type ViewState = {
  category: string;
  query: string;
  favOnly: boolean;
  hipfireOnly?: boolean;
  priceBand: PriceBand;
};

export type GunFavorites = Record<string, boolean>;
export type TypeOverrides = Record<string, string>;

export type BackupFile = {
  version: number;
  exportedAt: string;
  items: Plan[];
  gunFavorites: GunFavorites;
  typeOverrides: TypeOverrides;
};

export type AddResult = {
  items: Plan[];
  added: number;
  skipped: number;
  ids: string[];
  dupIds: string[];
  moved: number;
  enriched?: number;
  changed: boolean;
};

export type RemovalEntry = {
  index: number;
  item: Plan;
};

export type TrashEntry = {
  item: Plan;
  deletedAt: number;
  index: number;
};

export type Snapshot = {
  items: Plan[];
  gunFavorites: GunFavorites;
  typeOverrides: TypeOverrides;
};
