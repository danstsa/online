export type ExperienceItem = {
  id: string;
  period: string;
  title: string;
  org: string;
  summary: string;
  points: string[];
};

export type ProjectItem = {
  slug: string;
  name: string;
  summary: string;
  detail: string;
  points: string[];
  href: string;
  repo: string;
  tags: string[];
};

export type StrengthItem = {
  id: string;
  title: string;
  summary: string;
  points: string[];
};

export type ContactItem = {
  label: string;
  value: string;
  href: string;
};

export const site = {
  name: "danstsa",
  role: "做能留下来用的网页工具",
  description: "danstsa 的个人站。项目、游戏工具和联系方式。",
  coreVersion: "v2.10",
  intro: [
    "我把一套烽火地带改枪码台做成了这个站里的游戏分类。分类、价格、收藏、备份和回收站沿用原来的规则，数据留在浏览器本机。",
    "整站按档案来排：概览、介绍、经历、项目、游戏、优势和联系。改枪台是其中一件可以打开的产品。",
  ],
};

const archiveNav = [
  { href: "/", label: "概览" },
  { href: "/profile", label: "介绍" },
  { href: "/tools", label: "工具箱" },
  { href: "/projects", label: "项目" },
  { href: "/strengths", label: "优势" },
  { href: "/contact", label: "联系" },
];

export const experience: ExperienceItem[] = [];

export const nav = experience.length
  ? [
      archiveNav[0],
      archiveNav[1],
      { href: "/experience", label: "经历" },
      ...archiveNav.slice(2),
    ]
  : archiveNav;

export const projects: ProjectItem[] = [
  {
    slug: "delta-gun",
    name: "三角洲改枪台",
    summary: "烽火地带改枪码的本地归档。方案按枪种归类，收藏、备份和回收站都在这台浏览器里。",
    detail: "它先是一个单页工具，现在挂在个人站的游戏分类下。打开后仍是原来的工作台：搜索、筛选、对比、分享和键盘操作都在。",
    points: [
      "枪种、价格档、收藏和去重沿用旧页规则。",
      "方案存在本机，可以导出备份，也可以用备份恢复。",
      "回收站保留 7 天。删除可以撤回，彻底删除会再确认。",
    ],
    href: "/games/delta",
    repo: "https://github.com/danstsa/online",
    tags: ["Next.js", "本机存储", "TypeScript"],
  },
];

export const strengths: StrengthItem[] = [
  {
    id: "rules",
    title: "规则迁进类型化模块",
    summary: "旧单页里的分类、去重、价格和备份，拆成了可以对照测试的函数。",
    points: ["页面负责展示。", "同一条改枪码不会因为导入再出现一次。", "价格写法仍认万、千和 k。"],
  },
  {
    id: "local",
    title: "数据留在本机",
    summary: "方案、枪组收藏和分类记忆写在这台浏览器里，不经过账号服务器。",
    points: ["换域名或换浏览器，库是分开的。", "另一标签改过数据时，这一页会停下来等刷新。", "备份文件可以拷走。"],
  },
  {
    id: "desk",
    title: "桌面和手机都能操作",
    summary: "窄屏重新排开，键盘则覆盖搜索、复制、删除、撤回和重做。",
    points: ["手机上避开键盘挡住输入框。", "鼠标点删除立刻进入回收站。", "停在卡片上按删除键会先确认。"],
  },
];

export const contact: ContactItem[] = [
  { label: "站点", value: "danstsa.top", href: "https://danstsa.top" },
  { label: "仓库", value: "danstsa/online", href: "https://github.com/danstsa/online" },
  // 预留个人联系方式：填入真实信息并取消注释后，会自动显示在「联系」页面
  // { label: "邮箱", value: "", href: "" },
  // { label: "Bilibili", value: "", href: "" },
  // { label: "微信 / QQ", value: "", href: "" },
];

export function findExperience(id: string) {
  return experience.find((item) => item.id === id) ?? null;
}

export function findProject(slug: string) {
  return projects.find((item) => item.slug === slug) ?? null;
}

export type FeaturedProjectCard = {
  code: string;
  title: string;
  href: string;
  image: string;
  alt: string;
  progress: string;
  tone: "cyan" | "violet";
};

export const featuredProjects: FeaturedProjectCard[] = [
  {
    code: "Project 01",
    title: projects[0]?.name ?? "三角洲改枪台",
    href: projects[0]?.href ?? "/games/delta",
    image: "/images/project-neuralis-sm.jpg",
    alt: "三角洲改枪台神经网络视觉",
    progress: "82%",
    tone: "cyan",
  },
  {
    code: "Project 02",
    title: "工具聚合台",
    href: "/tools",
    image: "/images/project-quantum-sm.jpg",
    alt: "工具聚合台量子螺旋视觉",
    progress: "88%",
    tone: "violet",
  },
  {
    code: "Project 03",
    title: "本机持久化引擎",
    href: `/strengths#${strengths[1]?.id ?? "local"}`,
    image: "/images/project-kinetic-sm.jpg",
    alt: "本机持久化引擎机械齿轮视觉",
    progress: "91%",
    tone: "cyan",
  },
];
