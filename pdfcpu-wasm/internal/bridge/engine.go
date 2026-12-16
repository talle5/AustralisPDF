package bridge

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
)

const ProtocolVersion = 2

func SingleOutputOp(defaultName, mime string, fn LegacyOperation) OpFunc {
	return func(req *OpRequest, out *bytes.Buffer) ([]OutputFileDesc, map[string]interface{}, error) {
		if err := fn(req.InputReaders(), req.Params, out); err != nil {
			return nil, nil, err
		}
		return []OutputFileDesc{
			{
				Name:   defaultName,
				Mime:   mime,
				Offset: 0,
				Length: out.Len(),
			},
		}, nil, nil
	}
}

func SinglePdfOp(defaultName string, fn LegacyOperation) OpFunc {
	return SingleOutputOp(defaultName, "application/pdf", fn)
}

func SingleJsonOp(defaultName string, fn LegacyOperation) OpFunc {
	return SingleOutputOp(defaultName, "application/json", fn)
}

func BuildManifest(reg map[string]Api) WasmManifest {
	ops := make(map[string]ManifestEntry, len(reg))
	for name, entry := range reg {
		ops[name] = ManifestEntry{
			MinFiles:  entry.MinFiles,
			MultiFile: entry.MultiFile,
		}
	}
	return WasmManifest{
		ProtocolVersion: ProtocolVersion,
		Operations:      ops,
	}
}

func sliceInputFiles(inBuf []byte, descs []InputFileDesc) ([]InputFile, int, error) {
	files := make([]InputFile, len(descs))
	totalInputBytes := 0
	for i, d := range descs {
		if d.Offset < 0 || d.Length < 0 || d.Offset+d.Length > len(inBuf) {
			return nil, 0, fmt.Errorf("arquivo %d (%q) fora dos limites do buffer (offset=%d length=%d slab=%d)", i, d.Name, d.Offset, d.Length, len(inBuf))
		}
		role := d.Role
		if role == "" {
			role = "input"
		}
		data := inBuf[d.Offset : d.Offset+d.Length]
		files[i] = InputFile{
			Role:   role,
			Name:   d.Name,
			Mime:   d.Mime,
			Data:   data,
			Reader: bytes.NewReader(data),
		}
		if role == "input" {
			totalInputBytes += d.Length
		}
	}
	return files, totalInputBytes, nil
}

func estimateOutCapacity(totalInputBytes int) int {
	return totalInputBytes + totalInputBytes/10 + 4096
}

func ExecuteRequest(reg map[string]Api, arena *BufferArena, rawReq string) (ExecResponse, error) {
	var req ExecRequest
	if err := json.Unmarshal([]byte(rawReq), &req); err != nil {
		return ExecResponse{}, fmt.Errorf("request JSON inválido: %w", err)
	}

	apiEntry, ok := reg[req.Op]
	if !ok {
		return ExecResponse{}, fmt.Errorf("operação desconhecida: %q", req.Op)
	}

	files, totalInputBytes, err := sliceInputFiles(arena.InputBytes(), req.Files)
	if err != nil {
		return ExecResponse{}, err
	}

	opReq := &OpRequest{
		Files:  files,
		Params: req.Params,
	}
	if opReq.Params == nil {
		opReq.Params = map[string]interface{}{}
	}

	if len(opReq.InputFiles()) < apiEntry.MinFiles {
		return ExecResponse{}, fmt.Errorf("%s: são necessários pelo menos %d arquivo(s)", req.Op, apiEntry.MinFiles)
	}

	out := arena.PrepareOut(estimateOutCapacity(totalInputBytes))
	outDescs, meta, err := apiEntry.Fn(opReq, out)
	if err != nil {
		return ExecResponse{}, fmt.Errorf("%s: %w", req.Op, err)
	}

	ptr := arena.PinOutput(out.Bytes())
	return ExecResponse{
		Ptr:   uint64(ptr),
		Files: outDescs,
		Meta:  meta,
	}, nil
}

func ExecutePipeline(reg map[string]Api, arena *BufferArena, rawReq string) (ExecResponse, error) {
	var req PipelineRequest
	if err := json.Unmarshal([]byte(rawReq), &req); err != nil {
		return ExecResponse{}, fmt.Errorf("pipeline JSON inválido: %w", err)
	}
	if len(req.Steps) == 0 {
		return ExecResponse{}, errors.New("pipeline: lista de etapas vazia")
	}

	allFiles, _, err := sliceInputFiles(arena.InputBytes(), req.Files)
	if err != nil {
		return ExecResponse{}, err
	}

	var currentInputs []InputFile
	var auxFiles []InputFile
	for _, f := range allFiles {
		if f.Role == "" || f.Role == "input" {
			currentInputs = append(currentInputs, f)
		} else {
			auxFiles = append(auxFiles, f)
		}
	}

	var lastBuf *bytes.Buffer
	var lastDescs []OutputFileDesc
	var lastMeta map[string]interface{}

	for i, step := range req.Steps {
		apiEntry, ok := reg[step.Op]
		if !ok {
			return ExecResponse{}, fmt.Errorf("pipeline step %d: operação desconhecida %q", i, step.Op)
		}
		if len(currentInputs) < apiEntry.MinFiles {
			return ExecResponse{}, fmt.Errorf("pipeline step %d (%s): são necessários pelo menos %d arquivo(s)", i, step.Op, apiEntry.MinFiles)
		}

		stepInputBytes := 0
		for _, f := range currentInputs {
			stepInputBytes += len(f.Data)
		}

		var targetBuf *bytes.Buffer
		if i%2 == 0 {
			targetBuf = arena.PrepareOut(estimateOutCapacity(stepInputBytes))
		} else {
			targetBuf = arena.PrepareScratch(estimateOutCapacity(stepInputBytes))
		}

		combined := make([]InputFile, 0, len(currentInputs)+len(auxFiles))
		combined = append(combined, currentInputs...)
		combined = append(combined, auxFiles...)

		params := step.Params
		if params == nil {
			params = map[string]interface{}{}
		}

		outDescs, meta, err := apiEntry.Fn(&OpRequest{Files: combined, Params: params}, targetBuf)
		if err != nil {
			return ExecResponse{}, fmt.Errorf("pipeline step %d (%s): %w", i, step.Op, err)
		}

		bufBytes := targetBuf.Bytes()
		nextInputs := make([]InputFile, len(outDescs))
		for j, od := range outDescs {
			if od.Offset < 0 || od.Length < 0 || od.Offset+od.Length > len(bufBytes) {
				return ExecResponse{}, fmt.Errorf("pipeline step %d (%s): saída %d fora dos limites", i, step.Op, j)
			}
			data := bufBytes[od.Offset : od.Offset+od.Length]
			nextInputs[j] = InputFile{
				Role:   "input",
				Name:   od.Name,
				Mime:   od.Mime,
				Data:   data,
				Reader: bytes.NewReader(data),
			}
		}

		currentInputs = nextInputs
		lastBuf = targetBuf
		lastDescs = outDescs
		lastMeta = meta
	}

	ptr := arena.PinOutput(lastBuf.Bytes())
	return ExecResponse{
		Ptr:   uint64(ptr),
		Files: lastDescs,
		Meta:  lastMeta,
	}, nil
}
