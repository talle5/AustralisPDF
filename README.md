# AustralisPDF

**English** · [Português (BR)](README.pt-BR.md)

**Live Demo:** [aurora-kappa-one.vercel.app](https://aurora-kappa-one.vercel.app/)

A **100% client-side** PDF editor and tool suite built on the [Stirling-PDF `v3.5.0`](https://github.com/Stirling-Tools/Stirling-PDF) UI, with no Java/Spring backend. All document processing runs locally in the browser via **WebAssembly** (Go + `pdfcpu` and C++ PDFium).

## Overview

- **Local engine in a Worker**: `pdfcpu.wasm` runs inside a Dedicated Web Worker ([`src/workers/pdfcpuWorker.ts`](src/workers/pdfcpuWorker.ts)) through the bridge in [`src/brain/`](src/brain/) using Protocol v2 (JSON control plane + reusable [`BufferArena`](pdfcpu-wasm/internal/bridge/arena.go), direct `File` streaming, `pdfcpuPipeline` chaining, and automatic recycling above 128 MiB or after 2 min idle).
- **Full client-side UI**: viewer with ruler, SuperSearch, text editor (`pdfTextEditor`), signing, annotations, redaction, and thumbnails powered by `@embedpdf/*`, `pdfjs-dist`, and `@cantoo/pdf-lib`.
- **No cloud, no telemetry**: cloud integrations, accounts/login, PostHog, Scarf, and REST API docs have been removed.

## Operations (`32/51` local + 1 partial)

Methods registered in [`pdfcpu-wasm/internal/ops/registry.go`](pdfcpu-wasm/internal/ops/registry.go) and consumed via [`src/brain/pdf-cpu.ts`](src/brain/pdf-cpu.ts):

- **Pages & layout (`pdfcpu` WASM)**: merge, split (`byPages`, `byPageCount`, `byDocCount`, `byChapters`), extract, reorganize, rotate, crop, scale, remove pages, single large page, multi-page layout (N-Up), and booklet imposition.
- **Content, security & metadata (`pdfcpu` WASM)**: compress/optimize, watermark, page numbers, stamp, overlay PDFs, add/remove password, permissions, metadata, bookmarks/TOC, attachments, portfolio, unlock forms, extract images, PDF info, validate/remove signatures, and Images → PDF *(partial conversion)*.
- **Browser client-side (PDFium / `pdfjs-dist` / `@embedpdf/*`)**: colors/contrast, remove annotations, compare PDFs, local automation, reader, text editor, annotations, redaction, and visual signing.
- **Pending (`19`, bypassed via [`scripts/bypass-tool.ts`](scripts/bypass-tool.ts) or `/api/v1/*`)**: remaining conversions, OCR, auto-rename, certificate signing, timestamp (RFC 3161), flatten, auto-redact, remove blank pages/images, repair, replace colors, sanitize, split scanned photos, auto-rotate, AI form detection, accessibility (PDF/UA), classify, show JS, and signing hook for automation.

## Stack

- **Frontend & UI**: React 19, TypeScript, Vite 7, React Router 7, TanStack Query/Table/Virtual, Mantine 8, Tailwind CSS 4, `lucide-static`
- **PDF & WASM**: Go WebAssembly (`pdfcpu-wasm`), `@embedpdf/*` (PDFium), `@cantoo/pdf-lib`, `pdfjs-dist`
- **i18n & Quality**: `i18next` (TOML), Oxlint (type-aware), Vitest, Testing Library, Playwright, `go test`

## Getting Started

**Prerequisites**: Node.js ≥ 22 (`npm`) and Go ≥ 1.26 *(optional, only needed to rebuild WASM)*.

```bash
git clone https://github.com/talle5/AustralisPDF.git
cd AustralisPDF
npm install
npm run wasm:fetch   # downloads pdfcpu.wasm + wasm_exec.js from the wasm-latest release
npm run dev          # http://localhost:5173
```

Other build commands:

```bash
npm run wasm:build   # rebuilds pdfcpu.wasm locally (requires Go)
npm run build        # fetch-wasm + vite build (outputs dist/ with WASM, PDFium, and Worker)
npm run preview
```

## WASM Releases & Upstream

- **WASM releases**: [`.github/workflows/release-wasm.yml`](.github/workflows/release-wasm.yml) publishes `pdfcpu.wasm` (`.gz`/`.br`), `wasm_exec.js`, `manifest.json`, and `SHA256SUMS.txt` on `wasm-v*` tags and the rolling `wasm-latest` release. For an external CDN, set `VITE_WASM_BASE_URL` (direct GitHub Release downloads do not send CORS headers).
- **Upstream sync**: `bash scripts/sync-upstream.sh /tmp/australis-pdf-novo v3.5.0` refreshes the Stirling-PDF base and reapplies the AustralisPDF overlay.

## Testing & Quality

```bash
npm run typecheck                 # tsc --noEmit
npm run lint                      # oxlint
npm test                          # vitest
cd pdfcpu-wasm && go test ./...   # Go WASM engine tests
npx playwright test               # E2E
```

## Documentation & License

See [`docs/DeveloperGuide.md`](docs/DeveloperGuide.md), [`LICENCE`](LICENCE), and [`NOTICE`](NOTICE).
