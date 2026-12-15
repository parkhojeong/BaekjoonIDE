# Third-party software

This extension bundles the following third-party software. Each is distributed under its
own license; the full license texts are in [`licenses/`](licenses/), and the links point
to the source code.

| Bundled at | Software | Version | License | License text | Source |
| --- | --- | --- | --- | --- | --- |
| `third_party/clang/` | LLVM / Clang / LLD, libc++, compiler-rt (built for WebAssembly) | 21.1.4 | Apache License 2.0 with LLVM Exceptions | `licenses/LLVM.txt` | https://github.com/llvm/llvm-project |
| `third_party/clang/` | YoWASP Clang (the WebAssembly build and its JavaScript package) | `@yowasp/clang` 21.1.4-3 | Apache License 2.0 | `licenses/YoWASP-clang.txt` | https://github.com/YoWASP/clang |
| `third_party/clang/` (inside `llvm-resources.tar`) | wasi-libc (includes musl) | as shipped with the above | Apache License 2.0 with LLVM Exceptions / Apache License 2.0 / MIT; parts under their original licenses (MIT, BSD, CC0) | `licenses/wasi-libc.txt`, `wasi-libc-APACHE-LLVM.txt`, `wasi-libc-APACHE.txt`, `wasi-libc-MIT.txt`, `wasi-libc-musl-COPYRIGHT.txt` | https://github.com/WebAssembly/wasi-libc |
| `third_party/wasi-shim.js` | @bjorn3/browser_wasi_shim | 0.4.2 | MIT OR Apache-2.0 | `licenses/browser_wasi_shim-MIT.txt`, `browser_wasi_shim-APACHE.txt` | https://github.com/bjorn3/browser_wasi_shim |
| `third_party/pyodide/` | Pyodide (core distribution, part) | 314.0.8 | MPL-2.0 | `licenses/Pyodide.txt` | https://github.com/pyodide/pyodide |
| `third_party/pyodide/` | CPython and its standard library | 3.14 | PSF License | `licenses/CPython.txt` | https://github.com/python/cpython |
| `third_party/teavm/` | TeaVM (compiler, runtime, class library) | teavm.org playground build, 2025-06 | Apache License 2.0 | `licenses/TeaVM.txt` | https://github.com/konsoletyper/teavm, https://github.com/konsoletyper/teavm-javac |
| `third_party/excalidraw/` | Excalidraw, with React and the packages it uses (bundled) | `@excalidraw/excalidraw` 0.18.1, React 18.3.1 | MIT (Excalidraw, React and most packages); Apache-2.0, CC0-1.0, 0BSD, Zlib for some; each listed with its text | `licenses/Excalidraw-bundle.txt` | https://github.com/excalidraw/excalidraw, https://github.com/facebook/react |
| `third_party/excalidraw/fonts/` | Excalifont, Virgil, Assistant, Nunito, Lilita One, Cascadia Code, Liberation Sans, Comic Shanns (shipped with Excalidraw) | as shipped with Excalidraw 0.18.1 | SIL Open Font License 1.1; Comic Shanns: MIT | `licenses/Excalidraw-fonts.txt` | https://github.com/excalidraw/excalidraw |
| `third_party/teavm/compiler.wasm` | javac (OpenJDK), compiled by TeaVM | as shipped with teavm-javac | GPL-2.0 with Classpath Exception | `licenses/OpenJDK.txt` | https://github.com/openjdk/jdk, https://github.com/konsoletyper/teavm-javac |

The license texts were taken from each project's repository (2026-12-14).

Changes made by this extension:

- `third_party/clang/include/bits/stdc++.h` is a stand-in header written for this extension.
- `third_party/teavm/teavm-runtime.js` is TeaVM's runtime with `new Function` replaced, so it runs
  under an extension page's content security policy.
- `third_party/teavm/compile-classlib-teavm.bin` is TeaVM's class library archive with method
  names corrected (`getMessage`, `getClass`, `StringBuilder.append`, ...); the script that
  does it is `third_party/teavm/patch-sdk.py` in the source repository.
- `third_party/excalidraw/` is Excalidraw's npm package and React bundled into ES modules by
  `scripts/build-excalidraw.sh` in the source repository. In the bundle, the CDN Excalidraw falls
  back on for its fonts is replaced by the extension's own copy; Mermaid import is replaced by a
  stub, and the Xiaolai font is left out.

The extension's own code is under the Apache License 2.0 (see `LICENSE` and `NOTICE`).
Source of this extension: https://github.com/parkhojeong/boj-extension
