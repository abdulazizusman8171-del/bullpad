import "server-only";
import { NextResponse } from "next/server";
import { serverConfig } from "./server-config";

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function isAdmin(req: Request) {
  const header = req.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "");
  try {
    return token.length > 0 && token === serverConfig.adminToken();
  } catch {
    return false;
  }
}

/** Very small in-memory rate limiter (per server instance). Use Redis/Upstash in production. */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) return false;
  arr.push(now);
  hits.set(key, arr);
  return true;
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Rejects signed messages older than 10 minutes. */
export function freshTimestamp(ts: number) {
  return Number.isFinite(ts) && Math.abs(Date.now() - ts) < 10 * 60 * 1000;
}
