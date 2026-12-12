import {
  isCloudConfigured,
  isPurgePasswordConfigured,
  readCloudSnapshot,
  verifyPurgePassword,
  writeCloudSnapshot,
} from "@/lib/cloud-store";
import { dropTrash } from "@/lib/trash";

export async function POST(request: Request) {
  if (!isCloudConfigured()) {
    return Response.json(
      { ok: false, configured: false, error: "服务端未配置云端存储" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!isPurgePasswordConfigured()) {
    return Response.json(
      { ok: false, error: "服务端未配置彻底删除密码（GUN_PURGE_PASSWORD）" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "请求格式错误" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ ok: false, error: "请求格式错误" }, { status: 400 });
  }
  const record = body as { ids?: unknown; password?: unknown };
  const ids = Array.isArray(record.ids)
    ? record.ids.filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];
  const password = typeof record.password === "string" ? record.password : "";

  if (!ids.length) {
    return Response.json({ ok: false, error: "没有指定要删除的条目" }, { status: 400 });
  }
  if (!verifyPurgePassword(password)) {
    return Response.json({ ok: false, error: "密码错误，未删除任何数据" }, { status: 401 });
  }

  try {
    const existing = await readCloudSnapshot();
    if (!existing) {
      return Response.json({ ok: true, updatedAt: Date.now(), trash: [] }, { headers: { "Cache-Control": "no-store" } });
    }
    const now = Date.now();
    const nextTrash = dropTrash(existing.trash, ids);
    const nextSnapshot = {
      ...existing,
      updatedAt: now,
      trash: nextTrash,
    };
    await writeCloudSnapshot(nextSnapshot);
    return Response.json(
      { ok: true, updatedAt: now, trash: nextTrash },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ok: false, error: "彻底删除失败，请稍后重试" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
