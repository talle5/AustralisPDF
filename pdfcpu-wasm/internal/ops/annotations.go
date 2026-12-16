package ops

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"strings"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/types"

	"github.com/talles/pdfcpu-wasm/internal/bridge"
)

func AddWaterMarkOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	inputs := req.InputFiles()
	onTop := true
	update := false

	desc := ""
	if v, ok := req.Params["desc"].(string); ok {
		desc = v
	}

	var wm *model.Watermark
	var err error

	if wmImg, ok := req.FileByRole("watermark"); ok {
		wm, err = api.ImageWatermarkForReader(wmImg.Reader, desc, onTop, update, types.POINTS)
	} else {
		watermarkText, _ := req.Params["watermarkText"].(string)
		if watermarkText == "" {
			return nil, nil, errors.New("addWatermark: watermarkText ou imagem é obrigatório")
		}
		wm, err = api.TextWatermark(watermarkText, desc, onTop, update, types.POINTS)
	}
	if err != nil {
		return nil, nil, fmt.Errorf("addWatermark: descrição inválida: %w", err)
	}

	if err := api.AddWatermarks(inputs[0].Reader, out, nil, wm, BaseConf()); err != nil {
		return nil, nil, err
	}

	return []bridge.OutputFileDesc{{
		Name:   "watermarked_output.pdf",
		Mime:   "application/pdf",
		Offset: 0,
		Length: out.Len(),
	}}, nil, nil
}

func addStampOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	conf := BaseConf()
	inputs := req.InputFiles()
	stampType := strParam(req.Params, "stampType")
	if stampType == "" {
		stampType = "text"
	}

	pos := positionAnchor(intParam(req.Params, "position", 5))
	rot := int(floatParam(req.Params, "rotation", 0))
	opacity := floatParam(req.Params, "opacity", 50) / 100.0
	if opacity < 0 {
		opacity = 0
	} else if opacity > 1 {
		opacity = 1
	}

	var wm *model.Watermark
	var err error

	if stampType == "image" {
		imgFile, ok := req.FileByRole("stamp")
		if !ok {
			return nil, nil, errors.New("addStamp: imagem de carimbo (role=stamp) é obrigatória")
		}
		desc := fmt.Sprintf("pos:%s, rot:%d, opacity:%.2f, scale:0.25 rel", pos, rot, opacity)
		wm, err = api.ImageWatermarkForReader(imgFile.Reader, desc, true, false, types.POINTS)
	} else {
		text := strParam(req.Params, "stampText")
		if strings.TrimSpace(text) == "" {
			return nil, nil, errors.New("addStamp: stampText é obrigatório")
		}
		fontSize := intParam(req.Params, "fontSize", 40)
		colorHex := strParam(req.Params, "customColor")
		if colorHex == "" {
			colorHex = "#d3d3d3"
		}
		desc := fmt.Sprintf("points:%d, pos:%s, rot:%d, opacity:%.2f, fillcolor:%s, scale:1 abs", fontSize, pos, rot, opacity, colorHex)
		wm, err = api.TextWatermark(text, desc, true, false, types.POINTS)
	}
	if err != nil {
		return nil, nil, fmt.Errorf("addStamp: %w", err)
	}

	pages := parsePageSelection(strParam(req.Params, "pageNumbers"))
	if err := api.AddWatermarks(inputs[0].Reader, out, pages, wm, conf); err != nil {
		return nil, nil, err
	}

	return []bridge.OutputFileDesc{{
		Name:   "stamped_output.pdf",
		Mime:   "application/pdf",
		Offset: 0,
		Length: out.Len(),
	}}, nil, nil
}

func addPageNumbers(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	conf := BaseConf()
	pos := positionAnchor(intParam(params, "position", 8))
	fontSize := intParam(params, "fontSize", 12)
	if fontSize < 1 {
		fontSize = 12
	}

	fontName := "Times-Roman"
	switch strParam(params, "fontType") {
	case "Helvetica":
		fontName = "Helvetica"
	case "Courier":
		fontName = "Courier"
	}

	text := strings.TrimSpace(strParam(params, "customText"))
	if text == "" {
		text = "%p"
	} else {
		text = strings.ReplaceAll(text, "{n}", "%p")
		text = strings.ReplaceAll(text, "{total}", "%P")
	}

	m := marginOffset(strParam(params, "customMargin"))
	var dx, dy int
	if strings.Contains(pos, "l") {
		dx = m
	} else if strings.Contains(pos, "r") {
		dx = -m
	}
	if strings.Contains(pos, "t") {
		dy = -m
	} else if strings.Contains(pos, "b") {
		dy = m
	}

	desc := fmt.Sprintf("fontname:%s, points:%d, pos:%s, offset:%d %d, scale:1 abs, rot:0", fontName, fontSize, pos, dx, dy)
	wm, err := api.TextWatermark(text, desc, true, false, types.POINTS)
	if err != nil {
		return fmt.Errorf("addPageNumbers: %w", err)
	}

	pages := parsePageSelection(strParam(params, "pagesToNumber"))
	return api.AddWatermarks(readers[0], out, pages, wm, conf)
}

func overlayPdfsOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	inputs := req.InputFiles()
	overlays := req.FilesByRole("overlay")
	if len(overlays) == 0 {
		return nil, nil, errors.New("overlayPdfs: arquivo de sobreposição (role=overlay) é obrigatório")
	}

	onTop := intParam(req.Params, "overlayPosition", 0) == 0
	wm, err := api.PDFWatermarkForReadSeeker(overlays[0].Reader, 0, "scale:1.0 rel, rot:0", onTop, false, types.POINTS)
	if err != nil {
		return nil, nil, fmt.Errorf("overlayPdfs: %w", err)
	}

	if err := api.AddWatermarks(inputs[0].Reader, out, nil, wm, BaseConf()); err != nil {
		return nil, nil, err
	}

	return []bridge.OutputFileDesc{{
		Name:   "overlayed_output.pdf",
		Mime:   "application/pdf",
		Offset: 0,
		Length: out.Len(),
	}}, nil, nil
}
