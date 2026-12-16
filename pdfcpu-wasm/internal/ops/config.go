package ops

import (
	"strings"
	"time"

	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/types"
)

var mutableConf = model.Configuration{
	CreationDate:                    "",
	Version:                         "",
	CheckFileNameExt:                true,
	Reader15:                        true,
	DecodeAllStreams:                false,
	ValidationMode:                  1,
	ValidateLinks:                   false,
	Eol:                             types.EolLF,
	WriteObjectStream:               true,
	WriteXRefStream:                 true,
	EncryptUsingAES:                 true,
	EncryptKeyLength:                256,
	Permissions:                     63687,
	TimestampFormat:                 "2006-01-02 15:04",
	DateFormat:                      "2006-01-02",
	Optimize:                        true,
	OptimizeBeforeWriting:           true,
	OptimizeResourceDicts:           true,
	OptimizeDuplicateContentStreams: false,
	CreateBookmarks:                 true,
	MergeBookmarkMode:               "wrap",
	NeedAppearances:                 false,
	Offline:                         false,
	Timeout:                         5,
	PreferredCertRevocationChecker:  0,
	FormFieldListMaxColWidth:        0,
	Limits:                          model.DefaultResourceLimits(),
}

func BaseConf() *model.Configuration {
	conf := mutableConf
	conf.CreationDate = time.Now().Format("2006-01-02 15:04")
	return &conf
}

func strParam(params map[string]interface{}, key string) string {
	v, _ := params[key].(string)
	return v
}

func intParam(params map[string]interface{}, key string, fallback int) int {
	if v, ok := params[key].(float64); ok {
		return int(v)
	}
	return fallback
}

func floatParam(params map[string]interface{}, key string, fallback float64) float64 {
	if v, ok := params[key].(float64); ok {
		return v
	}
	return fallback
}

func boolParam(params map[string]interface{}, key string) bool {
	v, _ := params[key].(bool)
	return v
}

func parsePageSelection(raw string) []string {
	parts := strings.Split(raw, ",")
	var out []string
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}

func positionAnchor(pos int) string {
	switch pos {
	case 1:
		return "tl"
	case 2:
		return "tc"
	case 3:
		return "tr"
	case 4:
		return "l"
	case 5:
		return "c"
	case 6:
		return "r"
	case 7:
		return "bl"
	case 8:
		return "bc"
	case 9:
		return "br"
	default:
		return "c"
	}
}

func marginOffset(margin string) int {
	switch margin {
	case "small":
		return 15
	case "large":
		return 45
	case "x-large":
		return 65
	default:
		return 28
	}
}
