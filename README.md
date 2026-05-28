# 📒 교무수첩 (teacher-notebook)

수업·학급 업무를 화면 옆에 띄워두는 **투명 사이드 도크** 데스크탑 앱입니다.  
할 일, 시간표, 학생 명단, 상담·생활지도, 학급 일정, 메모, 수업 캡처를 한 창에서 관리하고, 테마를 자유롭게 꾸밀 수 있습니다.

> **Teacher Notebook** — a translucent side-dock for classroom work on Windows. Auto-updates via GitHub Releases.

---

## ✨ 주요 기능

| 탭 | 내용 |
|----|------|
| **할 일** | 오늘 할 일·완료 목록, **오늘 시간표**(교시별 과목·종/쉬는 시간), 월간 캘린더(학급 일정·상담일 표시). 패널 구분선 드래그로 높이 조절 |
| **학생명단** | 학생 등록·사진·연락처·메모 |
| **학급일정** | 학급 행사·일정 관리 |
| **상담기록** | 학생별 상담 기록, 후속 조치. 목록/상세 영역 크기 드래그 조절 |
| **생활지도** | 생활지도 기록 |
| **메모** | 빠른 메모 |
| **수업캡처** | 수업용 포토카드·캡처 |
| **꾸미기** | 테마 프리셋, 그라데이션·헤더 색, 포인트 색, 내 테마 저장 |
| **설정** | 언어(한·영·中·日), 도크 위치, 앱 높이, 항상 위, **Windows 시작 시 자동 실행**, 데이터 초기화 |

**공통**

- 상단 **YouTube 배경 음악** 플레이리스트
- **데스크탑 모드** — 테두리 없는 투명 창
- **자동 업데이트** — 새 버전이 GitHub Release에 올라오면 다음 실행 시 적용

---

## 📥 설치

최신 버전: **[Releases](https://github.com/chapoko/teacher-notebook/releases/latest)**

| OS | 파일 |
|----|------|
| **Windows** (64비트) | `teacher-notebook_x.y.z_x64-setup.exe` |

현재 공식 배포는 **Windows NSIS 설치형**입니다. macOS용 `.dmg`는 이 저장소 설정(`bundle.targets: ["nsis"]`) 기준으로 릴리스에 포함되지 않습니다.

설치 후 새 버전은 **자동 업데이트**로 받을 수 있습니다 (`latest.json` + 서명된 설치 파일).

### ⚠️ 보안 경고 (코드 서명 없음)

상용 코드 서명 인증서가 없어 첫 설치·실행 시 **SmartScreen** 등 경고가 나올 수 있습니다. 악성 프로그램이 아니며, 한 번만 허용하면 됩니다.

1. 설치 파일 실행 시 **「Windows의 PC 보호」** 창이 뜨면  
2. **「추가 정보」** → **「실행」**  
3. 이후에는 경고 없이 실행됩니다.

자세한 설명: **[INSTALL.md](INSTALL.md)**

---

## 🛠 기술 스택

- **[Tauri 2](https://tauri.app/)** (Rust + WebView2)
- **React 18 (UMD) + Babel standalone** — 번들러 없이 JSX 실행
- 데이터: `localStorage` (`teacher-notebook.v1`, `teacher-notebook.tweaks` 등)
- 플러그인: `updater`, `opener`, `notification`, `autostart`

## 📂 프로젝트 구조

```
교무수첩 - 사이드 도크 v2.html    # Tauri 진입 HTML
v2/                               # React 화면·스토어·i18n
styles.css
src-tauri/                        # Tauri (Rust) 설정·번들
scripts/
  build-dist.mjs                  # dist/ 동기화 (빌드 전처리)
  make-latest-json.mjs            # GitHub 자동 업데이트용 latest.json
.github/workflows/release.yml     # 태그 push 시 빌드·릴리스 (선택)
```

## 💻 개발 / 빌드

```bash
npm install
npm run dev          # 개발 실행
npm run build        # Windows 설치 파일 빌드
```

### 로컬 릴리스 빌드 (서명 + latest.json)

```powershell
# 서명 키 경로 (.env.example 참고)
$env:TAURI_SIGNING_PRIVATE_KEY_PATH = "$env:USERPROFILE\.tauri\teacher-notebook.key"
npm run build
node scripts/make-latest-json.mjs "v0.4.10 변경 사항"
```

생성물:

- `src-tauri/target/release/bundle/nsis/teacher-notebook_0.4.10_x64-setup.exe`
- 프로젝트 루트 `latest.json`

GitHub Release에 **설치 exe**와 **`latest.json`**을 올리고, 태그는 **`v0.4.10`** 형식으로 맞춥니다.  
자세한 배포 절차: **[README-tauri.md](README-tauri.md)**

### GitHub Actions로 자동 릴리스

`src-tauri/tauri.conf.json` / `Cargo.toml` / `package.json` 버전을 맞춘 뒤:

```bash
git tag v0.4.10
git push origin v0.4.10
```

저장소 Secrets에 `TAURI_SIGNING_PRIVATE_KEY`(또는 경로 방식)가 설정되어 있어야 합니다.

---

## 📄 관련 문서

- [README-tauri.md](README-tauri.md) — Tauri 빌드·서명·릴리스 상세
- [INSTALL.md](INSTALL.md) — 설치·보안 경고 안내
- [.env.example](.env.example) — 서명 키 환경 변수 예시
