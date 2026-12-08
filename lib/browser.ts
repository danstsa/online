import { backupName } from "./backup";
import { readableShare } from "./share";
import type { Plan } from "./types";

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function downloadJson(data: unknown, name?: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name || backupName();
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function cardImage(item: Plan) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas"));
  ctx.fillStyle = "#070d18";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f1b2e";
  ctx.fillRect(36, 36, 828, 348);
  ctx.fillStyle = "#38d9f5";
  ctx.fillRect(36, 36, 828, 8);
  ctx.fillStyle = "#edf4ff";
  ctx.font = "600 40px sans-serif";
  ctx.fillText(item.name || "未识别", 64, 120);
  ctx.fillStyle = "#f5b841";
  ctx.font = "28px sans-serif";
  ctx.fillText([item.note, item.price || "未标价"].filter(Boolean).join(" · "), 64, 180);
  ctx.fillStyle = "#a9c1e3";
  ctx.font = "24px sans-serif";
  const code = item.code || "";
  for (let i = 0; i < code.length; i += 36) ctx.fillText(code.slice(i, i + 36), 64, 250 + Math.floor(i / 36) * 36);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("blob"))), "image/png");
  });
}

export async function shareOne(item: Plan) {
  const text = readableShare(item);
  try {
    const blob = await cardImage(item);
    const file = new File([blob], "gun-code.png", { type: "image/png" });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: item.name || "改枪码", text, files: [file] });
      return "shared" as const;
    }
  } catch (err) {
    if (err && typeof err === "object" && "name" in err && err.name === "AbortError") return "abort" as const;
  }
  try {
    if (navigator.share) {
      await navigator.share({ title: item.name || "改枪码", text });
      return "shared" as const;
    }
  } catch (err) {
    if (err && typeof err === "object" && "name" in err && err.name === "AbortError") return "abort" as const;
  }
  const ok = await copyText(text);
  return ok ? ("copied" as const) : ("failed" as const);
}

export function syncViewport() {
  const vv = window.visualViewport;
  const height = vv ? vv.height : window.innerHeight;
  const kb = Math.max(0, window.innerHeight - height - (vv ? vv.offsetTop : 0));
  document.documentElement.style.setProperty("--vvh", Math.round(height) + "px");
  document.documentElement.style.setProperty("--kb", Math.round(kb) + "px");
}
