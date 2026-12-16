package ops

import (
	"bytes"
	"fmt"
	"io"
	"slices"
	"strings"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/types"

	"github.com/talles/pdfcpu-wasm/internal/bridge"
)

func optimize(readers []io.ReadSeeker, _ map[string]interface{}, out *bytes.Buffer) error {
	return api.Optimize(readers[0], out, BaseConf())
}

func resolveImageFormat(fileType string) (ext string, mime string) {
	switch strings.ToLower(strings.TrimSpace(fileType)) {
	case "png":
		return "png", "image/png"
	case "jpg", "jpeg":
		return "jpg", "image/jpeg"
	case "tif", "tiff":
		return "tif", "image/tiff"
	case "webp":
		return "webp", "image/webp"
	case "jp2":
		return "jp2", "image/jp2"
	default:
		fallback := strings.ToLower(strings.TrimSpace(fileType))
		if fallback == "" {
			fallback = "bin"
		}
		return fallback, "application/octet-stream"
	}
}

func extractImagesOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	imagesPerPage, err := api.ExtractImagesRaw(req.InputReaders()[0], nil, BaseConf())
	if err != nil {
		return nil, nil, err
	}

	var descs []bridge.OutputFileDesc
	idx := 0
	for pageIdx, pageImages := range imagesPerPage {
		keys := make([]int, 0, len(pageImages))
		for k := range pageImages {
			keys = append(keys, k)
		}
		slices.Sort(keys)

		for _, objNr := range keys {
			img := pageImages[objNr]
			start := out.Len()
			if _, err := io.Copy(out, img); err != nil {
				return nil, nil, err
			}
			idx++
			pageNr := img.PageNr
			if pageNr <= 0 {
				pageNr = pageIdx + 1
			}
			ext, mime := resolveImageFormat(img.FileType)
			descs = append(descs, bridge.OutputFileDesc{
				Name:   fmt.Sprintf("page_%d_img_%d.%s", pageNr, idx, ext),
				Mime:   mime,
				Offset: start,
				Length: out.Len() - start,
			})
		}
	}

	return descs, map[string]interface{}{"imageCount": len(descs)}, nil
}

func importImagesOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	conf := BaseConf()
	inputs := req.InputFiles()
	imgs := make([]io.Reader, len(inputs))
	for i, f := range inputs {
		imgs[i] = f.Reader
	}

	imp, err := api.Import("pos:full, scale:1.0", types.POINTS)
	if err != nil {
		return nil, nil, err
	}

	if err := api.ImportImages(nil, out, imgs, imp, conf); err != nil {
		return nil, nil, err
	}

	return []bridge.OutputFileDesc{{
		Name:   "images_converted.pdf",
		Mime:   "application/pdf",
		Offset: 0,
		Length: out.Len(),
	}}, nil, nil
}
