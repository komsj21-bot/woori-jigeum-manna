import { NextRequest, NextResponse } from "next/server";
import { kakaoAuthorizeUrl } from "@/lib/kakao";

export async function GET(req: NextRequest) {
  if (!process.env.KAKAO_REST_API_KEY) {
    return NextResponse.redirect(new URL("/login?error=config", req.url));
  }
  const next = req.nextUrl.searchParams.get("next") ?? "/";
  const state = crypto.randomUUID();
  const res = NextResponse.redirect(kakaoAuthorizeUrl(state));
  const opts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
  };
  res.cookies.set("mn_oauth_state", state, opts);
  res.cookies.set("mn_next", next.startsWith("/") && !next.startsWith("//") ? next : "/", opts);
  return res;
}
