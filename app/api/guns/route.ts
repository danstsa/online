import {
  isCloudConfigured,
  mergeProtectedTrash,
  normalizeSnapshot,
  readCloudSnapshot,
  writeCloudSnapshot,
} from "@/lib/cloud-store";

export async function GET() {
  if (!isCloudConfigured()) {
    return Response.json(
      { configured: false, snapshot: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const snapshot = await readCloudSnapshot();
    return Response.json(
      { configured: true, snapshot },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { configured: true, error: "读取云端数据失败" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function PUT(request: Request) {
  if (!isCloudConfigured()) {
    return Response.json(
      { ok: false, configured: false, error: "服务端未配置云端存储" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "请求格式错误" }, { status: 400 });
  }
  const now = Date.now();
  const normalized = normalizeSnapshot(body, now);
  if (!normalized) {
    return Response.json({ ok: false, error: "数据格式不合法" }, { status: 400 });
  }
  try {
    const existing = await readCloudSnapshot();
    const safeTrash = existing
      ? mergeProtectedTrash(existing.trash, normalized.items, normalized.trash, now)
      : normalized.trash;
    const nextSnapshot = {
      ...normalized,
      updatedAt: now,
      trash: safeTrash,
    };
    await writeCloudSnapshot(nextSnapshot);
    return Response.json(
      { ok: true, configured: true, updatedAt: now, trash: safeTrash },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ok: false, error: "写入云端失败" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
