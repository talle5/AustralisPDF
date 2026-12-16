package ops

import "github.com/talles/pdfcpu-wasm/internal/bridge"

func BuildRegistry() map[string]bridge.Api {
	apis := []bridge.Api{
		// Pages
		{Name: "merge", MinFiles: 2, MultiFile: false, Fn: bridge.SinglePdfOp("merged_output.pdf", merge)},
		{Name: "rotate", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("rotated_output.pdf", rotate)},
		{Name: "crop", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("cropped_output.pdf", crop)},
		{Name: "zoom", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("scaled_output.pdf", Zoom)},
		{Name: "removePages", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("removed_pages_output.pdf", RemovePages)},
		{Name: "booklet", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("booklet_output.pdf", Booklet)},
		{Name: "singlePage", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("single_page_output.pdf", SinglePage)},
		{Name: "split", MinFiles: 1, MultiFile: true, Fn: splitOp},
		{Name: "collectPages", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("rearranged_output.pdf", collectPages)},
		{Name: "pageLayout", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("layout_output.pdf", pageLayout)},

		// Security & Forms
		{Name: "encrypt", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("protected_output.pdf", encrypt)},
		{Name: "removePassword", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("decrypted_output.pdf", RemovePass)},
		{Name: "changePermissions", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("permissions_output.pdf", changePermissions)},
		{Name: "unlockForm", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("unlocked_output.pdf", UnlockForm)},
		{Name: "validateSignatures", MinFiles: 1, MultiFile: false, Fn: bridge.SingleJsonOp("validation.json", validate)},
		{Name: "removeSignatures", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("unsigned_output.pdf", RemoveSignatures)},

		// Annotations & Stamps
		{Name: "addWaterMark", MinFiles: 1, MultiFile: false, Fn: AddWaterMarkOp},
		{Name: "addStamp", MinFiles: 1, MultiFile: false, Fn: addStampOp},
		{Name: "addPageNumbers", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("numbered_output.pdf", addPageNumbers)},
		{Name: "overlayPdfs", MinFiles: 1, MultiFile: false, Fn: overlayPdfsOp},

		// Metadata & Bookmarks
		{Name: "getInfo", MinFiles: 1, MultiFile: false, Fn: bridge.SingleJsonOp("info.json", GetInfo)},
		{Name: "changeMetadata", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("metadata_output.pdf", changeMetadata)},
		{Name: "extractBookmarks", MinFiles: 1, MultiFile: false, Fn: bridge.SingleJsonOp("bookmarks.json", extractBookmarks)},
		{Name: "addBookmarks", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("bookmarks_output.pdf", addBookmarks)},

		// Attachments & Portfolio
		{Name: "addAttachments", MinFiles: 1, MultiFile: false, Fn: addAttachmentsOp},
		{Name: "createPortfolio", MinFiles: 1, MultiFile: false, Fn: createPortfolioOp},

		// Media & Optimization
		{Name: "optimize", MinFiles: 1, MultiFile: false, Fn: bridge.SinglePdfOp("compressed_output.pdf", optimize)},
		{Name: "extractImages", MinFiles: 1, MultiFile: true, Fn: extractImagesOp},
		{Name: "importImages", MinFiles: 1, MultiFile: false, Fn: importImagesOp},
	}

	reg := make(map[string]bridge.Api, len(apis))
	for _, apiEntry := range apis {
		reg[apiEntry.Name] = apiEntry
	}
	return reg
}
