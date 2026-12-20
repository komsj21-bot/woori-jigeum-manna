# 우리 지금 만나

오프라인·온라인 모임을 만들고 참가하는 모바일 웹입니다.

- 온/오프라인 선택, 주제(독서·등산·스터디·와인·전시회·운동 등), 최소/최대 인원, 성비(선택), 여러 날짜, 장소(지역·주소·지도 링크), 온라인 접속 링크, 카톡 오픈채팅 링크, 참가비, 모집기간
- 선착순 / 승인제 참가, 참가 취소, 모임 확정, 모임 취소(사유), 모임 수정
- 오픈채팅·온라인 링크는 참가 확정자에게만 공개
- 모집 마감까지 최소 인원 미달이면 자동 취소
- 카카오 로그인, 카카오톡 '나에게 보내기' 알림 + 앱 내 알림
  - 모임장: 새 참가/신청, 참가 취소, 최소 인원 달성, 정원 마감
  - 참가자: 참가 확정/승인/거절, 모임 확정, 모임 취소, 모임 정보 변경
- 모임·회원 신고, 관리자 페이지(`/admin`)에서 신고 처리, 모임 숨김/강제 취소, 회원 이용 제한

기술: Next.js 16 (App Router, Server Actions) · PostgreSQL · Prisma 7 · Tailwind CSS 4

## 1. 카카오 디벨로퍼스 설정

[내 애플리케이션](https://developers.kakao.com/console/app)에서 앱을 열고:

1. **앱 키**에서 REST API 키를 복사 → `KAKAO_REST_API_KEY`
2. **플랫폼 > Web**에 사이트 도메인 등록 (예: `https://우리도메인`, 로컬은 `http://localhost:3000`)
   - 카톡 알림 메시지의 "모임 보기" 링크가 이 도메인이어야 열립니다.
3. **카카오 로그인**을 활성화하고 **Redirect URI**에 `APP_URL/api/auth/kakao/callback` 등록
   - 예: `https://우리도메인/api/auth/kakao/callback`
4. **카카오 로그인 > 동의항목**
   - 닉네임(`profile_nickname`), 프로필 사진(`profile_image`): 필수 또는 선택 동의
   - **카카오톡 메시지 전송(`talk_message`)**: 선택 동의로 설정 ← 알림에 필요
5. (선택) **보안 > Client Secret**을 쓰면 값을 `KAKAO_CLIENT_SECRET`에 넣기

> '나에게 보내기'는 각 사용자가 자기 카톡의 '나와의 채팅'으로 알림을 받는 방식입니다.
> 로그인할 때 '카카오톡 메시지 전송'에 동의한 사용자만 카톡 알림을 받고, 나머지는 앱 내 알림(🔔)으로 받습니다.

## 2. 로컬 실행

```bash
cp .env.example .env      # 값 채우기
npm install
npx prisma migrate dev    # DB 테이블 생성
npm run dev
```

`DEV_LOGIN="1"`이면 로그인 화면 아래에 테스트 계정 버튼이 생겨 카카오 키 없이도 화면을 확인할 수 있습니다 (배포 환경에서는 꺼집니다).

## 3. 배포 (Vercel + Supabase 예시)

1. Supabase(또는 Neon)에서 PostgreSQL을 만들고 접속 주소를 `DATABASE_URL`에 넣습니다.
2. Vercel에서 이 저장소를 Import, 환경변수(`.env.example` 참고)를 입력합니다. `DEV_LOGIN`은 넣지 않습니다.
3. 첫 배포 전(또는 스키마가 바뀔 때) DB에 테이블 생성: `DATABASE_URL=... npm run db:deploy`
4. 카카오 디벨로퍼스의 Web 도메인과 Redirect URI를 배포 주소로 등록합니다.
5. `vercel.json`의 크론이 하루 한 번 모집 마감 모임을 정리합니다 (홈 화면 방문 시에도 5분마다 정리).

## 4. 관리자 지정

카카오로 로그인한 뒤 `/me` 맨 아래의 **회원번호**를 `ADMIN_KAKAO_IDS`에 넣고 재배포하면 상단에 "관리자" 메뉴가 생깁니다.
