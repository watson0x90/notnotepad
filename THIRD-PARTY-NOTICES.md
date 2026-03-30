# Third-Party Notices

NotNotepad incorporates third-party open-source software. The following is a list of these components, their licenses, and links to their source code.

---

## Tiptap

**Packages:** @tiptap/core, @tiptap/react, @tiptap/pm, @tiptap/starter-kit, @tiptap/markdown, @tiptap/suggestion, and all @tiptap/extension-* packages
**Version:** 3.21.0
**License:** MIT
**Copyright:** Copyright (c) 2024 Tiptap GmbH
**Homepage:** https://tiptap.dev
**Source:** https://github.com/ueberdosis/tiptap

Tiptap is a headless, framework-agnostic rich text editor built on ProseMirror.

---

## ProseMirror

**Included via:** @tiptap/pm
**License:** MIT
**Copyright:** Copyright (c) 2015-2024 Marijn Haverbeke
**Homepage:** https://prosemirror.net
**Source:** https://github.com/ProseMirror

ProseMirror is the underlying editing framework that powers Tiptap.

---

## React

**Packages:** react, react-dom
**Version:** 18.3.1
**License:** MIT
**Copyright:** Copyright (c) Meta Platforms, Inc. and affiliates
**Homepage:** https://reactjs.org
**Source:** https://github.com/facebook/react

---

## lowlight

**Version:** 3.3.0
**License:** MIT
**Copyright:** Copyright (c) 2016 Titus Wormer
**Homepage:** https://github.com/wooorm/lowlight
**Source:** https://github.com/wooorm/lowlight

Virtual syntax highlighting using highlight.js grammars. Used for code block syntax highlighting.

---

## highlight.js

**Included via:** lowlight
**License:** BSD-3-Clause
**Copyright:** Copyright (c) 2006 Ivan Sagalaev
**Homepage:** https://highlightjs.org
**Source:** https://github.com/highlightjs/highlight.js

The syntax highlighting grammars used by lowlight are from highlight.js.

---

## KaTeX

**Package:** katex
**Version:** 0.16.44
**License:** MIT
**Copyright:** Copyright (c) 2013-2024 Khan Academy and other contributors
**Homepage:** https://katex.org
**Source:** https://github.com/KaTeX/KaTeX

Fast math typesetting library. Used for rendering LaTeX mathematics.

---

## Mermaid

**Version:** 11.13.0
**License:** MIT
**Copyright:** Copyright (c) 2014-2024 Knut Sveidqvist
**Homepage:** https://mermaid.js.org
**Source:** https://github.com/mermaid-js/mermaid

Diagramming and charting tool. Used for rendering Mermaid diagrams in code blocks.

---

## tippy.js

**Version:** 6.3.7
**License:** MIT
**Copyright:** Copyright (c) 2017-2024 atomiks
**Homepage:** https://atomiks.github.io/tippyjs
**Source:** https://github.com/atomiks/tippyjs

Tooltip and popover positioning library. Used for positioning suggestion popups and floating menus.

---

## Vite

**Version:** 5.4.21
**License:** MIT
**Copyright:** Copyright (c) 2019-present Evan You and Vite contributors
**Homepage:** https://vite.dev
**Source:** https://github.com/vitejs/vite

Build tool for the webview bundle.

---

## esbuild

**Version:** 0.20.2
**License:** MIT
**Copyright:** Copyright (c) 2020 Evan Wallace
**Homepage:** https://esbuild.github.io
**Source:** https://github.com/evanw/esbuild

Build tool for the extension host bundle.

---

## TypeScript

**Version:** 5.9.3
**License:** Apache-2.0
**Copyright:** Copyright (c) Microsoft Corporation
**Homepage:** https://www.typescriptlang.org
**Source:** https://github.com/microsoft/TypeScript

---

## Vitest

**Version:** 1.6.1
**License:** MIT
**Copyright:** Copyright (c) 2021-present Anthony Fu
**Homepage:** https://vitest.dev
**Source:** https://github.com/vitest-dev/vitest

Unit testing framework.

---

## Mocha

**Version:** 11.7.5
**License:** MIT
**Copyright:** Copyright (c) 2011-2024 OpenJS Foundation and contributors
**Homepage:** https://mochajs.org
**Source:** https://github.com/mochajs/mocha

Integration test framework.

---

## glob

**Version:** 13.0.6
**License:** BlueOak-1.0.0
**Copyright:** Copyright (c) Isaac Z. Schlueter
**Source:** https://github.com/isaacs/node-glob

File matching utility used in the test runner.

---

## License Texts

### MIT License

```
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### BSD-3-Clause License (highlight.js)

```
Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software
   without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### Apache License 2.0 (TypeScript)

Full text available at: https://www.apache.org/licenses/LICENSE-2.0

### Blue Oak Model License 1.0.0 (glob)

Full text available at: https://blueoakcouncil.org/license/1.0.0
