export type ToolCategory = "全部工具" | "文档与格式" | "媒体处理" | "开发辅助";

export type ToolEntry = {
  id: string;
  category: Exclude<ToolCategory, "全部工具">;
  title: string;
  subtitle: string;
  badge: string;
  accent: "cyan" | "violet";
  features: string[];
  href: string;
  external?: boolean;
  cta?: string;
};

export const TOOL_CATEGORIES: ToolCategory[] = [
  "全部工具",
  "文档与格式",
  "媒体处理",
  "开发辅助",
];

/**
 * 工具聚合台目录（按 1、2、3、4 顺序两列排布）。
 * 后续新增外部或站内工具，只需在此数组继续追加对象即可，第二项会自动排到第一行右侧。
 */
export const TOOLS_CATALOG: ToolEntry[] = [
  {
    id: "toolknit-converter",
    category: "文档与格式",
    title: "万能格式转换",
    subtitle: "TOOLKNIT WEB // FILE & MEDIA CONVERTER",
    badge: "READY // 浏览器本地",
    accent: "cyan",
    features: [
      "图片裁剪、缩放与 PNG / WebP / JPG 格式互转",
      "PDF 合并拆分、解析与转 Markdown 导出",
      "音视频轻量格式转换、提取音频与压缩",
      "零上传浏览器本地处理，打开即用免登录",
    ],
    href: "https://toolknit.com",
    external: true,
    cta: "启动工具",
  },
];
