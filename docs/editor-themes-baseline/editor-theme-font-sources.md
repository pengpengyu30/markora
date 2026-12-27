# 编辑器主题字体来源记录

本文档记录 Phase 3 冻结的编辑器主题字体资源。运行时只加载仓库内的 WOFF2 文件，不请求 Google Fonts 或其他网络字体服务。

## 来源与版本

| 内部 CSS family | 上游来源 | 精确版本 | subset、样式与权重 | 本地资源 | 许可证 |
| --- | --- | --- | --- | --- | --- |
| `Tolaria Inter` | [Google Fonts CSS2 Inter](https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap)，CDN family path `inter/v20` | Inter v20 | Latin variable，normal，100-900 | `src/editorThemes/fonts/inter-latin-var.woff2` | `OFL-Inter.txt`，Copyright 2020 The Inter Project Authors |
| `Tolaria Source Serif` | [Google Fonts CSS2 Source Serif 4](https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,wght@0,200..900;1,200..900&display=swap)，CDN family path `sourceserif4/v14` | Source Serif 4 v14 | Latin variable，normal 与 italic，200-900 | `src/editorThemes/fonts/source-serif-latin-var.woff2`、`src/editorThemes/fonts/source-serif-latin-italic-var.woff2` | `OFL-Source-Serif-4.txt`，Copyright 2014 The Source Serif 4 Project Authors |
| `Tolaria JetBrains Mono` | [Google Fonts CSS2 JetBrains Mono](https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap)，CDN family path `jetbrainsmono/v24` | JetBrains Mono v24 | Latin variable，normal 与 italic，100-800 | `src/editorThemes/fonts/jetbrains-mono-latin-var.woff2`、`jetbrains-mono-latin-italic-var.woff2` | `OFL-JetBrains-Mono.txt`，Copyright 2020 The JetBrains Mono Project Authors |

字体文件保留对应的上游 OFL 1.1 文本，并使用隔离的内部 family 名称。CJK 和其他未覆盖的 glyph range 由 `editorThemeFonts.css` 中显式声明的系统 fallback 处理。

## 内容哈希

以下 SHA-256 用于确认本地资源未被构建或手工替换。重新取得上游资源时，必须同时更新本表、字体版本记录和对应的审查记录。

| 文件 | 大小 | SHA-256 |
| --- | ---: | --- |
| `inter-latin-var.woff2` | 72,920 bytes | `2c295d99e26dcf357d4d01bcf270fd6924b600c9a13dd8c363ef114f4c6976fa` |
| `source-serif-latin-var.woff2` | 122,360 bytes | `f2ea9c12d2fe9bd3a9589b02ad2c0909da88f30938c91adc838c4f4098f9f9e0` |
| `source-serif-latin-italic-var.woff2` | 130,188 bytes | `96e6393209728ab93c334ae739af8a040cd2006c82e8614d6465a8084db88f89` |
| `jetbrains-mono-latin-var.woff2` | 40,404 bytes | `18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e` |
| `jetbrains-mono-latin-italic-var.woff2` | 42,964 bytes | `a8afa085e9ca5e53434e2ee918ba6b65c7dd4dda56509976b36591478c99d62e` |

## 生产产物验证

完成 `pnpm build` 后运行：

```bash
pnpm editor-theme:verify-font-assets
```

检查器会扫描 `dist` 中的生产 CSS，确认 5 个字体 face 的 URL 均为本地 WOFF2，且每个 URL 都解析到实际存在、具有 `wOF2` 文件头的产物。该检查不访问网络，也不修改项目外部状态。
