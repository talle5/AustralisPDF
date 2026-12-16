package ops

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
)

func encrypt(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	viewPass, _ := params["password"].(string)
	ownerPass, _ := params["ownerPassword"].(string)
	return Rencrypt(readers[0], out, viewPass, nil, ownerPass, nil)
}

func Rencrypt(readers io.ReadSeeker, out *bytes.Buffer, viewPass string, newviewPass *string, ownerPass string, newOwnerPass *string) error {
	conf := BaseConf()
	conf.UserPW = viewPass
	conf.OwnerPW = ownerPass

	if newOwnerPass != nil && newviewPass != nil {
		conf.UserPWNew = newviewPass
		conf.OwnerPWNew = newOwnerPass
	}

	return api.Encrypt(readers, out, conf)
}

func RemovePass(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	pass, _ := params["password"].(string)
	conf := BaseConf()
	conf.OwnerPW = pass
	conf.UserPW = pass
	return api.Decrypt(readers[0], out, conf)
}

func changePermissions(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	rs := readers[0]
	conf := BaseConf()
	conf.UserPW = strParam(params, "password")
	conf.OwnerPW = strParam(params, "ownerPassword")

	perms := model.PermissionsAll
	if boolParam(params, "preventPrinting") {
		perms &^= model.PermissionPrintRev2 | model.PermissionPrintRev3
	} else if boolParam(params, "preventPrintingFaithful") {
		perms &^= model.PermissionPrintRev3
	}
	if boolParam(params, "preventModify") {
		perms &^= model.PermissionModify
	}
	if boolParam(params, "preventExtractContent") {
		perms &^= model.PermissionExtract | model.PermissionExtractRev3
	}
	if boolParam(params, "preventExtractForAccessibility") {
		perms &^= model.PermissionExtractRev3
	}
	if boolParam(params, "preventModifyAnnotations") {
		perms &^= model.PermissionModAnnFillForm
	}
	if boolParam(params, "preventFillInForm") {
		perms &^= model.PermissionFillRev3
	}
	if boolParam(params, "preventAssembly") {
		perms &^= model.PermissionAssembleRev3
	}
	conf.Permissions = perms

	ctx, err := api.ReadContext(rs, conf)
	if err != nil {
		return err
	}
	if _, err := rs.Seek(0, io.SeekStart); err != nil {
		return err
	}
	if ctx.Encrypt != nil {
		return api.SetPermissions(rs, out, conf)
	}
	return api.Encrypt(rs, out, conf)
}

func UnlockForm(readers []io.ReadSeeker, _ map[string]interface{}, out *bytes.Buffer) error {
	return api.UnlockFormFields(readers[0], out, nil, BaseConf())
}

func validate(readers []io.ReadSeeker, params map[string]interface{}, out *bytes.Buffer) error {
	conf := BaseConf()
	conf.Cmd = model.VALIDATESIGNATURES

	validateAll := false
	if v, ok := params["validateAll"].(bool); ok {
		validateAll = v
	}

	if err := pdfcpu.LoadCertificates(); err != nil {
		return fmt.Errorf("erro ao carregar certificados: %v", err)
	}

	f := readers[0]
	fAt, ok := f.(io.ReaderAt)
	if !ok {
		return fmt.Errorf("arquivo não suporta leitura aleatória (io.ReaderAt)")
	}

	ctx, err := api.ReadContext(f, conf)
	if err != nil {
		return err
	}
	if err := api.ValidateContext(ctx); err != nil {
		return err
	}
	if err := api.OptimizeContext(ctx); err != nil {
		return err
	}

	if len(ctx.Signatures) == 0 && !ctx.SignatureExist && !ctx.AppendOnly {
		out.Write([]byte("[]"))
		return nil
	}

	results, err := pdfcpu.ValidateSignatures(fAt, ctx, validateAll)
	if err != nil {
		return err
	}

	jsonBytes, err := json.Marshal(results)
	if err != nil {
		return fmt.Errorf("falha ao serializar JSON: %v", err)
	}

	out.Write(jsonBytes)
	return nil
}

func RemoveSignatures(readers []io.ReadSeeker, _ map[string]interface{}, out *bytes.Buffer) error {
	return api.RemoveSignatures(readers[0], out, BaseConf())
}
