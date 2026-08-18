export type YesNo = "yes" | "no" | "unsure" | "";

export type Address = {
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
};

export type TransactionKey =
  | "contribution"
  | "distribution"
  | "ownerLoan"
  | "companyLoan"
  | "servicesToCompany"
  | "servicesByCompany"
  | "rentPaid"
  | "rentReceived"
  | "royaltiesPaid"
  | "royaltiesReceived"
  | "interestPaid"
  | "interestReceived"
  | "purchases"
  | "sales"
  | "other";

export type Transaction = {
  answer: YesNo;
  amount: string;
  description: string;
  balance?: string;
  interest?: string;
  propertyType?: "inventory" | "tangible" | "";
  direction?: "received" | "paid" | "";
};

export type Filing = {
  id: string;
  status: "draft" | "completed";
  createdAt: string;
  updatedAt: string;
  currentStep: number;
  taxYear: number;
  formVersion: "5472-2023";
  calendarYear: YesNo;
  eligibility: {
    formedInUS: YesNo;
    companyType: "llc" | "corporation" | "other" | "";
    ownerCount: "one" | "multiple" | "";
    ownerIsUSPerson: YesNo;
    corporateElection: YesNo;
  };
  entity: {
    legalName: string;
    ein: string;
    formationDate: string;
    stateOfFormation: string;
    address: Address;
    activity: string;
    product: string;
  };
  owner: {
    fullName: string;
    address: Address;
    citizenship: string;
    taxResidence: string;
    foreignTaxId: string;
    ownershipPercentage: number;
  };
  hasOtherRelatedParty: YesNo;
  relatedParty: {
    name: string;
    relationship: string;
    country: string;
    taxId: string;
  };
  transactions: Record<TransactionKey, Transaction>;
  additional5472: {
    proFormaInitialReturn: YesNo;
    proFormaFinalReturn: YesNo;
    proFormaNameChange: YesNo;
    proFormaAddressChange: YesNo;
    initialFilingYear: YesNo;
    estimatesUsed: YesNo;
    nonmonetaryTransactions: YesNo;
    importsFromRelatedParty: YesNo;
    inventoryAboveCustomsValue: YesNo;
    importSupportDocuments: YesNo;
    costSharingArrangement: YesNo;
    disallowedInterestOrRoyalty: YesNo;
    disallowedDeductionAmount: string;
    fdiiDeduction: YesNo;
    fdiiPropertyReceipts: string;
    fdiiIntangibleReceipts: string;
    fdiiServiceReceipts: string;
    loanWithinSafeHarbor: YesNo;
    loanOutsideSafeHarbor: YesNo;
    coveredDebtInstrument: YesNo;
    coveredTransactionAmount: string;
    relatedPartyDebtAmount: string;
    baseErosionPayments: string;
    baseErosionTaxBenefits: string;
    qualifiedDerivativePayments: string;
  };
  acknowledgements: Record<string, boolean>;
};

export type ValidationItem = {
  level: "error" | "warning" | "info";
  title: string;
  message: string;
  step: number;
  fieldId?: string;
};

const blankAddress = (): Address => ({
  line1: "", line2: "", city: "", region: "", postalCode: "", country: "United States",
});

const blankTransaction = (): Transaction => ({ answer: "", amount: "", description: "" });

export const transactionLabels: Record<TransactionKey, string> = {
  contribution: "Owner contributions",
  distribution: "Money or property sent to owner",
  ownerLoan: "Loans from owner to company",
  companyLoan: "Loans from company to owner",
  servicesToCompany: "Services provided by a related party",
  servicesByCompany: "Services provided to a related party",
  rentPaid: "Rent paid to a related party",
  rentReceived: "Rent received from a related party",
  royaltiesPaid: "Royalties paid to a related party",
  royaltiesReceived: "Royalties received from a related party",
  interestPaid: "Interest paid to a related party",
  interestReceived: "Interest received from a related party",
  purchases: "Property or products purchased from a related party",
  sales: "Property or products sold to a related party",
  other: "Other related-party transactions",
};

export function createFiling(): Filing {
  const now = new Date().toISOString();
  return {
    id: `filing_${crypto.randomUUID()}`,
    status: "draft",
    createdAt: now,
    updatedAt: now,
    currentStep: 0,
    taxYear: new Date().getFullYear() - 1,
    formVersion: "5472-2023",
    calendarYear: "yes",
    eligibility: { formedInUS: "", companyType: "", ownerCount: "", ownerIsUSPerson: "", corporateElection: "" },
    entity: { legalName: "", ein: "", formationDate: "", stateOfFormation: "", address: blankAddress(), activity: "", product: "" },
    owner: { fullName: "", address: { ...blankAddress(), country: "" }, citizenship: "", taxResidence: "", foreignTaxId: "", ownershipPercentage: 100 },
    hasOtherRelatedParty: "",
    relatedParty: { name: "", relationship: "", country: "", taxId: "" },
    transactions: Object.fromEntries(Object.keys(transactionLabels).map((key) => [key, blankTransaction()])) as Record<TransactionKey, Transaction>,
    additional5472: { proFormaInitialReturn: "", proFormaFinalReturn: "", proFormaNameChange: "", proFormaAddressChange: "", initialFilingYear: "", estimatesUsed: "", nonmonetaryTransactions: "", importsFromRelatedParty: "", inventoryAboveCustomsValue: "", importSupportDocuments: "", costSharingArrangement: "", disallowedInterestOrRoyalty: "", disallowedDeductionAmount: "", fdiiDeduction: "", fdiiPropertyReceipts: "", fdiiIntangibleReceipts: "", fdiiServiceReceipts: "", loanWithinSafeHarbor: "", loanOutsideSafeHarbor: "", coveredDebtInstrument: "", coveredTransactionAmount: "", relatedPartyDebtAmount: "", baseErosionPayments: "", baseErosionTaxBenefits: "", qualifiedDerivativePayments: "" },
    acknowledgements: {},
  };
}

export function eligible(filing: Filing) {
  const e = filing.eligibility;
  return e.formedInUS === "yes" && e.companyType === "llc" && e.ownerCount === "one" && e.ownerIsUSPerson === "no" && e.corporateElection === "no";
}

export function validateFiling(f: Filing): ValidationItem[] {
  const items: ValidationItem[] = [];
  if (!eligible(f)) items.push({ level: "error", title: "Eligibility not confirmed", message: "Review the eligibility answers. This version only supports a foreign-owned, single-member U.S. LLC treated as a disregarded entity.", step: 1, fieldId: "eligibility-formed" });
  if (!f.taxYear) items.push({ level: "error", title: "Tax year is missing", message: "Select the calendar year covered by this filing.", step: 2, fieldId: "tax-year" });
  if (f.taxYear !== 2025) items.push({ level: "error", title: "The Form 1120 template is for 2025", message: "Select 2025. A different calendar year requires that year's official Form 1120 template.", step: 2, fieldId: "tax-year" });
  if (f.calendarYear !== "yes") items.push({ level: "error", title: "Calendar-year filers only", message: "Select ‘Yes, calendar year’ to continue. Non-calendar tax years are outside the currently supported scope.", step: 2, fieldId: "calendar-year" });
  if (!f.entity.legalName) items.push({ level: "error", title: "Business name is missing", message: "Enter the LLC's full legal name in Legal business name.", step: 3, fieldId: "entity-legal-name" });
  if (!/^\d{2}-?\d{7}$/.test(f.entity.ein)) items.push({ level: "error", title: "Check the EIN", message: "Enter a nine-digit EIN, for example 12-3456789.", step: 3, fieldId: "entity-ein" });
  if (!f.entity.address.line1 || !f.entity.address.city || !f.entity.address.region || !f.entity.address.postalCode) items.push({ level: "error", title: "Business address is incomplete", message: "Complete the street, city, state, and ZIP code. The link opens the first missing address field.", step: 3, fieldId: !f.entity.address.line1 ? "entity-address" : !f.entity.address.city ? "entity-city" : !f.entity.address.region ? "entity-state" : "entity-zip" });
  if (!f.entity.formationDate || !f.entity.stateOfFormation) items.push({ level: "error", title: "Formation details are incomplete", message: "Enter the missing formation date or state.", step: 3, fieldId: !f.entity.formationDate ? "entity-formation-date" : "entity-formation-state" });
  if (!f.owner.fullName || !f.owner.address.country || !f.owner.taxResidence || !f.owner.citizenship) items.push({ level: "error", title: "Owner details are incomplete", message: "Complete the missing owner name, country, citizenship, or tax residence.", step: 4, fieldId: !f.owner.fullName ? "owner-name" : !f.owner.address.country ? "owner-country" : !f.owner.citizenship ? "owner-citizenship" : "owner-tax-residence" });
  if (!f.owner.foreignTaxId) items.push({ level: "warning", title: "Foreign tax ID is blank", message: "Enter the owner's foreign taxpayer identification number, or confirm that the owner does not have one.", step: 4, fieldId: "owner-tax-id" });
  if (!f.hasOtherRelatedParty) items.push({ level: "error", title: "Related-party answer is missing", message: "Confirm whether the LLC had transactions with anyone related to the owner besides the owner.", step: 5, fieldId: "other-related-party" });
  if (f.hasOtherRelatedParty === "yes" && (!f.relatedParty.name || !f.relatedParty.country)) items.push({ level: "error", title: "Related party is incomplete", message: "Enter the missing related party name or country.", step: 5, fieldId: !f.relatedParty.name ? "related-party-name" : "related-party-country" });
  (Object.keys(f.transactions) as TransactionKey[]).forEach((key) => {
    const tx = f.transactions[key];
    if (tx.answer === "yes" && (!tx.amount || Number(tx.amount) <= 0)) items.push({ level: "error", title: `${transactionLabels[key]} amount is missing`, message: "Enter the total amount in U.S. dollars.", step: 6, fieldId: `transaction-${key}-amount` });
    if (tx.answer === "yes" && (key === "ownerLoan" || key === "companyLoan") && (tx.balance === undefined || tx.balance === "")) items.push({ level: "error", title: `${transactionLabels[key]} beginning balance is missing`, message: "Enter the beginning balance. Use 0 if there was no opening balance.", step: 6, fieldId: `transaction-${key}` });
    if (tx.answer === "yes" && (key === "purchases" || key === "sales") && !tx.propertyType) items.push({ level: "error", title: `${transactionLabels[key]} classification is missing`, message: "Select whether the property was inventory or other tangible property so it can be placed on the correct Part IV line.", step: 6, fieldId: `transaction-${key}-property-type` });
    if (tx.answer === "yes" && key === "other" && !tx.direction) items.push({ level: "error", title: "Other transaction direction is missing", message: "Select whether the other amount was received or paid so it can be placed on the correct Part IV line.", step: 6, fieldId: "transaction-other-direction" });
    if (tx.answer === "yes") items.push({ level: "info", title: transactionLabels[key], message: "This answer may represent a reportable transaction and should be reviewed before filing.", step: 7 });
  });
  const answeredTransactions = Object.values(f.transactions).filter((t) => t.answer).length;
  if (answeredTransactions < Object.keys(f.transactions).length) {
    const firstUnanswered = (Object.keys(f.transactions) as TransactionKey[]).find((key) => !f.transactions[key].answer);
    items.push({ level: "error", title: "Transaction checklist is incomplete", message: "Answer every Yes/No transaction question before generating final forms. The link opens the first unanswered transaction.", step: 6, fieldId: firstUnanswered ? `transaction-${firstUnanswered}` : "transactions-list" });
  }
  const a = f.additional5472;
  if (!a || !a.proFormaInitialReturn || !a.proFormaFinalReturn || !a.proFormaNameChange || !a.proFormaAddressChange) items.push({ level: "error", title: "Pro forma Form 1120 status is incomplete", message: "Answer all four item E questions for the pro forma Form 1120.", step: 6, fieldId: "pro-forma-item-e" });
  if (!a || !a.initialFilingYear || !a.estimatesUsed || !a.nonmonetaryTransactions || !a.importsFromRelatedParty || !a.costSharingArrangement || !a.disallowedInterestOrRoyalty || !a.fdiiDeduction || !a.loanWithinSafeHarbor || !a.loanOutsideSafeHarbor || !a.coveredDebtInstrument) items.push({ level: "error", title: "Additional Form 5472 questions are incomplete", message: "Answer every required checkbox question before generating the PDF.", step: 6, fieldId: "additional-5472" });
  if (a?.importsFromRelatedParty === "yes" && !a.inventoryAboveCustomsValue) items.push({ level: "error", title: "Import valuation answer is missing", message: "Answer the customs-value question in Additional Form 5472 questions.", step: 6, fieldId: "additional-import-value" });
  if (a?.importsFromRelatedParty === "yes" && a.inventoryAboveCustomsValue === "yes" && !a.importSupportDocuments) items.push({ level: "error", title: "Import documentation answer is missing", message: "Confirm whether supporting documents were available in the United States.", step: 6, fieldId: "additional-import-docs" });
  if (a?.costSharingArrangement === "yes") items.push({ level: "error", title: "Cost sharing arrangement requires additional details", message: "Part VIII requires a separate set of CSA details. This filing should be reviewed by a tax professional before generation.", step: 6, fieldId: "additional-cost-sharing" });
  if (a?.disallowedInterestOrRoyalty === "yes" && !a.disallowedDeductionAmount) items.push({ level: "error", title: "Disallowed deduction amount is missing", message: "Enter the amount required by line 40b.", step: 6, fieldId: "additional-disallowed-amount" });
  if (a?.fdiiDeduction === "yes" && (!a.fdiiPropertyReceipts || !a.fdiiIntangibleReceipts || !a.fdiiServiceReceipts)) items.push({ level: "error", title: "FDII amounts are incomplete", message: "Enter the amounts required by lines 41b, 41c, and 41d.", step: 6, fieldId: "additional-fdii-property" });
  if (a?.coveredDebtInstrument === "yes" && (!a.coveredTransactionAmount || !a.relatedPartyDebtAmount)) items.push({ level: "error", title: "Covered debt amounts are incomplete", message: "Enter both amounts required by line 43b.", step: 6, fieldId: "additional-covered-transaction" });
  return items;
}

export function formatMoney(value: string, locale = "en-US") {
  const amount = Number(value || 0);
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
}
