package ops

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strings"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu"
)

func GetInfo(readers []io.ReadSeeker, _ map[string]interface{}, out *bytes.Buffer) error {
	pdfInfo, err := api.PDFInfo(readers[0], "magicname.pdf", nil, true, BaseConf())
	if err != nil {
		return err
	}

	result, err := json.Marshal(pdfInfo)
	if err != nil {
		return err
	}

	out.Write(result)
	return nil
}

func changeMetadata(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	rs := readers[0]
	conf := BaseConf()

	if boolParam(params, "deleteAll") {
		return api.RemoveProperties(rs, out, nil, conf)
	}

	props := map[string]string{}
	setIfPresent := func(paramKey, pdfKey string) {
		if v := strings.TrimSpace(strParam(params, paramKey)); v != "" {
			props[pdfKey] = v
		}
	}
	setIfPresent("title", "Title")
	setIfPresent("author", "Author")
	setIfPresent("subject", "Subject")
	setIfPresent("keywords", "Keywords")
	setIfPresent("creator", "Creator")
	setIfPresent("producer", "Producer")
	setIfPresent("creationDate", "CreationDate")
	setIfPresent("modificationDate", "ModDate")
	if trapped := strings.TrimSpace(strParam(params, "trapped")); trapped != "" && !strings.EqualFold(trapped, "Unknown") {
		props["Trapped"] = trapped
	}

	if customRaw, ok := params["customMetadata"].([]interface{}); ok {
		for _, item := range customRaw {
			if m, ok := item.(map[string]interface{}); ok {
				k := strings.TrimSpace(strParam(m, "key"))
				v := strParam(m, "value")
				if k != "" {
					props[k] = v
				}
			}
		}
	}

	return api.AddProperties(rs, out, props, conf)
}

type bookmarkPayload struct {
	Title      string            `json:"title"`
	PageNumber int               `json:"pageNumber"`
	Children   []bookmarkPayload `json:"children,omitempty"`
}

func toBookmarkPayloads(bms []pdfcpu.Bookmark) []bookmarkPayload {
	out := make([]bookmarkPayload, 0, len(bms))
	for _, bm := range bms {
		page := bm.PageFrom
		if page < 1 {
			page = 1
		}
		out = append(out, bookmarkPayload{
			Title:      bm.Title,
			PageNumber: page,
			Children:   toBookmarkPayloads(bm.Kids),
		})
	}
	return out
}

func fromBookmarkPayloads(items []bookmarkPayload) []pdfcpu.Bookmark {
	out := make([]pdfcpu.Bookmark, 0, len(items))
	for _, item := range items {
		page := item.PageNumber
		if page < 1 {
			page = 1
		}
		out = append(out, pdfcpu.Bookmark{
			Title:    item.Title,
			PageFrom: page,
			Kids:     fromBookmarkPayloads(item.Children),
		})
	}
	return out
}

func extractBookmarks(readers []io.ReadSeeker, _ map[string]interface{}, out *bytes.Buffer) error {
	bms, err := api.Bookmarks(readers[0], BaseConf())
	if err != nil {
		if errors.Is(err, api.ErrNoOutlines) {
			out.WriteString("[]")
			return nil
		}
		return err
	}
	jsonBytes, err := json.Marshal(toBookmarkPayloads(bms))
	if err != nil {
		return err
	}
	out.Write(jsonBytes)
	return nil
}

func addBookmarks(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	raw, err := json.Marshal(params["bookmarks"])
	if err != nil {
		return err
	}
	var payloads []bookmarkPayload
	if err := json.Unmarshal(raw, &payloads); err != nil {
		return fmt.Errorf("addBookmarks: payload inválido: %w", err)
	}
	replace := true
	if v, ok := params["replaceExisting"].(bool); ok {
		replace = v
	}
	return api.AddBookmarks(readers[0], out, fromBookmarkPayloads(payloads), replace, BaseConf())
}
