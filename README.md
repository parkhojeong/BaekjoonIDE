# bojx

백준 온라인 저지(acmicpc.net) 제출 페이지를 위한 크롬 확장입니다. 문제를 옆에 두고 코드를 작성하고, 제출하기 전에 예제를 돌려 보고 오류를 확인할 수 있습니다.

![문제 패널과 예제 실행 결과가 보이는 제출 페이지](docs/store/1-example-run.png)

화면의 문구는 영어입니다. (위 사진은 영어로 바꾸기 전에 찍은 것입니다.)

## 설치

1. 이 저장소를 내려받습니다(`git clone` 또는 ZIP).
2. 크롬에서 `chrome://extensions`를 열고 오른쪽 위의 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 눌러 이 폴더를 선택합니다.

## 지원 언어

C, C++, Python 3(및 PyPy3), Java

- C / C++의 언어 표준은 제출 양식에서 고른 언어를 따릅니다(`C++17` → `gnu++17`, `C11` → `gnu11`).
- Python 3와 PyPy3는 모두 같은 CPython으로 실행됩니다.
- Java는 제출 양식에서 어떤 버전(Java 8 / 11 / 15 등)을 골라도 같은 컴파일러로 실행됩니다.

## 기능

### 문제 보기

- **문제 패널**: 제출 페이지 왼쪽에 문제를 보여 줍니다. 한국어와 영어를 전환할 수 있고, 마지막에 고른 언어를 기억합니다(📌).

### 검사와 실행

- 실행 환경(컴파일러나 인터프리터)은 그 언어를 처음 쓸 때 한 번 불러오고, 이후에는 브라우저 창을 모두 닫을 때까지 메모리에 유지됩니다.
- **Check syntax** (`⌘;`): 브라우저 안에서 코드를 검사합니다(C / C++는 clang, Python은 CPython, Java는 javac). 오류 줄을 누르면 그 위치로 이동합니다.
- **Run examples** (`⌘'`): 예제 입력으로 코드를 실행하고 출력을 예제 출력과 비교합니다. 입력과 출력, 디버그 출력(stderr), 시간 초과(5초), 런타임 에러를 보여 줍니다. 런타임 에러나 시간 초과일 때는 IDE처럼 출력 순서대로의 콘솔, 원래 오류, 스택 추적(`at 함수 (main.cpp:줄)`, 누르면 이동), 종료 코드(SIGSEGV 등)를 보여 줍니다.
- **+ Example**: 직접 만든 예제입니다. 문제별로 저장되고 문제의 예제와 함께 실행됩니다. 기대 출력을 비워 두면 출력만 확인할 수 있습니다.

### 코드 작성

- **Drafts**: 작성 중인 코드가 문제별로 자동 저장되고, 예제를 실행할 때마다 결과와 함께 스냅샷이 남습니다. 목록에서 미리 본 뒤 불러올 수 있습니다.
- **Template**: 빈 에디터는 선택한 언어(C / C++ / Java / Python)의 템플릿으로 시작하고, 버튼으로 언제든 다시 적용할 수 있습니다. 템플릿은 확장의 설정에서 고칩니다.
- **자동완성** (C / C++ / Java / Python): 이름을 두 글자 입력하거나 `.` `->` `::` 뒤에서 후보 목록이 열립니다. 변수의 타입을 따라갑니다. `v.` 뒤에는 `vector`의 멤버, 구조체 변수 뒤에는 그 필드, Java의 `list.get(0).` 뒤에는 원소 타입의 메서드, Python의 `input().split()[0].` 뒤에는 `str` 메서드가 나옵니다. `↑` `↓`로 고르고 `Enter` / `Tab`으로 넣고 `Esc`로 닫으며, `Ctrl+Space`로 직접 열 수 있습니다. 버튼 줄의 **Autocomplete on/off** 버튼(`⌘.`, 지원 언어에서만 보임)이나 설정에서 켜고 끕니다.
- **주석 전환** (`⌘/`): 선택한 줄을 주석으로 바꾸거나 주석을 풉니다.

### 모든 페이지

- **📚 Workbooks 창**: 모든 BOJ 페이지의 오른쪽 아래에서 그룹별 문제집 이름을 보여 주고, 그룹별로 접을 수 있습니다. 이름을 누르면 그 문제집이 열립니다. 그룹은 그 그룹의 페이지를 방문하면 추가됩니다. 그룹과 별개로, 문제집 페이지(`/workbook/view/…`)에서 창을 열고 **＋ Add this workbook**을 누르면 **⭐ Shortcuts**에 넣어 둘 수 있습니다.
- **다크 모드**: 확장 아이콘 메뉴에서 사이트 전체의 다크 모드를 켭니다.

Windows / Linux에서는 `⌘` 대신 `Ctrl`을 씁니다.

## 제한 사항

검사와 실행은 BOJ 서버가 아니라 브라우저 안의 WebAssembly 실행 환경(C / C++는 clang, Python은 Pyodide, Java는 TeaVM)에서 이루어집니다. 여기서 통과한 코드가 BOJ에서는 틀릴 수 있고, 그 반대도 있습니다.

### C / C++

- 대상이 32비트(wasm32)입니다. `long`과 포인터가 4바이트입니다(BOJ에서는 8바이트). 큰 수에는 `long long`을 쓰세요.
- 재귀 깊이는 브라우저 때문에 약 10,000단계로 제한됩니다. BOJ에서 통과하는 깊은 재귀가 여기서는 멈출 수 있습니다.
- 실행 시간은 BOJ와 다르고, 메모리 제한은 검사하지 않습니다. 시간 제한은 문제와 상관없이 5초입니다.
- 자동완성은 처음에 준비하는 데 몇 초가 걸립니다(에디터를 처음 누를 때 시작합니다).

### C++만 해당

- 표준 라이브러리가 GCC의 libstdc++가 아니라 libc++입니다. `<ext/pb_ds/...>` 같은 GCC 전용 헤더는 없습니다(`<bits/stdc++.h>`는 대체 헤더를 제공합니다).
- 예제 실행에서는 예외(`try` / `throw`)가 동작하지 않습니다. 문법 검사에는 영향이 없습니다.

### Python

- Pyodide의 CPython 3.14로 실행됩니다. PyPy3도 CPython으로 실행되므로 실행 시간이 BOJ와 크게 다를 수 있습니다.
- 표준 라이브러리만 쓸 수 있습니다.
- 메모리 제한은 검사하지 않습니다. 시간 제한은 문제와 상관없이 5초입니다.
- 자동완성은 코드를 실행하지 않고, 소스를 읽어 타입을 추론합니다. 대입, 반복문, 함수 결과, 컨테이너 원소는 따라가지만, 타입 표기가 없는 함수 매개변수처럼 알 수 없는 값에는 후보를 내지 않습니다. 표준 라이브러리 모듈만 지원하고, 처음 쓸 때 Python을 불러오느라 1~2초 기다립니다.

### Java

- JVM이 아니라 [TeaVM](https://teavm.org)으로 WebAssembly로 컴파일해 실행합니다. Java 표준 라이브러리의 일부만 있어서, BOJ에서 되는 코드도 없는 기능(스레드, `Integer.sum`이나 `Long.max` 같은 일부 메서드)을 쓰면 여기서는 컴파일되지 않습니다.
- 입출력(`System.in`, `Scanner`, `BufferedReader`, `BufferedWriter`, `PrintWriter`), `printf` / `String.format`, `System.exit`는 확장이 자체로 만든 대체 구현입니다. 흔한 쓰임은 되지만 JVM과 똑같지는 않습니다(`Scanner`는 주요 메서드만, 서식은 `%d %s %c %b %f %e %x %o %n`).
- 배열 범위 초과, 0으로 나누기, null 참조는 Java 예외가 아니라 런타임 에러로 프로그램을 끝내므로 `try` / `catch`로 잡을 수 없습니다. 런타임 에러에는 스택 추적(줄 번호)이 없습니다. 잘못된 형 변환은 `ClassCastException` 없이 지나갑니다.
- 재귀 깊이는 함수에 따라 약 2,000~6,000단계로 제한됩니다(C / C++보다 얕음). BOJ에서 통과하는 깊은 재귀(큰 트리나 그래프의 DFS)가 여기서는 멈출 수 있습니다.
- BOJ와 마찬가지로 클래스 이름은 `Main`이어야 합니다.
- 자동완성은 컴파일러가 아니라 확장이 소스를 직접 읽어 만든 것입니다. 변수, 필드, 메서드 호출, 배열, 제네릭은 따라가지만, 람다의 매개변수나 `stream().map(...)`처럼 타입을 추론해야 하는 곳에서는 후보가 없거나 `Object`의 메서드만 나옵니다. 이 실행 환경에 있는 메서드만 보여 줍니다.
- 실행 시간은 BOJ와 다르고, 메모리 제한은 검사하지 않습니다. 시간 제한은 문제와 상관없이 5초입니다.

## 서드파티

- `clang/`: [YoWASP Clang](https://github.com/YoWASP/clang) (`@yowasp/clang` 21.1.4-3). LLVM / Clang, Apache License 2.0 with LLVM Exceptions. `clang/include/bits/stdc++.h`는 이 확장이 추가한 대체 헤더입니다.
- `vendor/wasi-shim.js`: [@bjorn3/browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) 0.4.2의 번들. MIT OR Apache-2.0.
- `vendor/pyodide/`: [Pyodide](https://github.com/pyodide/pyodide) 314.0.8(핵심 배포본의 일부). MPL-2.0. CPython과 그 표준 라이브러리를 포함합니다.
- `vendor/teavm/`: [TeaVM](https://github.com/konsoletyper/teavm)과 [teavm-javac](https://github.com/konsoletyper/teavm-javac)(teavm.org 플레이그라운드 빌드, 2025-06). TeaVM은 Apache License 2.0, 함께 들어 있는 javac(OpenJDK)는 GPLv2 with Classpath Exception입니다. `teavm-runtime.js`는 확장 페이지에서 돌도록 수정했고(`new Function` 제거), `compile-classlib-teavm.bin`은 메서드 이름(`getMessage`, `getClass`, `StringBuilder.append` 등)을 바로잡는 `patch-sdk.py`로 수정했습니다.

전체 표는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에, 라이선스 전문은 `licenses/`에 있으며 둘 다 패키지에 들어갑니다.

## 라이선스

확장의 자체 코드는 [Apache License 2.0](LICENSE)입니다(저작권 표시는 [NOTICE](NOTICE)). `clang/`과 `vendor/`의 서드파티 소프트웨어(및 `test/vendor/`의 CodeMirror)는 위에 적은 각자의 라이선스를 따릅니다.

## 개발

코드 구조는 [docs/structure.md](docs/structure.md)에 있습니다.

### 스토어 패키지

```
sh scripts/package.sh        # dist/bojx-<버전>.zip (테스트와 문서 제외)
```

스토어 문구와 권한 사유는 [docs/store-listing.md](docs/store-listing.md), 개인정보처리방침은 [docs/privacy.md](docs/privacy.md)에 있습니다.

### 테스트

```
node test/run.mjs            # 전체
node test/run.mjs bfs        # 이름에 "bfs"가 들어간 테스트만
node test/run.mjs Main.java  # Java 풀이만
node test/run.mjs completion # 자동완성 후보만
node test/run.mjs editor     # 에디터의 자동완성 목록만
node test/run.mjs warm       # 다시 실행할 때 실행 환경을 또 불러오지 않는지
node test/run.mjs workbook   # Workbooks 창
node test/run.mjs cleanup    # 창을 모두 닫으면 실행 환경을 놓는지
```

`test/cases/`의 풀이(입출력, 정렬, BFS / DFS, 다익스트라, DP, 유니온 파인드, 이분 탐색, 문자열, 스택, 큰 수, 실수 출력, 백트래킹 등)를 헤드리스 Chromium에 올린 확장의 **Run examples**로 실행하고 판정을 확인합니다. BOJ 페이지는 가짜로 대체하므로 acmicpc.net에는 접속하지 않습니다. Node 22 이상과 Chromium이 필요합니다(`npx playwright install chromium` 또는 `CHROME_PATH` 지정).

케이스 추가: `test/cases/<이름>/`에 예제(`1.in`, `1.out`, …)와 풀이(`Main.java`, `main.py`, `main.cpp`, `main.c` 중 아무거나)를 넣습니다. 실패해야 하는 케이스는 결과가 맞아야 할 정규식을 `expect.txt`에 적습니다. 자동완성 케이스는 `test/completions.mjs`(어디서 무엇이 나와야 하는지)와 `test/editor.mjs`(에디터에 입력하고 목록, 키, 켬/끔 확인)에 있습니다. 테스트 페이지의 에디터는 `test/vendor/codemirror/`의 CodeMirror 5(MIT)입니다.
