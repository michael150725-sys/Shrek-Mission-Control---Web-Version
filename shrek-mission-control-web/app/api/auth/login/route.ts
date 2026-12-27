import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  createSessionToken,
  passcodeMatches,
  sha256Hex,
} from "@/lib/auth";
import { isLockedOut, recordAttempt } from "@/lib/throttle";

export const dynamic = "force-dynamic";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request: NextRequest) {
  const passcode = process.env.APP_PASSCODE;
  const secret = process.env.SESSION_SECRET;
  if (!passcode || !secret || secret.length < 16) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  let input = "";
  try {
    const body = (await request.json()) as { passcode?: unknown };
    input = typeof body.passcode === "string" ? body.passcode.slice(0, 200) : "";
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const ipHash = await sha256Hex(`${secret}:${ip}`);

  if (await isLockedOut(ipHash)) {
    return NextResponse.json({ error: "locked" }, { status: 429 });
  }

  const ok = await passcodeMatches(input, passcode, secret);
  await recordAttempt(ipHash, ok);

  if (!ok) {
    await sleep(500);
    return NextResponse.json({ error: "wrong_passcode" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(secret, passcode), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}
