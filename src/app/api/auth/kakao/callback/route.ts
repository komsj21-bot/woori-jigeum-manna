import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { exchangeCode, fetchKakaoProfile } from "@/lib/kakao";
import { createSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, req.url));

  if (sp.get("error")) return fail("denied");
  const code = sp.get("code");
  const state = sp.get("state");
  if (!code || !state || state !== req.cookies.get("mn_oauth_state")?.value) return fail("state");

  try {
    const token = await exchangeCode(code);
    const profile = await fetchKakaoProfile(token.access_token);
    const kakaoId = String(profile.id);
    const p = profile.kakao_account?.profile;
    const nickname = p?.nickname?.trim() || `회원${kakaoId.slice(-4)}`;
    const talkMessageAllowed = (token.scope ?? "").split(/[ ,]/).includes("talk_message");
    const tokenData = {
      kakaoAccessToken: token.access_token,
      kakaoTokenExpires: new Date(Date.now() + token.expires_in * 1000),
      ...(token.refresh_token ? { kakaoRefreshToken: token.refresh_token } : {}),
      talkMessageAllowed,
      profileImage: p?.thumbnail_image_url ?? p?.profile_image_url ?? null,
    };

    const existing = await db.user.findUnique({ where: { kakaoId }, select: { id: true } });
    const user = existing
      ? await db.user.update({ where: { kakaoId }, data: tokenData })
      : await db.user.create({ data: { kakaoId, nickname, ...tokenData } });

    await createSession(user.id);
    const next = req.cookies.get("mn_next")?.value ?? "/";
    const dest = existing ? next : `/me/profile?welcome=1&next=${encodeURIComponent(next)}`;
    const res = NextResponse.redirect(new URL(dest, req.url));
    res.cookies.delete("mn_oauth_state");
    res.cookies.delete("mn_next");
    return res;
  } catch (e) {
    console.error("[auth] 카카오 로그인 실패", e);
    return fail("kakao");
  }
}
