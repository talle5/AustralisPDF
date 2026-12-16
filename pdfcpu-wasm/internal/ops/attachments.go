package ops

import (
	"bytes"
	"errors"
	"fmt"
	"strings"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"

	"github.com/talles/pdfcpu-wasm/internal/bridge"
)

const minimalBlankPDF = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj
xref
0 4
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
trailer << /Size 4 /Root 1 0 R >>
startxref
185
%%EOF
`

func addAttachmentsOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	conf := BaseConf()
	inputs := req.InputFiles()
	attachments := req.FilesByRole("attachment")
	if len(attachments) == 0 {
		return nil, nil, errors.New("addAttachments: ao menos um anexo (role=attachment) é obrigatório")
	}

	ctx, err := api.ReadAndValidate(inputs[0].Reader, conf)
	if err != nil {
		return nil, nil, err
	}

	coll := boolParam(req.Params, "collection")
	for _, att := range attachments {
		a := model.Attachment{
			Reader:   att.Reader,
			FileName: att.Name,
			Desc:     att.Mime,
		}
		if err := ctx.AddAttachment(a, coll); err != nil {
			return nil, nil, fmt.Errorf("addAttachments (%s): %w", att.Name, err)
		}
	}

	if err := api.Write(ctx, out, conf); err != nil {
		return nil, nil, err
	}

	return []bridge.OutputFileDesc{{
		Name:   "attached_output.pdf",
		Mime:   "application/pdf",
		Offset: 0,
		Length: out.Len(),
	}}, nil, nil
}

func createPortfolioOp(req *bridge.OpRequest, out *bytes.Buffer) ([]bridge.OutputFileDesc, map[string]interface{}, error) {
	conf := BaseConf()
	inputs := req.InputFiles()
	if len(inputs) == 0 {
		return nil, nil, errors.New("createPortfolio: ao menos um arquivo é obrigatório")
	}

	ctx, err := api.ReadAndValidate(strings.NewReader(minimalBlankPDF), conf)
	if err != nil {
		return nil, nil, err
	}

	for _, f := range inputs {
		a := model.Attachment{
			Reader:   f.Reader,
			FileName: f.Name,
			Desc:     f.Mime,
		}
		if err := ctx.AddAttachment(a, true); err != nil {
			return nil, nil, fmt.Errorf("createPortfolio (%s): %w", f.Name, err)
		}
	}

	if err := api.Write(ctx, out, conf); err != nil {
		return nil, nil, err
	}

	return []bridge.OutputFileDesc{{
		Name:   "portfolio.pdf",
		Mime:   "application/pdf",
		Offset: 0,
		Length: out.Len(),
	}}, nil, nil
}
