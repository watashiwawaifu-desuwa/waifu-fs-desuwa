import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { works } from "../../data/works";

export const prerender = false;
const encoder = new TextEncoder();
const result = (status: number) => new Response(null, {
  status,
  headers: { "Cache-Control": "no-store" }
});

export const POST: APIRoute = async ({ request }) => {
  if (request.headers.get("origin") !== new URL(request.url).origin) return result(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return result(415);
  if (Number(request.headers.get("content-length")) > 1024) return result(413);
  const token = (env as unknown as { WAIFU_CLICK_TOKEN?: string }).WAIFU_CLICK_TOKEN;
  if (!token) return result(503);

  const input = await request.json().catch(() => null) as null | { slug?: string; platform?: string };
  const work = works.find(w => w.slug === input?.slug);
  if (!work || !work.platforms.some(p => p.id === input?.platform)) return result(400);

  try {
    // ไม่ส่ง IP หรือชื่อเบราว์เซอร์ดิบไป Supabase ใช้เพียงค่า HMAC สำหรับตัดการกดซ้ำ
    const ip = request.headers.get("cf-connecting-ip") || "local";
    const agent = (request.headers.get("user-agent") ?? "").slice(0,256);
    const key = await crypto.subtle.importKey("raw",encoder.encode(token),
      { name:"HMAC",hash:"SHA-256" },false,["sign"]);
    const bytes = await crypto.subtle.sign("HMAC",key,encoder.encode(JSON.stringify([work.slug,ip,agent])));
    const bucket = Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
    const base = import.meta.env.PUBLIC_SUPABASE_URL.replace(/\/+$/,"");
    const recorded = await fetch(base+"/rest/v1/rpc/waifu_record_read",{
      method:"POST",
      headers: { "Content-Type":"application/json", apikey:import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY },
      body:JSON.stringify({p_slug:work.slug,p_bucket:bucket,p_token:token}),
      signal:AbortSignal.timeout(6000)
    });
    if (!recorded.ok) return result(502);
    return result(await recorded.json() === true ? 201 : 204);
  } catch {
    return result(502);
  }
};
