# 개인정보처리방침 (bojx)

최종 수정: 2026-12-14

bojx는 백준 온라인 저지(acmicpc.net)에서만 동작하는 크롬 확장입니다. **개발자를 포함한 어느 서버로도 사용자의 데이터를 보내지 않습니다.**

## 저장하는 데이터

모두 사용자의 브라우저 안(크롬 확장 저장소)에만 저장합니다.

| 데이터 | 용도 | 저장 위치 |
| --- | --- | --- |
| 작성 중인 코드(임시저장), 예제 실행 결과 요약 | 문제별 자동 저장·복원 | 이 기기 (`chrome.storage.local`) |
| 직접 추가한 예제 | 예제 실행 | 이 기기 |
| 최근 본 문제의 본문 (최대 100개) | 제출 페이지에 문제 표시 | 이 기기 |
| 그룹 이름·번호, 그룹 문제집 이름, 문제집 바로가기 | 문제집 창 | 이 기기 |
| 설정 (다크모드, 자동완성 켬/끔, 코드 템플릿) | 설정 유지 | 크롬 동기화 저장소 (`chrome.storage.sync`) |

크롬 동기화를 켜 두었다면 설정 항목은 Chrome이 사용자의 Google 계정으로 동기화합니다. 이는 Chrome의 기능이며 개발자는 접근할 수 없습니다.

## 네트워크 요청

- 확장이 보내는 요청은 사용자가 보고 있는 acmicpc.net 자체에 대한 것뿐입니다 (문제 본문, 그룹의 문제집 목록 페이지). 사용자의 로그인 상태 그대로 요청하며, 아이디·비밀번호·쿠키를 읽거나 저장하지 않습니다.
- 문법 검사, 예제 실행, 자동완성은 확장에 들어 있는 컴파일러·인터프리터(WebAssembly)로 브라우저 안에서 처리합니다. 코드는 기기 밖으로 나가지 않습니다.
- 분석 도구, 광고, 추적 코드를 쓰지 않습니다. 외부에서 코드를 내려받아 실행하지 않습니다.

## 데이터 삭제

확장을 삭제하면 저장된 데이터가 함께 지워집니다. 임시저장·추가 예제·그룹·바로가기는 확장 안에서 개별로 지울 수 있습니다.

## 문의

https://github.com/parkhojeong/boj-extension/issues

---

# Privacy Policy (bojx)

bojx is a Chrome extension that works only on Baekjoon Online Judge (acmicpc.net). **It does not send any user data to any server, including the developer's.**

- **Stored data** (in the browser's extension storage only): code drafts and a summary of example-run results, your own test cases, the text of recently viewed problems (up to 100), group names and workbook names, workbook shortcuts — on this device (`chrome.storage.local`); settings (dark mode, autocomplete on/off, code templates) — in Chrome's sync storage (`chrome.storage.sync`), which Chrome may sync through your Google account. The developer has no access to any of it.
- **Network**: the only requests the extension makes are to acmicpc.net itself (problem pages, a group's workbook list), with your existing session. It does not read or store credentials or cookies. Syntax checking, running examples and code completion happen inside the browser with the bundled WebAssembly compilers and interpreters; your code never leaves the device.
- No analytics, ads or tracking. No remotely hosted code.
- **Deleting data**: removing the extension removes everything it stored.
- **Contact**: https://github.com/parkhojeong/boj-extension/issues
