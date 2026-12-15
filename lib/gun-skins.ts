export type GunSkinCalibration = {
  top: string;
  left: string;
  width: string;
  maxHeight: string;
  opacity: number;
  brightness: number;
  contrast: number;
  priceColor: string;
  priceBorder: string;
};

export type GunSkinTemplate = {
  image: string;
  label: string;
  tint: string;
  calibration: GunSkinCalibration;
};

const TINT_BY_TYPE: Record<string, string> = {
  ar: "rgba(56, 217, 245, 0.24)",
  smg: "rgba(125, 211, 252, 0.24)",
  dmr: "rgba(245, 184, 65, 0.24)",
  lmg: "rgba(52, 211, 153, 0.24)",
  sg: "rgba(192, 132, 252, 0.24)",
  sr: "rgba(251, 113, 133, 0.24)",
  pistol: "rgba(226, 168, 107, 0.24)",
  other: "rgba(148, 163, 184, 0.24)",
};

const PRICE_CYAN = {
  priceColor: "#67e8f9",
  priceBorder: "rgba(103, 232, 249, 0.72)",
};

const PRICE_GOLD = {
  priceColor: "#fde047",
  priceBorder: "rgba(253, 224, 71, 0.72)",
};

const DEFAULT_CALIBRATION: GunSkinCalibration = {
  top: "38%",
  left: "4%",
  width: "92%",
  maxHeight: "60%",
  opacity: 1,
  brightness: 1.14,
  contrast: 1.1,
  ...PRICE_GOLD,
};

type GunEntry = [string[], string, string, GunSkinCalibration];

const GUN_IMAGE_ENTRIES: GunEntry[] = [
  // 725: 636x127, cy=0.39, Luma=116, DomRGB=(141,114,58) warm gold-brown
  [["725"], "/images/guns/725.png", "725", { top: "42%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_CYAN }],
  // 93R: 632x521 (tall pistol), cy=0.42, Luma=97, DomRGB=(95,97,101) cool slate
  [["93r"], "/images/guns/93R.png", "93R", { top: "39%", left: "16%", width: "68%", maxHeight: "56%", opacity: 1, brightness: 1.16, contrast: 1.1, ...PRICE_GOLD }],
  // AK-12: 636x169, cy=0.44, Luma=90, DomRGB=(88,90,91) cool dark gray
  [["ak-12", "ak12", "ak 12"], "/images/guns/AK-12.png", "AK-12", { top: "40%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.18, contrast: 1.12, ...PRICE_GOLD }],
  // AKM: 636x217, cy=0.50, Luma=130, DomRGB=(128,126,149) cool silver-lavender
  [["akm"], "/images/guns/AKM.png", "AKM", { top: "38%", left: "4%", width: "92%", maxHeight: "60%", opacity: 1, brightness: 1.06, contrast: 1.08, ...PRICE_GOLD }],
  // AKS-74U: 633x240, cy=0.39, Luma=76 (dark), DomRGB=(73,74,87) cool dark blue-gray
  [["aks-74u", "aks74u", "74u"], "/images/guns/AKS-74U.png", "AKS-74U", { top: "42%", left: "5%", width: "90%", maxHeight: "60%", opacity: 1, brightness: 1.26, contrast: 1.14, ...PRICE_GOLD }],
  // AN94: 636x240, cy=0.42, Luma=57 (very dark), DomRGB=(55,58,59) charcoal
  [["an94", "an-94", "an 94"], "/images/guns/AN94.png", "AN94", { top: "40%", left: "5%", width: "90%", maxHeight: "60%", opacity: 1, brightness: 1.38, contrast: 1.16, ...PRICE_GOLD }],
  // AR57: 633x170, cy=0.45, Luma=57 (very dark), DomRGB=(56,56,62) charcoal
  [["ar57", "ar-57"], "/images/guns/AR57.png", "AR57", { top: "39%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.38, contrast: 1.16, ...PRICE_GOLD }],
  // AS Val: 636x220, cy=0.30 (very high!), Luma=103, DomRGB=(122,95,88) pink-rose-gold
  [["as val", "as-val", "asval", "巨浪"], "/images/guns/AS%20Val.png", "AS Val", { top: "44%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_CYAN }],
  // ASh-12: 636x177, cy=0.38, Luma=86, DomRGB=(101,75,99) plum-magenta
  [["ash-12", "ash12", "ash 12"], "/images/guns/ASh-12.png", "ASh-12", { top: "42%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.2, contrast: 1.12, ...PRICE_GOLD }],
  // AUG: 636x241, cy=0.40, Luma=58 (very dark), DomRGB=(61,56,53) dark olive-charcoal
  [["aug", "steyr aug"], "/images/guns/AUG.png", "AUG", { top: "41%", left: "5%", width: "90%", maxHeight: "60%", opacity: 1, brightness: 1.36, contrast: 1.16, ...PRICE_GOLD }],
  // AWM: 636x171, cy=0.40, Luma=114, DomRGB=(128,113,78) warm tan-gold
  [["awm"], "/images/guns/AWM.png", "AWM", { top: "41%", left: "2%", width: "96%", maxHeight: "58%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_CYAN }],
  // CAR-15: 636x195, cy=0.40, Luma=107, DomRGB=(120,97,113) rose-mauve
  [["car-15", "car15", "car 15"], "/images/guns/CAR-15.png", "CAR-15", { top: "41%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_CYAN }],
  // FS-12: 636x176, cy=0.48, Luma=97, DomRGB=(96,97,100) neutral slate
  [["fs-12", "fs12"], "/images/guns/FS-12.png", "FS-12", { top: "38%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.16, contrast: 1.1, ...PRICE_GOLD }],
  // G17: 608x459 (tall pistol), cy=0.43, Luma=65 (dark), DomRGB=(60,63,82) dark navy
  [["g17", "glock17", "glock 17"], "/images/guns/G17.png", "G17", { top: "39%", left: "16%", width: "68%", maxHeight: "56%", opacity: 1, brightness: 1.3, contrast: 1.14, ...PRICE_GOLD }],
  // G18: 615x525 (tall pistol), cy=0.36 (high), Luma=88, DomRGB=(114,80,62) warm copper-brown
  [["g18", "glock", "glock18"], "/images/guns/G18.png", "G18", { top: "43%", left: "17%", width: "66%", maxHeight: "55%", opacity: 1, brightness: 1.2, contrast: 1.12, ...PRICE_CYAN }],
  // G3: 636x215, cy=0.35 (high), Luma=101, DomRGB=(120,92,89) warm rose-bronze
  [["g3"], "/images/guns/G3.png", "G3", { top: "43%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_CYAN }],
  // K416: 636x242, cy=0.39, Luma=74 (dark), DomRGB=(73,73,82) cool violet-slate
  [["k416", "k-416", "hk416"], "/images/guns/K416.png", "K416", { top: "42%", left: "5%", width: "90%", maxHeight: "60%", opacity: 1, brightness: 1.26, contrast: 1.14, ...PRICE_GOLD }],
  // K437: 636x283, cy=0.47, Luma=106, DomRGB=(109,102,114) cool mauve-gray
  [["k437", "k-437"], "/images/guns/K437.png", "K437", { top: "38%", left: "6%", width: "88%", maxHeight: "60%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_GOLD }],
  // KC17: 636x251, cy=0.37 (high), Luma=133 (bright), DomRGB=(130,132,141) bright silver
  [["kc17", "kc-17"], "/images/guns/KC17.png", "KC17", { top: "42%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.05, contrast: 1.08, ...PRICE_GOLD }],
  // M1014: 636x90 (ultra-slim!), cy=0.52, Luma=83, DomRGB=(71,85,100) cool steel-blue
  [["m1014"], "/images/guns/M1014.png", "M1014", { top: "36%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.24, contrast: 1.14, ...PRICE_GOLD }],
  // M14: 636x160, cy=0.43, Luma=118, DomRGB=(134,113,96) warm desert-tan
  [["m14"], "/images/guns/M14.png", "M14", { top: "40%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_CYAN }],
  // M16A4: 636x207, cy=0.53 (low), Luma=105, DomRGB=(112,99,110) muted plum-gray
  [["m16a4", "m16"], "/images/guns/M16A4.png", "M16A4", { top: "36%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_GOLD }],
  // M1911: 634x520 (tall pistol), cy=0.53 (low), Luma=118, DomRGB=(139,106,122) bright pink-rose
  [["m1911", "1911"], "/images/guns/M1911.png", "M1911", { top: "36%", left: "17%", width: "66%", maxHeight: "56%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_CYAN }],
  // M249: 637x174, cy=0.48, Luma=92, DomRGB=(92,89,102) cool gunmetal
  [["m249"], "/images/guns/M249.png", "M249", { top: "38%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.18, contrast: 1.12, ...PRICE_GOLD }],
  // M250: 636x164, cy=0.43, Luma=97, DomRGB=(96,97,98) neutral gunmetal
  [["m250"], "/images/guns/M250.png", "M250", { top: "40%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.16, contrast: 1.1, ...PRICE_GOLD }],
  // M4A1: 636x207, cy=0.40, Luma=86, DomRGB=(93,85,66) warm olive-bronze
  [["m4a1"], "/images/guns/M4A1.png", "M4A1", { top: "41%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.2, contrast: 1.12, ...PRICE_CYAN }],
  // M7: 636x193, cy=0.40, Luma=77 (dark), DomRGB=(82,71,91) dark violet-slate
  [["m7"], "/images/guns/M7.png", "M7", { top: "41%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.26, contrast: 1.14, ...PRICE_GOLD }],
  // M700: 635x191, cy=0.52 (low), Luma=97, DomRGB=(93,95,107) cool slate
  [["m700"], "/images/guns/M700.png", "M700", { top: "36%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.16, contrast: 1.1, ...PRICE_GOLD }],
  // M82: 636x139 (slim), cy=0.51, Luma=58 (very dark), DomRGB=(64,53,61) dark charcoal
  [["m82"], "/images/guns/M82.png", "M82", { top: "36%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.36, contrast: 1.16, ...PRICE_GOLD }],
  // M870: 636x138 (slim), cy=0.56 (low), Luma=139 (brightest), DomRGB=(117,147,151) bright ice-cyan
  [["m870"], "/images/guns/M870.png", "M870", { top: "36%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.04, contrast: 1.08, ...PRICE_GOLD }],
  // MAX LT / MCX LT: 561x259, cy=0.39, Luma=67 (dark), DomRGB=(70,68,54) dark olive-gold
  [["mcx lt", "mcx-lt", "mcxlt", "max lt", "焰魂", "焰魂mcx"], "/images/guns/MAX%20LT.png", "MCX LT", { top: "42%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.3, contrast: 1.14, ...PRICE_CYAN }],
  // MDR: 636x236, cy=0.45, Luma=115, DomRGB=(120,116,96) warm desert-tan
  [["mdr"], "/images/guns/MDR.png", "MDR", { top: "39%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.1, contrast: 1.08, ...PRICE_CYAN }],
  // MK4 / MK3: 636x256, cy=0.35 (high), Luma=95, DomRGB=(93,92,109) cool steel
  [["mk4", "mk-4", "mk3", "mk-3"], "/images/guns/MK3.png", "MK4", { top: "43%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.18, contrast: 1.1, ...PRICE_GOLD }],
  // MK47: 636x298 (tall rifle), cy=0.39, Luma=123 (bright), DomRGB=(146,113,110) warm coral-rose
  [["mk47", "mk-47", "mutant"], "/images/guns/MK47.png", "MK47", { top: "41%", left: "6%", width: "88%", maxHeight: "58%", opacity: 1, brightness: 1.06, contrast: 1.08, ...PRICE_CYAN }],
  // MP5: 636x260, cy=0.39, Luma=104, DomRGB=(80,112,118) teal-cyan
  [["mp5"], "/images/guns/MP5.png", "MP5", { top: "41%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_GOLD }],
  // MP7: 636x240, cy=0.42, Luma=99, DomRGB=(101,95,110) cool gray
  [["mp7"], "/images/guns/MP7.png", "MP7", { top: "40%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.16, contrast: 1.1, ...PRICE_GOLD }],
  // Mini-14: 633x191, cy=0.39, Luma=86, DomRGB=(98,76,98) plum
  [["mini-14", "mini14", "mini 14"], "/images/guns/Mini-14.png", "Mini-14", { top: "42%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.2, contrast: 1.12, ...PRICE_GOLD }],
  // P90: 636x252, cy=0.60 (lowest!), Luma=97, DomRGB=(94,96,101) cool gray
  [["p90"], "/images/guns/P90.png", "P90", { top: "36%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.16, contrast: 1.1, ...PRICE_GOLD }],
  // PKM: 636x160, cy=0.42, Luma=93, DomRGB=(103,88,85) warm bronze-gray
  [["pkm"], "/images/guns/PKM.png", "PKM", { top: "40%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.18, contrast: 1.12, ...PRICE_CYAN }],
  // PSG-1: 636x160, cy=0.46, Luma=117, DomRGB=(106,117,138) cool steel-blue
  [["psg-1", "psg1", "tsg"], "/images/guns/PSG-1.png", "PSG-1", { top: "39%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_GOLD }],
  // PTR-32: 636x189, cy=0.38, Luma=106, DomRGB=(111,104,95) warm khaki
  [["ptr-32", "ptr32", "ptr 32"], "/images/guns/PTR-32.png", "PTR-32", { top: "42%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_CYAN }],
  // QBZ95-1: 635x235, cy=0.42, Luma=101, DomRGB=(100,101,99) neutral gray
  [["qbz95-1", "qbz-95", "qbz95", "95式", "95-1"], "/images/guns/QBZ95-1.png", "QBZ95-1", { top: "40%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_GOLD }],
  // QCQ171: 628x283, cy=0.35 (high), Luma=98, DomRGB=(104,91,116) cool purple-gray
  [["qcq171", "qcq-171"], "/images/guns/QCQ171.png", "QCQ171", { top: "43%", left: "6%", width: "88%", maxHeight: "58%", opacity: 1, brightness: 1.16, contrast: 1.1, ...PRICE_GOLD }],
  // QJB201: 636x171, cy=0.43, Luma=91, DomRGB=(87,89,106) cool slate
  [["qjb201", "qjb-201"], "/images/guns/QJB201.png", "QJB201", { top: "40%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.18, contrast: 1.12, ...PRICE_GOLD }],
  // QSZ92G: 633x541 (tallest pistol), cy=0.39, Luma=123, DomRGB=(111,123,151) bright ice-blue
  [["qsz-92", "qsz92", "qsz92g", "92式"], "/images/guns/QSZ92G.png", "QSZ-92", { top: "41%", left: "17%", width: "66%", maxHeight: "55%", opacity: 1, brightness: 1.06, contrast: 1.08, ...PRICE_GOLD }],
  // R93: 580x113 (slim sniper), cy=0.52 (low), Luma=89, DomRGB=(96,86,79) warm dark taupe
  [["r93"], "/images/guns/R93.png", "R93", { top: "36%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.2, contrast: 1.12, ...PRICE_CYAN }],
  // RM277: 636x224, cy=0.40, Luma=83, DomRGB=(85,83,78) warm taupe
  [["rm277", "rm-277"], "/images/guns/RM277.png", "RM277", { top: "41%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.24, contrast: 1.14, ...PRICE_CYAN }],
  // S12K: 636x158, cy=0.44, Luma=82, DomRGB=(84,77,97) dark purple-slate
  [["s12k"], "/images/guns/S12K.png", "S12K", { top: "39%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.24, contrast: 1.14, ...PRICE_GOLD }],
  // SCAR-H: 636x241, cy=0.43, Luma=80, DomRGB=(77,80,80) dark tactical gray
  [["scar-h", "scarh", "scar h"], "/images/guns/SCAR-H.png", "SCAR-H", { top: "40%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.24, contrast: 1.14, ...PRICE_GOLD }],
  // SG552: 636x242, cy=0.29 (highest!), Luma=118, DomRGB=(117,118,115) bright silver-gray
  [["sg552", "sg 552"], "/images/guns/SG552.png", "SG552", { top: "44%", left: "5%", width: "90%", maxHeight: "58%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_GOLD }],
  // SKS: 636x231, cy=0.30 (very high!), Luma=92, DomRGB=(96,90,84) warm gray
  [["sks"], "/images/guns/SKS.png", "SKS", { top: "44%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.18, contrast: 1.12, ...PRICE_CYAN }],
  // SMG-45: 635x288, cy=0.39, Luma=117, DomRGB=(107,119,126) cool ice-slate
  [["smg-45", "smg45", "smg 45"], "/images/guns/SMG-45.png", "SMG-45", { top: "41%", left: "6%", width: "88%", maxHeight: "58%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_GOLD }],
  // SR-25: 636x157, cy=0.45, Luma=112, DomRGB=(126,108,92) warm desert-tan
  [["sr-25", "sr25"], "/images/guns/SR-25.png", "SR-25", { top: "39%", left: "2%", width: "96%", maxHeight: "58%", opacity: 1, brightness: 1.1, contrast: 1.08, ...PRICE_CYAN }],
  // SR-3M: 603x279, cy=0.36 (high), Luma=67 (dark), DomRGB=(68,67,62) dark olive-gray
  [["sr-3m", "sr3m", "sr 3m"], "/images/guns/SR-3M.png", "SR-3M", { top: "43%", left: "6%", width: "88%", maxHeight: "58%", opacity: 1, brightness: 1.32, contrast: 1.14, ...PRICE_GOLD }],
  // SR9: 636x140 (slim), cy=0.40, Luma=113, DomRGB=(114,113,112) bright neutral
  [["sr9", "sr-9"], "/images/guns/SR9.png", "SR9", { top: "41%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.1, contrast: 1.08, ...PRICE_GOLD }],
  // SV-98: 636x130 (slim), cy=0.46, Luma=80 (dark), DomRGB=(80,80,78) dark tactical
  [["sv-98", "sv98"], "/images/guns/SV-98.png", "SV-98", { top: "39%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.24, contrast: 1.14, ...PRICE_GOLD }],
  // SVD: 636x155, cy=0.50, Luma=106, DomRGB=(118,103,81) warm bronze-tan
  [["svd", "拖拽"], "/images/guns/SVD.png", "SVD", { top: "37%", left: "2%", width: "96%", maxHeight: "58%", opacity: 1, brightness: 1.14, contrast: 1.1, ...PRICE_CYAN }],
  // UZI: 636x352 (tall compact SMG), cy=0.33 (very high!), Luma=116, DomRGB=(134,109,103) warm rose-copper
  [["uzi", "乌兹"], "/images/guns/UZI.png", "UZI", { top: "44%", left: "11%", width: "78%", maxHeight: "58%", opacity: 1, brightness: 1.1, contrast: 1.08, ...PRICE_CYAN }],
  // VSS: 636x208, cy=0.44, Luma=72 (dark), DomRGB=(74,73,64) dark olive
  [["vss"], "/images/guns/VSS.png", "VSS", { top: "40%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.28, contrast: 1.14, ...PRICE_GOLD }],
  // Vector: 603x140 (slim), cy=0.43, Luma=95, DomRGB=(98,92,100) cool gray
  [["vector", "维克托"], "/images/guns/Vector.png", "Vector", { top: "40%", left: "3%", width: "94%", maxHeight: "56%", opacity: 1, brightness: 1.18, contrast: 1.1, ...PRICE_GOLD }],
  // 勇士: 636x211, cy=0.40, Luma=116, DomRGB=(132,115,79) warm gold-tan
  [["勇士", "勇士冲锋枪", "vityaz"], "/images/guns/%E5%8B%87%E5%A3%AB.png", "勇士", { top: "41%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.1, contrast: 1.08, ...PRICE_CYAN }],
  // 复合弓: 634x330 (tall), cy=0.58 (low), Luma=60 (very dark), DomRGB=(62,59,59) dark charcoal
  [["复合弓"], "/images/guns/%E5%A4%8D%E5%90%88%E5%BC%93.png", "复合弓", { top: "36%", left: "12%", width: "76%", maxHeight: "58%", opacity: 1, brightness: 1.36, contrast: 1.16, ...PRICE_GOLD }],
  // 杠杆式 / Marlin: 636x149 (slim), cy=0.44, Luma=84, DomRGB=(74,84,100) cool steel-blue
  [["marlin", "marlin杠杆步枪", "杠杆式步枪", "杠杆步枪", "杠杆式"], "/images/guns/%E6%9D%A0%E6%9D%86%E5%BC%8F.png", "Marlin", { top: "40%", left: "2%", width: "96%", maxHeight: "56%", opacity: 1, brightness: 1.22, contrast: 1.12, ...PRICE_GOLD }],
  // 沙漠之鹰: 633x489 (tall pistol), cy=0.50, Luma=132 (bright), DomRGB=(120,144,94) bright lime-gold
  [["沙漠之鹰", "desert eagle", "deagle"], "/images/guns/%E6%B2%99%E6%BC%A0%E4%B9%8B%E9%B9%B0.png", "沙漠之鹰", { top: "37%", left: "16%", width: "68%", maxHeight: "56%", opacity: 1, brightness: 1.05, contrast: 1.08, ...PRICE_CYAN }],
  // 腾龙: 636x204, cy=0.37 (high), Luma=119 (bright), DomRGB=(115,120,123) bright silver
  [["腾龙", "高岛腾龙", "qbz191", "qbz-191"], "/images/guns/%E8%85%BE%E9%BE%99.png", "腾龙", { top: "42%", left: "4%", width: "92%", maxHeight: "58%", opacity: 1, brightness: 1.08, contrast: 1.08, ...PRICE_GOLD }],
  // PP-19 野牛: 636x163, cy=0.41, Luma=110, DomRGB=(123,106,90) warm tan-bronze
  [["pp-19", "pp19", "bizon", "野牛", "野牛冲锋枪"], "/images/guns/%E9%87%8E%E7%89%9B.png", "PP-19", { top: "41%", left: "3%", width: "94%", maxHeight: "58%", opacity: 1, brightness: 1.12, contrast: 1.08, ...PRICE_CYAN }],
];

function norm(value: string) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-*.·()（）]/g, "");
}

const EXACT_MAP: Record<string, { image: string; label: string; calibration: GunSkinCalibration }> = {};
const PARTIAL_LIST: { token: string; image: string; label: string; calibration: GunSkinCalibration }[] = [];

for (const [aliases, image, label, calibration] of GUN_IMAGE_ENTRIES) {
  for (const alias of aliases) {
    const token = norm(alias);
    if (!token) continue;
    EXACT_MAP[token] = { image, label, calibration };
    PARTIAL_LIST.push({ token, image, label, calibration });
  }
}

PARTIAL_LIST.sort((a, b) => b.token.length - a.token.length);

export function resolveGunSkin(name: string, type: string): GunSkinTemplate {
  const key = norm(name);
  const tint = TINT_BY_TYPE[type] || TINT_BY_TYPE.other;

  const exact = EXACT_MAP[key];
  if (exact) return { image: exact.image, label: exact.label, tint, calibration: exact.calibration };

  for (const entry of PARTIAL_LIST) {
    if (key.includes(entry.token)) {
      return { image: entry.image, label: entry.label, tint, calibration: entry.calibration };
    }
  }

  return { image: "", label: name, tint, calibration: DEFAULT_CALIBRATION };
}
