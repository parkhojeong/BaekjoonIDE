# Third-party software

This extension bundles the following third-party software. Each is distributed under its
own license; the full license texts are in [`licenses/`](licenses/), and the links point
to the source code.

| Bundled at | Software | Version | License | License text | Source |
| --- | --- | --- | --- | --- | --- |
| `clang/` | LLVM / Clang / LLD, libc++, compiler-rt (built for WebAssembly) | 21.1.4 | Apache License 2.0 with LLVM Exceptions | `licenses/LLVM.txt` | https://github.com/llvm/llvm-project |
| `clang/` | YoWASP Clang (the WebAssembly build and its JavaScript package) | `@yowasp/clang` 21.1.4-3 | Apache License 2.0 | `licenses/YoWASP-clang.txt` | https://github.com/YoWASP/clang |
| `clang/` (inside `llvm-resources.tar`) | wasi-libc (includes musl) | as shipped with the above | Apache License 2.0 with LLVM Exceptions / Apache License 2.0 / MIT; parts under their original licenses (MIT, BSD, CC0) | `licenses/wasi-libc.txt`, `wasi-libc-APACHE-LLVM.txt`, `wasi-libc-APACHE.txt`, `wasi-libc-MIT.txt`, `wasi-libc-musl-COPYRIGHT.txt` | https://github.com/WebAssembly/wasi-libc |
| `vendor/wasi-shim.js` | @bjorn3/browser_wasi_shim | 0.4.2 | MIT OR Apache-2.0 | `licenses/browser_wasi_shim-MIT.txt`, `browser_wasi_shim-APACHE.txt` | https://github.com/bjorn3/browser_wasi_shim |
| `vendor/pyodide/` | Pyodide (core distribution, part) | 314.0.8 | MPL-2.0 | `licenses/Pyodide.txt` | https://github.com/pyodide/pyodide |
| `vendor/pyodide/` | CPython and its standard library | 3.14 | PSF License | `licenses/CPython.txt` | https://github.com/python/cpython |
| `vendor/teavm/` | TeaVM (compiler, runtime, class library) | teavm.org playground build, 2025-06 | Apache License 2.0 | `licenses/TeaVM.txt` | https://github.com/konsoletyper/teavm, https://github.com/konsoletyper/teavm-javac |
| `vendor/teavm/compiler.wasm` | javac (OpenJDK), compiled by TeaVM | as shipped with teavm-javac | GPL-2.0 with Classpath Exception | `licenses/OpenJDK.txt` | https://github.com/openjdk/jdk, https://github.com/konsoletyper/teavm-javac |

The license texts were taken from each project's repository (2026-12-14).

Changes made by this extension:

- `clang/include/bits/stdc++.h` is a stand-in header written for this extension.
- `vendor/teavm/teavm-runtime.js` is TeaVM's runtime with `new Function` replaced, so it runs
  under an extension page's content security policy.
- `vendor/teavm/compile-classlib-teavm.bin` is TeaVM's class library archive with method
  names corrected (`getMessage`, `getClass`, `StringBuilder.append`, ...); the script that
  does it is `vendor/teavm/patch-sdk.py` in the source repository.

The extension's own code is under the Apache License 2.0 (see `LICENSE` and `NOTICE`).
Source of this extension: https://github.com/parkhojeong/boj-extension
