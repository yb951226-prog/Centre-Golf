# ⛳ 스크린골프장 예약 시스템

아파트 스크린골프장 당일 예약 관리 웹사이트입니다.

---

## 📁 파일 구조

```
golf-reservation/
├── pages/
│   ├── index.tsx        ← 예약 현황 달력 (주민용)
│   ├── book.tsx         ← 예약하기 페이지 (주민용)
│   ├── admin.tsx        ← 관리자 페이지 (동대표용)
│   └── _app.tsx
├── lib/
│   └── supabase.ts      ← DB 연결 설정 + SQL 스크립트
├── styles/
│   ├── globals.css
│   ├── Home.module.css
│   ├── Book.module.css
│   └── Admin.module.css
├── .env.local           ← 환경변수 (수정 필요)
├── package.json
└── tsconfig.json
```

---

## 🚀 배포 순서 (30분이면 완료!)

### STEP 1 — Supabase 데이터베이스 만들기

1. https://supabase.com 접속 → **Start your project** 클릭
2. GitHub 계정으로 로그인
3. **New project** 클릭
   - Name: `golf-reservation`
   - Database Password: 기억할 수 있는 비밀번호 입력
   - Region: **Northeast Asia (Seoul)** 선택
4. 프로젝트 생성 완료 대기 (약 1분)
5. 왼쪽 메뉴 **SQL Editor** 클릭
6. **New query** 클릭 후 아래 SQL 전체 복사/붙여넣기 후 **Run** 클릭:

```sql
CREATE TABLE reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  time TEXT NOT NULL,
  duration INTEGER NOT NULL CHECK (duration IN (60, 90)),
  people INTEGER NOT NULL CHECK (people BETWEEN 1 AND 8),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  fee INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX unique_reservation ON reservations(date, time)
  WHERE status != 'cancelled';

ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "누구나 예약 목록 조회 가능" ON reservations
  FOR SELECT USING (true);

CREATE POLICY "누구나 예약 신청 가능" ON reservations
  FOR INSERT WITH CHECK (true);

-- 관리자(확정/취소)는 Supabase 대시보드에서 직접 또는 서비스키로 처리
CREATE POLICY "서비스 롤로 업데이트 가능" ON reservations
  FOR UPDATE USING (true);
```

7. 왼쪽 메뉴 **Project Settings** → **API** 클릭
8. 아래 두 가지 값을 복사해 두기:
   - **Project URL** (https://xxx.supabase.co 형태)
   - **anon public** 키

---

### STEP 2 — 코드를 GitHub에 올리기

1. https://github.com 접속 → 로그인 (계정 없으면 가입)
2. **New repository** 클릭
   - Repository name: `golf-reservation`
   - Private 선택 (주민 접근 차단)
   - **Create repository** 클릭
3. 컴퓨터에 Git이 없으면 https://git-scm.com 에서 설치
4. 터미널(맥) 또는 명령 프롬프트(윈도우) 열기:

```bash
cd golf-reservation  # 이 폴더로 이동
git init
git add .
git commit -m "첫 배포"
git branch -M main
git remote add origin https://github.com/내아이디/golf-reservation.git
git push -u origin main
```

> ⚠️ `.env.local` 파일은 GitHub에 올라가지 않도록 아래 파일도 만드세요:

`.gitignore` 파일을 만들고 아래 내용 입력:
```
.env.local
.env
node_modules/
.next/
```

---

### STEP 3 — Vercel로 배포하기

1. https://vercel.com 접속 → **Sign Up** → **Continue with GitHub**
2. **Add New Project** 클릭
3. `golf-reservation` 저장소 선택 → **Import**
4. **Environment Variables** 섹션에서 아래 변수 추가:

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public 키 |
| `NEXT_PUBLIC_ADMIN_PW` | 원하는 관리자 비밀번호 |
| `NEXT_PUBLIC_BANK_NAME` | 은행명 (예: 국민은행) |
| `NEXT_PUBLIC_BANK_ACCOUNT` | 계좌번호 |
| `NEXT_PUBLIC_BANK_HOLDER` | 예금주명 |

5. **Deploy** 클릭
6. 배포 완료 후 URL 확인 (예: `golf-reservation.vercel.app`)

---

## 📱 주민 배포 방법

배포된 URL을 주민들에게 알려주세요:

**추천 방법 3가지:**
1. QR코드 출력 → 골프장 입구에 부착
   - https://qr.io 에서 무료로 QR 생성 가능
2. 카카오톡 단톡방에 링크 고정 메시지
3. 아파트 게시판에 URL 안내문 부착

---

## 🔐 관리자 사용법

1. `https://사이트주소/admin` 접속
2. 설정한 비밀번호 입력
3. 예약 목록에서:
   - **✅ 입금 확인 → 예약 확정** 버튼: 입금 확인 시 클릭
   - **취소** 버튼: 예약 취소 처리

---

## 💡 요금 변경 방법

`pages/book.tsx` 파일 상단의 FEES 값을 수정:
```ts
const FEES: Record<number, number> = { 60: 8000, 90: 10000 }
//                                          ↑1시간  ↑1.5시간
```

수정 후 git push 하면 Vercel이 자동으로 재배포합니다.

---

## 🆘 문제 발생 시

- Supabase 연결 오류: `.env.local` URL/KEY 값 재확인
- 배포 실패: Vercel 대시보드 > Deployments > 에러 로그 확인
- 중복 예약 오류: 정상 동작 (같은 시간 중복 방지 기능)
