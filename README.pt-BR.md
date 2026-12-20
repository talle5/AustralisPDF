# AustralisPDF

[English](README.md) · **Português (BR)**

**Demo ao vivo:** [aurora-kappa-one.vercel.app](https://aurora-kappa-one.vercel.app/)

Suíte e editor de PDFs **100% client-side** baseado na UI do [Stirling-PDF `v3.5.0`](https://github.com/Stirling-Tools/Stirling-PDF), sem backend Java/Spring. Todo o processamento roda localmente no navegador via **WebAssembly** (Go + `pdfcpu` e C++ PDFium).

## Visão Geral

- **Motor local em Worker**: `pdfcpu.wasm` roda em Dedicated Web Worker ([`src/workers/pdfcpuWorker.ts`](src/workers/pdfcpuWorker.ts)) pela ponte em [`src/brain/`](src/brain/) com Protocolo v2 (JSON de controle + [`BufferArena`](pdfcpu-wasm/internal/bridge/arena.go) reutilizável, streaming de `File`, encadeamento `pdfcpuPipeline` e reciclagem automática acima de 128 MiB ou 2 min ocioso).
- **UI completa no cliente**: viewer com régua, SuperSearch, editor de texto (`pdfTextEditor`), assinatura, anotações, redação e miniaturas via `@embedpdf/*`, `pdfjs-dist` e `@cantoo/pdf-lib`.
- **Sem nuvem nem telemetria**: integrações de nuvem, contas/login, PostHog, Scarf e docs da API REST removidos.

## Operações (`32/51` locais + 1 parcial)

Métodos registrados em [`pdfcpu-wasm/internal/ops/registry.go`](pdfcpu-wasm/internal/ops/registry.go) e consumidos via [`src/brain/pdf-cpu.ts`](src/brain/pdf-cpu.ts):

- **Páginas & layout (`pdfcpu` WASM)**: unir, dividir (`byPages`, `byPageCount`, `byDocCount`, `byChapters`), extrair, reorganizar, girar, recortar, escalar, remover páginas, página única grande, layout multipágina (N-Up) e imposição de livreto.
- **Conteúdo, segurança & metadados (`pdfcpu` WASM)**: comprimir/otimizar, marca d'água, numeração de páginas, carimbo, sobrepor PDFs, adicionar/remover senha, permissões, metadados, sumário/marcadores, anexos, portfólio, desbloquear formulários, extrair imagens, informações do PDF, validar/remover assinaturas e Imagens → PDF *(conversão parcial)*.
- **Client-side no navegador (PDFium / `pdfjs-dist` / `@embedpdf/*`)**: cores/contraste, remover anotações, comparar PDFs, automação local, leitura, editor de texto, anotações, redação e assinatura visual.
- **Pendentes (`19`, em *bypass* via [`scripts/bypass-tool.ts`](scripts/bypass-tool.ts) ou `/api/v1/*`)**: demais conversões, OCR, auto-rename, assinatura por certificado, carimbo de tempo (RFC 3161), achatar, redação automática, remover páginas em branco/imagens, reparar, substituir cores, sanitizar, dividir fotos escaneadas, auto-rotação, detecção de formulários (IA), acessibilidade (PDF/UA), classificação, exibir JS e hook de assinatura para automação.

## Stack

- **Frontend & UI**: React 19, TypeScript, Vite 7, React Router 7, TanStack Query/Table/Virtual, Mantine 8, Tailwind CSS 4, `lucide-static`
- **PDF & WASM**: Go WebAssembly (`pdfcpu-wasm`), `@embedpdf/*` (PDFium), `@cantoo/pdf-lib`, `pdfjs-dist`
- **i18n & Qualidade**: `i18next` (TOML), Oxlint (type-aware), Vitest, Testing Library, Playwright, `go test`

## Primeiros Passos

**Pré-requisitos**: Node.js ≥ 22 (`npm`) e Go ≥ 1.26 *(opcional, apenas para recompilar o WASM)*.

```bash
git clone https://github.com/talle5/AustralisPDF.git
cd AustralisPDF
npm install
npm run wasm:fetch   # baixa pdfcpu.wasm + wasm_exec.js da release wasm-latest
npm run dev          # http://localhost:5173
```

Outros comandos de build:

```bash
npm run wasm:build   # recompila pdfcpu.wasm localmente (requer Go)
npm run build        # fetch-wasm + vite build (gera dist/ com WASM, PDFium e Worker)
npm run preview
```

## Release WASM & Upstream

- **Releases WASM**: [`.github/workflows/release-wasm.yml`](.github/workflows/release-wasm.yml) publica `pdfcpu.wasm` (`.gz`/`.br`), `wasm_exec.js`, `manifest.json` e `SHA256SUMS.txt` em tags `wasm-v*` e na release contínua `wasm-latest`. Para CDN externa, defina `VITE_WASM_BASE_URL` (downloads diretos de GitHub Releases não enviam CORS).
- **Sync com upstream**: `bash scripts/sync-upstream.sh /tmp/australis-pdf-novo v3.5.0` atualiza a base do Stirling-PDF e reaplica o overlay do AustralisPDF.

## Testes e Qualidade

```bash
npm run typecheck                 # tsc --noEmit
npm run lint                      # oxlint
npm test                          # vitest
cd pdfcpu-wasm && go test ./...   # testes do motor Go WASM
npx playwright test               # E2E
```

## Documentação e Licença

Consulte [`docs/DeveloperGuide.md`](docs/DeveloperGuide.md), [`LICENCE`](LICENCE) e [`NOTICE`](NOTICE).
