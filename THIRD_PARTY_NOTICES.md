# Third-party software

This extension bundles the following third-party software. Each is distributed under its
own license; the links point to the full license texts and the source code.

| Bundled at | Software | Version | License | Source |
| --- | --- | --- | --- | --- |
| `clang/` | YoWASP Clang (LLVM / Clang / LLD built for WebAssembly) | `@yowasp/clang` 21.1.4-3 | [Apache License 2.0 with LLVM Exceptions](https://llvm.org/LICENSE.txt); packaging [ISC](https://github.com/YoWASP/clang/blob/main/LICENSE.txt) | https://github.com/YoWASP/clang, https://github.com/llvm/llvm-project |
| `clang/` (inside `llvm-resources.tar`) | wasi-libc, libc++, compiler-rt | as shipped with the above | [wasi-libc licenses](https://github.com/WebAssembly/wasi-libc/blob/main/LICENSE) (MIT / Apache-2.0 with LLVM Exceptions / BSD), Apache License 2.0 with LLVM Exceptions | https://github.com/WebAssembly/wasi-libc, https://github.com/llvm/llvm-project |
| `vendor/wasi-shim.js` | @bjorn3/browser_wasi_shim | 0.4.2 | [MIT OR Apache-2.0](https://github.com/bjorn3/browser_wasi_shim#license) | https://github.com/bjorn3/browser_wasi_shim |
| `vendor/pyodide/` | Pyodide (core distribution, part) | 314.0.8 | [MPL-2.0](https://github.com/pyodide/pyodide/blob/main/LICENSE) | https://github.com/pyodide/pyodide |
| `vendor/pyodide/` | CPython and its standard library | 3.14 | [PSF License](https://docs.python.org/3/license.html) | https://github.com/python/cpython |
| `vendor/teavm/` | TeaVM (compiler, runtime, class library) | teavm.org playground build, 2025-06 | [Apache License 2.0](https://github.com/konsoletyper/teavm/blob/master/LICENSE) | https://github.com/konsoletyper/teavm, https://github.com/konsoletyper/teavm-javac |
| `vendor/teavm/compiler.wasm` | javac (OpenJDK), compiled by TeaVM | as shipped with teavm-javac | [GPL-2.0 with Classpath Exception](https://openjdk.org/legal/gplv2+ce.html) | https://github.com/openjdk/jdk, https://github.com/konsoletyper/teavm-javac |

Changes made by this extension:

- `clang/include/bits/stdc++.h` is a stand-in header written for this extension.
- `vendor/teavm/teavm-runtime.js` is TeaVM's runtime with `new Function` replaced, so it runs
  under an extension page's content security policy.
- `vendor/teavm/compile-classlib-teavm.bin` is TeaVM's class library archive with method
  names corrected (`getMessage`, `getClass`, `StringBuilder.append`, ...); the script that
  does it is `vendor/teavm/patch-sdk.py` in the source repository.

Source of this extension: https://github.com/parkhojeong/boj-extension
