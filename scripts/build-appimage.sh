#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v cargo >/dev/null 2>&1; then
  echo "Erro: 'cargo' não encontrado no PATH. Instale o Rust via https://rustup.rs" >&2
  exit 1
fi

missing_libs=()
for lib in webkit2gtk-4.1 gtk+-3.0 glib-2.0; do
  if ! pkg-config --exists "$lib" 2>/dev/null; then
    missing_libs+=("$lib")
  fi
done

if (( ${#missing_libs[@]} > 0 )); then
  echo "Erro: bibliotecas de sistema ausentes (${missing_libs[*]})." >&2
  echo "No Fedora, instale com:" >&2
  echo "  sudo dnf install glib2-devel gtk3-devel webkit2gtk4.1-devel libsoup3-devel librsvg2-devel libappindicator-gtk3-devel openssl-devel" >&2
  exit 1
fi

# Evita falha do 'strip' legado do linuxdeploy em distros modernas (ex.: Fedora/Arch/Ubuntu com RELR)
export NO_STRIP="${NO_STRIP:-true}"
# Permite executar linuxdeploy/appimagetool mesmo sem FUSE 2
export APPIMAGE_EXTRACT_AND_RUN="${APPIMAGE_EXTRACT_AND_RUN:-1}"

echo "==> Gerando AppImage do AustralisPDF..."
npx tauri build --bundles appimage "$@"

APPIMAGE_DIR="src-tauri/target/release/bundle/appimage"
echo "==> AppImage gerado:"
ls -lh "$APPIMAGE_DIR"/*.AppImage
