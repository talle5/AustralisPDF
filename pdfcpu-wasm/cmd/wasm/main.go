//go:build js && wasm

package main

import (
	"runtime/debug"
	"syscall/js"

	"github.com/talles/pdfcpu-wasm/internal/bridge"
	"github.com/talles/pdfcpu-wasm/internal/ops"
)

func main() {
	debug.SetGCPercent(35)
	debug.SetMemoryLimit(512 << 20)

	arena := bridge.NewBufferArena()
	reg := ops.BuildRegistry()
	registerBridge(reg, arena)

	js.Global().Get("console").Call("log", "pdfcpu-wasm v2 (BufferArena) carregado com sucesso!")

	select {}
}
