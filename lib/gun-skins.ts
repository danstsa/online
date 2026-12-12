export type GunSkinTemplate = {
  image: string;
  label: string;
  tint: string;
};

const TINT_BY_TYPE: Record<string, string> = {
  ar: "rgba(56, 217, 245, 0.22)",
  smg: "rgba(125, 211, 252, 0.22)",
  dmr: "rgba(245, 184, 65, 0.22)",
  lmg: "rgba(52, 211, 153, 0.22)",
  sg: "rgba(192, 132, 252, 0.22)",
  sr: "rgba(251, 113, 133, 0.22)",
  pistol: "rgba(226, 168, 107, 0.22)",
  other: "rgba(148, 163, 184, 0.22)",
};

const GUN_IMAGE_ENTRIES: [string[], string, string][] = [
  [["725"], "/images/guns/725.png", "725"],
  [["93r"], "/images/guns/93R.png", "93R"],
  [["ak-12", "ak12", "ak 12"], "/images/guns/AK-12.png", "AK-12"],
  [["akm"], "/images/guns/AKM.png", "AKM"],
  [["aks-74u", "aks74u", "74u"], "/images/guns/AKS-74U.png", "AKS-74U"],
  [["ar57", "ar-57"], "/images/guns/AR57.png", "AR57"],
  [["as val", "as-val", "asval", "巨浪"], "/images/guns/AS%20Val.png", "AS Val"],
  [["ash-12", "ash12", "ash 12"], "/images/guns/ASh-12.png", "ASh-12"],
  [["aug", "steyr aug"], "/images/guns/AUG.png", "AUG"],
  [["awm"], "/images/guns/AWM.png", "AWM"],
  [["car-15", "car15", "car 15"], "/images/guns/CAR-15.png", "CAR-15"],
  [["fs-12", "fs12"], "/images/guns/FS-12.png", "FS-12"],
  [["g17", "glock17", "glock 17"], "/images/guns/G17.png", "G17"],
  [["g18", "glock", "glock18"], "/images/guns/G18.png", "G18"],
  [["g3"], "/images/guns/G3.png", "G3"],
  [["k437", "k-437"], "/images/guns/K437.png", "K437"],
  [["kc17", "kc-17"], "/images/guns/KC17.png", "KC17"],
  [["m1014"], "/images/guns/M1014.png", "M1014"],
  [["m14"], "/images/guns/M14.png", "M14"],
  [["m16a4", "m16"], "/images/guns/M16A4.png", "M16A4"],
  [["m1911", "1911"], "/images/guns/M1911.png", "M1911"],
  [["m249"], "/images/guns/M249.png", "M249"],
  [["m250"], "/images/guns/M250.png", "M250"],
  [["m4a1"], "/images/guns/M4A1.png", "M4A1"],
  [["m7"], "/images/guns/M7.png", "M7"],
  [["m700"], "/images/guns/M700.png", "M700"],
  [["m82"], "/images/guns/M82.png", "M82"],
  [["m870"], "/images/guns/M870.png", "M870"],
  [["mcx lt", "mcx-lt", "mcxlt", "max lt", "焰魂", "焰魂mcx"], "/images/guns/MAX%20LT.png", "MCX LT"],
  [["mk4", "mk-4", "mk3", "mk-3"], "/images/guns/MK3.png", "MK4"],
  [["mk47", "mk-47", "mutant"], "/images/guns/MK47.png", "MK47"],
  [["mp5"], "/images/guns/MP5.png", "MP5"],
  [["mp7"], "/images/guns/MP7.png", "MP7"],
  [["mini-14", "mini14", "mini 14"], "/images/guns/Mini-14.png", "Mini-14"],
  [["p90"], "/images/guns/P90.png", "P90"],
  [["pkm"], "/images/guns/PKM.png", "PKM"],
  [["psg-1", "psg1", "tsg"], "/images/guns/PSG-1.png", "PSG-1"],
  [["ptr-32", "ptr32", "ptr 32"], "/images/guns/PTR-32.png", "PTR-32"],
  [["qbz95-1", "qbz-95", "qbz95", "95式", "95-1"], "/images/guns/QBZ95-1.png", "QBZ95-1"],
  [["qcq171", "qcq-171"], "/images/guns/QCQ171.png", "QCQ171"],
  [["qjb201", "qjb-201"], "/images/guns/QJB201.png", "QJB201"],
  [["qsz-92", "qsz92", "qsz92g", "92式"], "/images/guns/QSZ92G.png", "QSZ-92"],
  [["r93"], "/images/guns/R93.png", "R93"],
  [["s12k"], "/images/guns/S12K.png", "S12K"],
  [["scar-h", "scarh", "scar h"], "/images/guns/SCAR-H.png", "SCAR-H"],
  [["sg552", "sg 552"], "/images/guns/SG552.png", "SG552"],
  [["sks"], "/images/guns/SKS.png", "SKS"],
  [["smg-45", "smg45", "smg 45"], "/images/guns/SMG-45.png", "SMG-45"],
  [["sr-25", "sr25"], "/images/guns/SR-25.png", "SR-25"],
  [["sr-3m", "sr3m", "sr 3m"], "/images/guns/SR-3M.png", "SR-3M"],
  [["sr9", "sr-9"], "/images/guns/SR9.png", "SR9"],
  [["sv-98", "sv98"], "/images/guns/SV-98.png", "SV-98"],
  [["svd", "拖拽"], "/images/guns/SVD.png", "SVD"],
  [["uzi", "乌兹"], "/images/guns/UZI.png", "UZI"],
  [["vss"], "/images/guns/VSS.png", "VSS"],
  [["vector", "维克托"], "/images/guns/Vector.png", "Vector"],
  [["勇士", "勇士冲锋枪", "vityaz"], "/images/guns/%E5%8B%87%E5%A3%AB.png", "勇士"],
  [["复合弓"], "/images/guns/%E5%A4%8D%E5%90%88%E5%BC%93.png", "复合弓"],
  [["marlin", "marlin杠杆步枪", "杠杆式步枪", "杠杆步枪", "杠杆式"], "/images/guns/%E6%9D%A0%E6%9D%86%E5%BC%8F.png", "Marlin"],
  [["沙漠之鹰", "desert eagle", "deagle"], "/images/guns/%E6%B2%99%E6%BC%A0%E4%B9%8B%E9%B9%B0.png", "沙漠之鹰"],
  [["腾龙", "高岛腾龙", "qbz191", "qbz-191"], "/images/guns/%E8%85%BE%E9%BE%99.png", "腾龙"],
  [["pp-19", "pp19", "bizon", "野牛", "野牛冲锋枪"], "/images/guns/%E9%87%8E%E7%89%9B.png", "PP-19"],
];

function norm(value: string) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-*.·()（）]/g, "");
}

const EXACT_MAP: Record<string, { image: string; label: string }> = {};
const PARTIAL_LIST: { token: string; image: string; label: string }[] = [];

for (const [aliases, image, label] of GUN_IMAGE_ENTRIES) {
  for (const alias of aliases) {
    const token = norm(alias);
    if (!token) continue;
    EXACT_MAP[token] = { image, label };
    PARTIAL_LIST.push({ token, image, label });
  }
}

PARTIAL_LIST.sort((a, b) => b.token.length - a.token.length);

export function resolveGunSkin(name: string, type: string): GunSkinTemplate {
  const key = norm(name);
  const tint = TINT_BY_TYPE[type] || TINT_BY_TYPE.other;

  const exact = EXACT_MAP[key];
  if (exact) return { image: exact.image, label: exact.label, tint };

  for (const entry of PARTIAL_LIST) {
    if (key.includes(entry.token)) {
      return { image: entry.image, label: entry.label, tint };
    }
  }

  return { image: "", label: name, tint };
}
