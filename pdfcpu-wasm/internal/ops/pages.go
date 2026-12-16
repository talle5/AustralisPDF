package ops

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"math"
	"strconv"
	"strings"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/types"

	"github.com/talles/pdfcpu-wasm/internal/bridge"
)

func merge(readers []io.ReadSeeker, _ map[string]interface{}, out *bytes.Buffer) error {
	return api.MergeRaw(readers, out, false, BaseConf())
}

func rotate(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	rotation := 90
	if r, ok := params["rotation"].(float64); ok {
		rotation = int(r)
	}
	if rotation%90 != 0 {
		return fmt.Errorf("rotação deve ser múltiplo de 90, recebeu %d", rotation)
	}

	return api.Rotate(readers[0], out, rotation, nil, BaseConf())
}

func crop(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	var x, y, w, h float64
	if v, ok := params["x"].(float64); ok {
		x = v
	}
	if v, ok := params["y"].(float64); ok {
		y = v
	}
	if v, ok := params["width"].(float64); ok {
		w = v
	}
	if v, ok := params["height"].(float64); ok {
		h = v
	}
	cropRegion := &model.Box{
		Rect: types.NewRectangle(x, y, x+w, y+h),
	}
	return api.Crop(readers[0], out, []string{"1-"}, cropRegion, BaseConf())
}

func Zoom(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	escala, ok := params["scaleFactor"].(float64)
	if !ok || escala <= 0 {
		return errors.New("zoom: scaleFactor numérico positivo é obrigatório")
	}
	zoom := model.Zoom{
		Factor: escala,
	}
	return api.Zoom(readers[0], out, nil, &zoom, BaseConf())
}

func RemovePages(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	pages, ok := params["pageNumbers"].(string)
	if !ok || strings.TrimSpace(pages) == "" {
		return errors.New("removePages: pageNumbers é obrigatório")
	}
	listOfPages := strings.Split(pages, ",")
	return api.RemovePages(readers[0], out, listOfPages, BaseConf())
}

func Booklet(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	conf := BaseConf()

	pagesPerSheet := 2
	if v, ok := params["pagesPerSheet"].(float64); ok {
		pagesPerSheet = int(v)
	}

	var desc string
	if v, ok := params["desc"].(string); ok {
		desc = v
	}

	nup, err := api.PDFBookletConfig(pagesPerSheet, desc, conf)
	if err != nil {
		return fmt.Errorf("booklet: configuração inválida: %w", err)
	}

	return api.Booklet(readers[0], out, nil, nil, nup, conf)
}

func SinglePage(readers []io.ReadSeeker, _ map[string]interface{}, out *bytes.Buffer) error {
	conf := BaseConf()
	conf.Cmd = model.NUP

	ctx, err := api.ReadAndValidate(readers[0], conf)
	if err != nil {
		return fmt.Errorf("singlePage: falha ao ler PDF: %w", err)
	}

	if ctx.PageCount <= 1 {
		return api.Write(ctx, out, conf)
	}

	nup, err := api.PDFGridConfig(ctx.PageCount, 1, "border:off, margin:0", conf)
	if err != nil {
		return fmt.Errorf("singlePage: falha ao configurar grid: %w", err)
	}

	pages, err := api.PagesForPageSelection(ctx.PageCount, nil, true, true)
	if err != nil {
		return fmt.Errorf("singlePage: falha ao selecionar páginas: %w", err)
	}

	if err := pdfcpu.NUpFromPDF(ctx, pages, nup); err != nil {
		return fmt.Errorf("singlePage: falha ao combinar páginas: %w", err)
	}

	return api.Write(ctx, out, conf)
}

func splitOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	rs := req.InputReaders()[0]
	conf := BaseConf()
	method := strParam(req.Params, "method")

	switch method {
	case "byPageCount", "byChapters", "byDocCount":
		span := 1
		switch method {
		case "byPageCount":
			n, err := strconv.Atoi(strings.TrimSpace(strParam(req.Params, "splitValue")))
			if err != nil || n <= 0 {
				return nil, nil, errors.New("split: splitValue deve ser um número inteiro positivo")
			}
			span = n
		case "byChapters":
			span = 0
		case "byDocCount":
			docCount, err := strconv.Atoi(strings.TrimSpace(strParam(req.Params, "splitValue")))
			if err != nil || docCount <= 0 {
				return nil, nil, errors.New("split: splitValue deve ser um número inteiro positivo")
			}
			pageCount, err := api.PageCount(rs, conf)
			if err != nil {
				return nil, nil, err
			}
			if _, err := rs.Seek(0, io.SeekStart); err != nil {
				return nil, nil, err
			}
			span = int(math.Ceil(float64(pageCount) / float64(docCount)))
			if span < 1 {
				span = 1
			}
		}

		spans, err := api.SplitRaw(rs, span, conf)
		if err != nil {
			return nil, nil, err
		}

		descs := make([]bridge.OutputFileDesc, 0, len(spans))
		for i, sp := range spans {
			start := out.Len()
			if _, err := io.Copy(out, sp.Reader); err != nil {
				return nil, nil, err
			}
			descs = append(descs, bridge.OutputFileDesc{
				Name:   fmt.Sprintf("split_%d_p%d-%d.pdf", i+1, sp.From, sp.Thru),
				Mime:   "application/pdf",
				Offset: start,
				Length: out.Len() - start,
			})
		}
		return descs, map[string]interface{}{"partCount": len(descs)}, nil

	case "byPages":
		pagesRaw := strings.TrimSpace(strParam(req.Params, "pages"))
		if pagesRaw == "" {
			return nil, nil, errors.New("split: informe os números das páginas para dividir")
		}
		ctx, err := api.ReadAndValidate(rs, conf)
		if err != nil {
			return nil, nil, err
		}
		pageCount := ctx.PageCount

		if strings.EqualFold(pagesRaw, "all") {
			if _, err := rs.Seek(0, io.SeekStart); err != nil {
				return nil, nil, err
			}
			spans, err := api.SplitRaw(rs, 1, conf)
			if err != nil {
				return nil, nil, err
			}
			descs := make([]bridge.OutputFileDesc, 0, len(spans))
			for i, sp := range spans {
				start := out.Len()
				if _, err := io.Copy(out, sp.Reader); err != nil {
					return nil, nil, err
				}
				descs = append(descs, bridge.OutputFileDesc{
					Name:   fmt.Sprintf("page_%d.pdf", i+1),
					Mime:   "application/pdf",
					Offset: start,
					Length: out.Len() - start,
				})
			}
			return descs, map[string]interface{}{"partCount": len(descs)}, nil
		}

		var splitPts []int
		for _, tok := range parsePageSelection(pagesRaw) {
			n, err := strconv.Atoi(tok)
			if err != nil || n < 1 || n > pageCount {
				return nil, nil, fmt.Errorf("split: página inválida %q (total: %d)", tok, pageCount)
			}
			splitPts = append(splitPts, n)
		}

		type pageRange struct{ from, thru int }
		var ranges []pageRange
		prev := 1
		for _, pt := range splitPts {
			if pt >= prev {
				ranges = append(ranges, pageRange{prev, pt})
				prev = pt + 1
			}
		}
		if prev <= pageCount {
			ranges = append(ranges, pageRange{prev, pageCount})
		}

		descs := make([]bridge.OutputFileDesc, 0, len(ranges))
		for i, r := range ranges {
			if _, err := rs.Seek(0, io.SeekStart); err != nil {
				return nil, nil, err
			}
			start := out.Len()
			sel := []string{fmt.Sprintf("%d-%d", r.from, r.thru)}
			if err := api.Collect(rs, out, sel, conf); err != nil {
				return nil, nil, err
			}
			descs = append(descs, bridge.OutputFileDesc{
				Name:   fmt.Sprintf("split_%d_p%d-%d.pdf", i+1, r.from, r.thru),
				Mime:   "application/pdf",
				Offset: start,
				Length: out.Len() - start,
			})
		}
		return descs, map[string]interface{}{"partCount": len(descs)}, nil

	default:
		return nil, nil, fmt.Errorf("split: método %q ainda não suportado em WASM (disponíveis: byPages, byPageCount, byDocCount, byChapters)", method)
	}
}

func collectPages(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	rs := readers[0]
	conf := BaseConf()
	customMode := strParam(params, "customMode")
	pagesRaw := strParam(params, "pageNumbers")

	var selected []string
	if customMode == "" || customMode == "DUPLICATE" {
		selected = parsePageSelection(pagesRaw)
		if len(selected) == 0 {
			return errors.New("collectPages: pageNumbers é obrigatório")
		}
	} else {
		pageCount, err := api.PageCount(rs, conf)
		if err != nil {
			return err
		}
		if _, err := rs.Seek(0, io.SeekStart); err != nil {
			return err
		}
		switch customMode {
		case "REVERSE_ORDER":
			for p := pageCount; p >= 1; p-- {
				selected = append(selected, strconv.Itoa(p))
			}
		case "REMOVE_FIRST":
			if pageCount > 1 {
				selected = []string{fmt.Sprintf("2-%d", pageCount)}
			} else {
				selected = []string{"1"}
			}
		case "REMOVE_LAST":
			if pageCount > 1 {
				selected = []string{fmt.Sprintf("1-%d", pageCount-1)}
			} else {
				selected = []string{"1"}
			}
		case "ODD_EVEN_SPLIT":
			for p := 1; p <= pageCount; p += 2 {
				selected = append(selected, strconv.Itoa(p))
			}
			for p := 2; p <= pageCount; p += 2 {
				selected = append(selected, strconv.Itoa(p))
			}
		case "SIDE_EACH_PAGE":
			for p := 1; p <= pageCount; p++ {
				selected = append(selected, strconv.Itoa(p), strconv.Itoa(p))
			}
		default:
			selected = parsePageSelection(pagesRaw)
			if len(selected) == 0 {
				return fmt.Errorf("collectPages: modo desconhecido %q", customMode)
			}
		}
	}

	return api.Collect(rs, out, selected, conf)
}

func pageLayout(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	conf := BaseConf()
	mode := strParam(params, "mode")
	pagesPerSheet := intParam(params, "pagesPerSheet", 4)
	cols := intParam(params, "cols", 1)
	rows := intParam(params, "rows", 1)

	if mode != "CUSTOM" {
		if pagesPerSheet < 1 {
			pagesPerSheet = 4
		}
		cols = int(math.Ceil(math.Sqrt(float64(pagesPerSheet))))
		rows = int(math.Ceil(float64(pagesPerSheet) / float64(cols)))
	}
	if cols < 1 {
		cols = 1
	}
	if rows < 1 {
		rows = 1
	}

	border := "off"
	if boolParam(params, "addBorder") {
		border = "on"
	}
	margin := int(floatParam(params, "innerMargin", 0))
	if margin < 0 {
		margin = 0
	}

	descParts := []string{
		fmt.Sprintf("border:%s", border),
		fmt.Sprintf("margin:%d", margin),
	}
	if strings.EqualFold(strParam(params, "orientation"), "LANDSCAPE") {
		descParts = append(descParts, "formsize:A4L")
	}

	nup, err := api.PDFGridConfig(rows, cols, strings.Join(descParts, ", "), conf)
	if err != nil {
		return fmt.Errorf("pageLayout: configuração inválida: %w", err)
	}

	return api.NUp(readers[0], out, nil, nil, nup, conf)
}
