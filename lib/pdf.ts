import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Filing, formatMoney, transactionLabels, TransactionKey } from "./filing";

const PUBLIC_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

function safeText(form: ReturnType<PDFDocument["getForm"]>, name: string, value: string) {
  try { form.getTextField(name).setText(value || ""); } catch { /* PDF revisions can rename fields */ }
}

function safeCheck(form: ReturnType<PDFDocument["getForm"]>, name: string) {
  try { form.getCheckBox(name).check(); } catch { /* keep generating a reviewable draft */ }
}

function download(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const addressLine = (f: Filing) => [f.entity.address.city, f.entity.address.region, f.entity.address.postalCode].filter(Boolean).join(", ");

export async function generate5472(f: Filing, preview = false) {
  const source = await fetch(`${PUBLIC_BASE_PATH}/form-5472-template.pdf`).then((r) => r.arrayBuffer());
  const pdf = await PDFDocument.load(source);
  const form = pdf.getForm();
  const year = String(f.taxYear);
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_1[0]", "01");
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_2[0]", "01");
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_3[0]", year);
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_4[0]", `12/31/${year}`);
  safeText(form, "topmostSubform[0].Page1[0].Line1a[0].f1_5[0]", f.entity.legalName);
  safeText(form, "topmostSubform[0].Page1[0].Line1a[0].f1_6[0]", [f.entity.address.line1, f.entity.address.line2].filter(Boolean).join(", "));
  safeText(form, "topmostSubform[0].Page1[0].Line1a[0].f1_7[0]", addressLine(f));
  safeText(form, "topmostSubform[0].Page1[0].f1_8[0]", f.entity.ein);
  safeText(form, "topmostSubform[0].Page1[0].f1_10[0]", f.entity.activity);
  safeText(form, "topmostSubform[0].Page1[0].f1_17[0]", "United States");
  safeText(form, "topmostSubform[0].Page1[0].f1_18[0]", f.entity.formationDate);
  safeCheck(form, "topmostSubform[0].Page1[0].c1_4[0]");
  const ownerAddress = [f.owner.fullName, f.owner.address.line1, f.owner.address.city, f.owner.address.region, f.owner.address.postalCode, f.owner.address.country].filter(Boolean).join(", ");
  safeText(form, "topmostSubform[0].Page1[0].f1_20[0]", ownerAddress);
  safeText(form, "topmostSubform[0].Page1[0].f1_23[0]", f.owner.foreignTaxId);
  safeText(form, "topmostSubform[0].Page1[0].f1_24[0]", f.owner.taxResidence);
  safeText(form, "topmostSubform[0].Page1[0].f1_25[0]", f.owner.citizenship);
  safeText(form, "topmostSubform[0].Page1[0].f1_26[0]", f.owner.taxResidence);

  const active = (Object.keys(f.transactions) as TransactionKey[]).filter((key) => f.transactions[key].answer === "yes");
  if (active.length) {
    const page = pdf.addPage([612, 792]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    page.drawText("FORM 5472 — TRANSACTION REVIEW STATEMENT", { x: 48, y: 738, size: 13, font: bold, color: rgb(0.05, 0.19, 0.24) });
    page.drawText(`${f.entity.legalName}  |  EIN ${f.entity.ein}  |  Tax year ${f.taxYear}`, { x: 48, y: 715, size: 9, font });
    page.drawText("Draft worksheet generated from taxpayer-provided answers. Review classification and IRS line mapping before filing.", { x: 48, y: 690, size: 8, font, color: rgb(.35, .35, .35) });
    let y = 652;
    active.forEach((key) => {
      const tx = f.transactions[key];
      page.drawText(transactionLabels[key], { x: 48, y, size: 10, font: bold });
      page.drawText(formatMoney(tx.amount), { x: 450, y, size: 10, font: bold });
      y -= 17;
      if (tx.description) { page.drawText(tx.description.slice(0, 85), { x: 60, y, size: 8, font }); y -= 22; } else y -= 10;
    });
  }
  form.flatten();
  const bytes = await pdf.save();
  if (preview) return URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  download(bytes, `${f.entity.legalName || "LLC"}-${f.taxYear}-Form-5472-Draft.pdf`);
}

export async function generate1120(f: Filing, preview = false) {
  const source = await fetch(`${PUBLIC_BASE_PATH}/form-1120-template.pdf`).then((r) => r.arrayBuffer());
  const pdf = await PDFDocument.load(source);
  const form = pdf.getForm();
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_4[0]", f.entity.legalName);
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_5[0]", [f.entity.address.line1, f.entity.address.line2].filter(Boolean).join(", "));
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_7[0]", f.entity.address.city);
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_8[0]", f.entity.address.region);
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_9[0]", "United States");
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_10[0]", f.entity.address.postalCode);
  safeText(form, "topmostSubform[0].Page1[0].f1_11[0]", f.entity.ein);
  safeText(form, "topmostSubform[0].Page1[0].f1_12[0]", f.entity.formationDate);
  const first = pdf.getPages()[0];
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  first.drawText("Foreign-owned U.S. DE", { x: 124, y: 717, size: 8, font: bold });
  first.drawText("PRO FORMA", { x: 472, y: 718, size: 11, font: bold, color: rgb(.65, .08, .08) });
  form.flatten();
  const pages = pdf.getPages();
  if (pages.length > 1) {
    const kept = await PDFDocument.create();
    const [page] = await kept.copyPages(pdf, [0]); kept.addPage(page);
    const bytes = await kept.save();
    if (preview) return URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
    return download(bytes, `${f.entity.legalName || "LLC"}-${f.taxYear}-Form-1120-Pro-Forma-Draft.pdf`);
  }
  const bytes = await pdf.save();
  if (preview) return URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  download(bytes, `${f.entity.legalName || "LLC"}-${f.taxYear}-Form-1120-Pro-Forma-Draft.pdf`);
}
