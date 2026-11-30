import { APP_BUILD } from "@/lib/catalog";

export function GET() {
  return Response.json({ build: APP_BUILD }, { headers: { "Cache-Control": "no-store" } });
}
