import { createHmac } from "node:crypto";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-vercel-forwarded-for")!;
  const visitor = createHmac("sha256", process.env.KV_REST_API_TOKEN!).update(ip).digest("hex");

  const isNew = await redis.set(`visitor:${visitor}`, 1, { nx: true, ex: 86400 });
  if (!isNew) return Response.json({ views: await redis.get<number>("views") });

  const today = new Date().toISOString().slice(0, 10);
  const [views] = await redis.multi().incr("views").incr(`views:${today}`).exec();
  return Response.json({ views });
}
