import "server-only";
import { db } from "./db";

const KAUTH = "https://kauth.kakao.com";
const KAPI = "https://kapi.kakao.com";

// talk_message: '나에게 보내기' 알림에 필요
export const KAKAO_SCOPES = ["profile_nickname", "profile_image", "talk_message"];

export function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function kakaoRedirectUri() {
  return `${appUrl()}/api/auth/kakao/callback`;
}

export function kakaoAuthorizeUrl(state: string) {
  const params = new URLSearchParams({
    client_id: process.env.KAKAO_REST_API_KEY ?? "",
    redirect_uri: kakaoRedirectUri(),
    response_type: "code",
    scope: KAKAO_SCOPES.join(","),
    state,
  });
  return `${KAUTH}/oauth/authorize?${params}`;
}

type TokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  scope?: string;
};

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const params = new URLSearchParams({
    client_id: process.env.KAKAO_REST_API_KEY ?? "",
    ...body,
  });
  if (process.env.KAKAO_CLIENT_SECRET) params.set("client_secret", process.env.KAKAO_CLIENT_SECRET);
  const res = await fetch(`${KAUTH}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: params,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`카카오 토큰 요청 실패 (${res.status}): ${await res.text()}`);
  return res.json();
}

export function exchangeCode(code: string) {
  return tokenRequest({
    grant_type: "authorization_code",
    redirect_uri: kakaoRedirectUri(),
    code,
  });
}

export type KakaoProfile = {
  id: number;
  kakao_account?: {
    profile?: { nickname?: string; profile_image_url?: string; thumbnail_image_url?: string };
  };
};

export async function fetchKakaoProfile(accessToken: string): Promise<KakaoProfile> {
  const res = await fetch(`${KAPI}/v2/user/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`카카오 사용자 정보 조회 실패 (${res.status}): ${await res.text()}`);
  return res.json();
}

/** 저장된 토큰이 만료 직전이면 갱신해서 유효한 access token 반환 */
async function validAccessToken(userId: string): Promise<string | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { kakaoAccessToken: true, kakaoRefreshToken: true, kakaoTokenExpires: true },
  });
  if (!user?.kakaoAccessToken) return null;
  const expires = user.kakaoTokenExpires?.getTime() ?? 0;
  if (expires - Date.now() > 60_000) return user.kakaoAccessToken;
  if (!user.kakaoRefreshToken) return null;
  try {
    const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: user.kakaoRefreshToken });
    await db.user.update({
      where: { id: userId },
      data: {
        kakaoAccessToken: t.access_token,
        kakaoTokenExpires: new Date(Date.now() + t.expires_in * 1000),
        ...(t.refresh_token ? { kakaoRefreshToken: t.refresh_token } : {}),
      },
    });
    return t.access_token;
  } catch (e) {
    console.error("[kakao] 토큰 갱신 실패", userId, e);
    return null;
  }
}

/**
 * 카카오톡 '나에게 보내기' (사용자 본인의 '나와의 채팅'으로 메시지 전송).
 * 실패해도 앱 동작은 계속되도록 에러를 던지지 않습니다.
 */
export async function sendKakaoMemo(userId: string, text: string, path: string) {
  if (!process.env.KAKAO_REST_API_KEY) return false;
  const token = await validAccessToken(userId);
  if (!token) return false;
  const url = `${appUrl()}${path}`;
  const template = {
    object_type: "text",
    text: text.length > 200 ? `${text.slice(0, 197)}...` : text,
    link: { web_url: url, mobile_web_url: url },
    button_title: "모임 보기",
  };
  try {
    const res = await fetch(`${KAPI}/v2/api/talk/memo/default/send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: new URLSearchParams({ template_object: JSON.stringify(template) }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[kakao] 나에게 보내기 실패", userId, res.status, await res.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error("[kakao] 나에게 보내기 오류", userId, e);
    return false;
  }
}
