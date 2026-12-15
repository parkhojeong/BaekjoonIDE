# BaekjoonIDE

백준 온라인 저지(acmicpc.net) 제출 페이지를 위한 크롬 확장입니다. 문제를 옆에 두고 코드를 작성하고, 제출 전에 예제를 돌려 볼 수 있습니다.

![문제 패널, 에디터, Testcase 탭이 보이는 제출 페이지 (다크 모드)](docs/store/1-example-run.png)

## 설치

1. 이 저장소를 내려받습니다(`git clone` 또는 ZIP).
2. 크롬에서 `chrome://extensions`를 열고 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 눌러 이 폴더를 선택합니다.

## 기능

- **문제 패널**: 제출 페이지 왼쪽에 문제를 한국어 / 영어로 보여 주고, Submissions 탭에서 이 문제의 내 채점 결과(런타임 에러 설명, 틀리기 전까지 채점된 %)를 봅니다. Notes 탭에는 문제마다 Excalidraw로 그림을 그리고 메모를 남길 수 있습니다.
- **Run** (▶, `⌘'`): 브라우저 안에서 예제를 실행해 출력을 비교합니다. 결과는 에디터 아래 Test Result 탭에, 컴파일 오류 위치는 에디터 안에 표시됩니다.
- **Testcase 탭**: 직접 만든 예제를 문제별로 저장해 함께 실행합니다.
- **타이머**: 문제별 제한 시간을 정하고 남은 시간을 봅니다.
- **소스 코드 공개 드롭다운**: 언어 선택 오른쪽에서 공개 여부를 고릅니다.
- **Drafts**, **템플릿**: 코드를 문제별로 자동 저장하고, 언어별 템플릿으로 시작합니다.
- **자동완성** (`⌘.`로 켜고 끔), **주석 전환** (`⌘/`), 단축키 목록
- **📚 문제집 창**, **다크 모드**: 모든 BOJ 페이지에서 씁니다.

지원 언어는 C, C++, Python 3(및 PyPy3), Java입니다. 자세한 설명은 [docs/features.md](docs/features.md)에 있습니다.

## 제한 사항

실행은 BOJ 서버가 아니라 브라우저 안의 WebAssembly(clang, Pyodide, TeaVM)에서 이루어지므로 결과가 BOJ와 다를 수 있습니다. 시간 제한은 5초로 고정이고 메모리 제한은 검사하지 않습니다. C / C++는 32비트라 `long`이 4바이트이고, Java는 표준 라이브러리의 일부만 있습니다. 언어별 내용은 [docs/limitations.md](docs/limitations.md)에 있습니다.

## 라이선스

확장의 자체 코드는 [Apache License 2.0](LICENSE)입니다([NOTICE](NOTICE)). 함께 들어 있는 clang(LLVM), Pyodide(CPython), TeaVM(javac)은 각자의 라이선스를 따릅니다([THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), `licenses/`).

## 개발

```
node test/run.mjs            # 테스트 (헤드리스 Chromium, acmicpc.net에는 접속하지 않음)
sh scripts/package.sh        # 스토어 패키지: dist/baekjoonide-<버전>.zip
```

- 코드 구조: [docs/structure.md](docs/structure.md)
- 테스트: [docs/testing.md](docs/testing.md)
- 스토어 문구와 권한 사유: [docs/store-listing.md](docs/store-listing.md), 개인정보처리방침: [docs/privacy.md](docs/privacy.md)
