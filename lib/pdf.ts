import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Filing, formatMoney, transactionLabels, TransactionKey } from "./filing";

const PUBLIC_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

function safeText(form: ReturnType<PDFDocument["getForm"]>, name: string, value: string) {
  try { form.getTextField(name).setText(value || ""); } catch { /* PDF revisions can rename fields */ }
}

function safeCheck(form: ReturnType<PDFDocument["getForm"]>, name: string) {
  try { form.getCheckBox(name).check(); } catch { /* keep generating a reviewable draft */ }
}

function safeYesNo(form: ReturnType<PDFDocument["getForm"]>, baseName: string, value: Filing["calendarYear"]) {
  if (value === "yes") safeCheck(form, `${baseName}[0]`);
  if (value === "no") safeCheck(form, `${baseName}[1]`);
}

function assertOneChecked(form: ReturnType<PDFDocument["getForm"]>, baseName: string, label: string) {
  const yes = form.getCheckBox(`${baseName}[0]`).isChecked();
  const no = form.getCheckBox(`${baseName}[1]`).isChecked();
  if (yes === no) throw new Error(`${label} must have exactly one checkbox selected.`);
}

function assertText(form: ReturnType<PDFDocument["getForm"]>, name: string, expected: string, label: string) {
  if (expected && form.getTextField(name).getText() !== expected) throw new Error(`${label} was not written to the PDF.`);
}

function download(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const addressLine = (f: Filing) => [f.entity.address.city, f.entity.address.region, f.entity.address.postalCode].filter(Boolean).join(", ");
const usDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[2]}/${match[3]}/${match[1]}` : value;
};

export async function generate5472(f: Filing, preview = false) {
  const source = await fetch(`${PUBLIC_BASE_PATH}/form-5472-template.pdf`).then((r) => r.arrayBuffer());
  const pdf = await PDFDocument.load(source);
  const form = pdf.getForm();
  const year = String(f.taxYear);
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_1[0]", "01/01");
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_2[0]", year);
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_3[0]", "12/31");
  safeText(form, "topmostSubform[0].Page1[0].Pg1Header[0].f1_4[0]", year);
  safeText(form, "topmostSubform[0].Page1[0].Line1a[0].f1_5[0]", f.entity.legalName);
  safeText(form, "topmostSubform[0].Page1[0].Line1a[0].f1_6[0]", [f.entity.address.line1, f.entity.address.line2].filter(Boolean).join(", "));
  safeText(form, "topmostSubform[0].Page1[0].Line1a[0].f1_7[0]", addressLine(f));
  safeText(form, "topmostSubform[0].Page1[0].f1_8[0]", f.entity.ein);
  safeText(form, "topmostSubform[0].Page1[0].f1_10[0]", f.entity.activity);
  safeText(form, "topmostSubform[0].Page1[0].f1_16[0]", "United States");
  safeText(form, "topmostSubform[0].Page1[0].f1_17[0]", usDate(f.entity.formationDate));
  safeText(form, "topmostSubform[0].Page1[0].f1_18[0]", "United States");
  safeText(form, "topmostSubform[0].Page1[0].f1_19[0]", "United States");
  safeCheck(form, "topmostSubform[0].Page1[0].c1_3[0]");
  safeCheck(form, "topmostSubform[0].Page1[0].c1_4[0]");
  const ownerAddress = [f.owner.fullName, f.owner.address.line1, f.owner.address.city, f.owner.address.region, f.owner.address.postalCode, f.owner.address.country].filter(Boolean).join(", ");
  safeText(form, "topmostSubform[0].Page1[0].f1_20[0]", ownerAddress);
  safeText(form, "topmostSubform[0].Page1[0].f1_23[0]", f.owner.foreignTaxId);
  safeText(form, "topmostSubform[0].Page1[0].f1_24[0]", f.owner.taxResidence);
  safeText(form, "topmostSubform[0].Page1[0].f1_25[0]", f.owner.citizenship);
  safeText(form, "topmostSubform[0].Page1[0].f1_26[0]", f.owner.taxResidence);

  const page2 = "topmostSubform[0].Page2[0]";
  safeCheck(form, `${page2}.c2_1[0]`);
  safeText(form, `${page2}.f2_1[0]`, ownerAddress);
  safeText(form, `${page2}.f2_4[0]`, f.owner.foreignTaxId);
  safeCheck(form, `${page2}.c2_4[0]`);
  safeText(form, `${page2}.f2_7[0]`, f.owner.taxResidence);
  safeText(form, `${page2}.f2_8[0]`, f.owner.taxResidence);

  const amount = (key: TransactionKey) => f.transactions[key].answer === "yes" ? f.transactions[key].amount : "";
  const balance = (key: TransactionKey) => f.transactions[key].answer === "yes" ? f.transactions[key].balance || "0" : "";
  const salesField = f.transactions.sales.propertyType === "inventory" ? "f2_9[0]" : "f2_10[0]";
  const purchasesField = f.transactions.purchases.propertyType === "inventory" ? "f2_25[0]" : "f2_26[0]";
  safeText(form, `${page2}.${salesField}`, amount("sales"));
  safeText(form, `${page2}.f2_13[0]`, amount("rentReceived"));
  safeText(form, `${page2}.f2_14[0]`, amount("royaltiesReceived"));
  safeText(form, `${page2}.f2_16[0]`, amount("servicesByCompany"));
  safeText(form, `${page2}.f2_18[0]`, balance("ownerLoan"));
  safeText(form, `${page2}.f2_19[0]`, amount("ownerLoan"));
  safeText(form, `${page2}.f2_20[0]`, amount("interestReceived"));
  const otherReceived = f.transactions.other.direction === "received" ? Number(amount("other") || 0) : 0;
  if (otherReceived) safeText(form, `${page2}.f2_23[0]`, String(otherReceived));
  const totalReceived = ["rentReceived", "royaltiesReceived", "servicesByCompany", "ownerLoan", "interestReceived", "sales"].reduce((sum, key) => sum + Number(amount(key as TransactionKey) || 0), 0) + otherReceived;
  if (totalReceived) safeText(form, `${page2}.f2_24[0]`, String(totalReceived));
  safeText(form, `${page2}.${purchasesField}`, amount("purchases"));
  safeText(form, `${page2}.f2_29[0]`, amount("rentPaid"));
  safeText(form, `${page2}.f2_30[0]`, amount("royaltiesPaid"));
  safeText(form, `${page2}.f2_32[0]`, amount("servicesToCompany"));
  safeText(form, `${page2}.f2_34[0]`, balance("companyLoan"));
  safeText(form, `${page2}.f2_35[0]`, amount("companyLoan"));
  safeText(form, `${page2}.f2_36[0]`, amount("interestPaid"));
  const otherPaid = f.transactions.other.direction === "paid" ? Number(amount("other") || 0) : 0;
  if (otherPaid) safeText(form, `${page2}.f2_39[0]`, String(otherPaid));
  const totalPaid = ["rentPaid", "royaltiesPaid", "servicesToCompany", "companyLoan", "interestPaid", "purchases"].reduce((sum, key) => sum + Number(amount(key as TransactionKey) || 0), 0) + otherPaid;
  if (totalPaid) safeText(form, `${page2}.f2_40[0]`, String(totalPaid));
  const totalGrossPayments = totalReceived + totalPaid;
  if (totalGrossPayments) {
    safeText(form, "topmostSubform[0].Page1[0].Line1f_ReadOrder[0].f1_12[0]", String(totalGrossPayments));
    safeText(form, "topmostSubform[0].Page1[0].f1_13[0]", "1");
    safeText(form, "topmostSubform[0].Page1[0].f1_14[0]", String(totalGrossPayments));
  }
  if (f.transactions.contribution.answer === "yes" || f.transactions.distribution.answer === "yes") safeCheck(form, `${page2}.PartV[0].c2_6[0]`);

  const page3 = "topmostSubform[0].Page3[0]";
  const a = f.additional5472;
  if (a) {
    if (a.initialFilingYear === "yes") safeCheck(form, "topmostSubform[0].Page1[0].Line1j_ReadOrder[0].c1_2[0]");
    if (a.estimatesUsed === "yes") safeCheck(form, `${page2}.PartIV[0].c2_5[0]`);
    if (a.nonmonetaryTransactions === "yes") safeCheck(form, `${page2}.PartVI[0].c2_7[0]`);
    safeYesNo(form, `${page3}.c3_1`, a.importsFromRelatedParty);
    if (a.importsFromRelatedParty === "yes") safeYesNo(form, `${page3}.c3_2`, a.inventoryAboveCustomsValue);
    if (a.importsFromRelatedParty === "yes" && a.inventoryAboveCustomsValue === "yes") safeYesNo(form, `${page3}.c3_3`, a.importSupportDocuments);
    safeYesNo(form, `${page3}.c3_4`, a.costSharingArrangement);
    safeYesNo(form, `${page3}.c3_5`, a.disallowedInterestOrRoyalty);
    if (a.disallowedInterestOrRoyalty === "yes") safeText(form, `${page3}.f3_1[0]`, a.disallowedDeductionAmount);
    safeYesNo(form, `${page3}.c3_6`, a.fdiiDeduction);
    if (a.fdiiDeduction === "yes") {
      safeText(form, `${page3}.f3_2[0]`, a.fdiiPropertyReceipts);
      safeText(form, `${page3}.f3_3[0]`, a.fdiiIntangibleReceipts);
      safeText(form, `${page3}.f3_4[0]`, a.fdiiServiceReceipts);
    }
    safeYesNo(form, `${page3}.c3_7`, a.loanWithinSafeHarbor);
    safeYesNo(form, `${page3}.c3_8`, a.loanOutsideSafeHarbor);
    safeYesNo(form, `${page3}.c3_9`, a.coveredDebtInstrument);
    if (a.coveredDebtInstrument === "yes") {
      safeText(form, `${page3}.f3_5[0]`, a.coveredTransactionAmount);
      safeText(form, `${page3}.f3_6[0]`, a.relatedPartyDebtAmount);
    }
    safeText(form, `${page3}.f3_16[0]`, a.baseErosionPayments);
    safeText(form, `${page3}.f3_17[0]`, a.baseErosionTaxBenefits);
    safeText(form, `${page3}.f3_18[0]`, a.qualifiedDerivativePayments);
  }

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
  assertOneChecked(form, `${page2}.c2_1`, "Related party status");
  const partIVExpected: [string, string, string][] = [
    [salesField, amount("sales"), "Part IV sales"], ["f2_13[0]", amount("rentReceived"), "Part IV rents received"],
    ["f2_14[0]", amount("royaltiesReceived"), "Part IV royalties received"], ["f2_16[0]", amount("servicesByCompany"), "Part IV services received"],
    ["f2_18[0]", balance("ownerLoan"), "Part IV borrowed beginning balance"], ["f2_19[0]", amount("ownerLoan"), "Part IV borrowed ending balance"],
    ["f2_20[0]", amount("interestReceived"), "Part IV interest received"], ["f2_23[0]", otherReceived ? String(otherReceived) : "", "Part IV other received"],
    ["f2_24[0]", totalReceived ? String(totalReceived) : "", "Part IV total received"], [purchasesField, amount("purchases"), "Part IV purchases"],
    ["f2_29[0]", amount("rentPaid"), "Part IV rents paid"], ["f2_30[0]", amount("royaltiesPaid"), "Part IV royalties paid"],
    ["f2_32[0]", amount("servicesToCompany"), "Part IV services paid"], ["f2_34[0]", balance("companyLoan"), "Part IV loaned beginning balance"],
    ["f2_35[0]", amount("companyLoan"), "Part IV loaned ending balance"], ["f2_36[0]", amount("interestPaid"), "Part IV interest paid"],
    ["f2_39[0]", otherPaid ? String(otherPaid) : "", "Part IV other paid"], ["f2_40[0]", totalPaid ? String(totalPaid) : "", "Part IV total paid"],
  ];
  for (const [field, expected, label] of partIVExpected) assertText(form, `${page2}.${field}`, expected, label);
  if (!form.getCheckBox("topmostSubform[0].Page1[0].c1_3[0]").isChecked()) throw new Error("Foreign ownership checkbox was not selected.");
  if (!form.getCheckBox("topmostSubform[0].Page1[0].c1_4[0]").isChecked()) throw new Error("Foreign-owned U.S. DE checkbox was not selected.");
  if (a) {
    assertOneChecked(form, `${page3}.c3_1`, "Part VII line 37");
    if (a.importsFromRelatedParty === "yes") assertOneChecked(form, `${page3}.c3_2`, "Part VII line 38a");
    if (a.importsFromRelatedParty === "yes" && a.inventoryAboveCustomsValue === "yes") assertOneChecked(form, `${page3}.c3_3`, "Part VII line 38c");
    for (const [index, label] of [[4, "39"], [5, "40a"], [6, "41a"], [7, "42a"], [8, "42b"], [9, "43a"]] as const) assertOneChecked(form, `${page3}.c3_${index}`, `Part VII line ${label}`);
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
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_5[0]", f.entity.address.line1);
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_6[0]", f.entity.address.line2);
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_7[0]", f.entity.address.city);
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_8[0]", f.entity.address.region);
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_9[0]", "United States");
  safeText(form, "topmostSubform[0].Page1[0].NameFieldsReadOrder[0].f1_10[0]", f.entity.address.postalCode);
  safeText(form, "topmostSubform[0].Page1[0].f1_11[0]", f.entity.ein);
  const itemE = f.additional5472;
  if (!itemE?.proFormaInitialReturn || !itemE.proFormaFinalReturn || !itemE.proFormaNameChange || !itemE.proFormaAddressChange) throw new Error("Complete all pro forma Form 1120 item E questions before generating the PDF.");
  if (itemE.proFormaInitialReturn === "yes") safeCheck(form, "topmostSubform[0].Page1[0].c1_6[0]");
  if (itemE.proFormaFinalReturn === "yes") safeCheck(form, "topmostSubform[0].Page1[0].c1_7[0]");
  if (itemE.proFormaNameChange === "yes") safeCheck(form, "topmostSubform[0].Page1[0].c1_8[0]");
  if (itemE.proFormaAddressChange === "yes") safeCheck(form, "topmostSubform[0].Page1[0].c1_9[0]");
  const root = "topmostSubform[0].Page1[0]";
  assertText(form, `${root}.NameFieldsReadOrder[0].f1_4[0]`, f.entity.legalName, "Pro forma Form 1120 legal name");
  assertText(form, `${root}.NameFieldsReadOrder[0].f1_5[0]`, f.entity.address.line1, "Pro forma Form 1120 street address");
  assertText(form, `${root}.NameFieldsReadOrder[0].f1_7[0]`, f.entity.address.city, "Pro forma Form 1120 city");
  assertText(form, `${root}.NameFieldsReadOrder[0].f1_8[0]`, f.entity.address.region, "Pro forma Form 1120 state");
  assertText(form, `${root}.NameFieldsReadOrder[0].f1_10[0]`, f.entity.address.postalCode, "Pro forma Form 1120 ZIP code");
  assertText(form, `${root}.f1_11[0]`, f.entity.ein, "Pro forma Form 1120 EIN");
  const first = pdf.getPages()[0];
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  first.drawText("FOREIGN-OWNED U.S. DE - PRO FORMA", { x: 292, y: 766, size: 9, font: bold, color: rgb(.25, .05, .05) });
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
