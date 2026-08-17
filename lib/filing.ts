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
  acknowledgements: Record<string, boolean>;
};

export type ValidationItem = {
  level: "error" | "warning" | "info";
  title: string;
  message: string;
  step: number;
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
    acknowledgements: {},
  };
}

export function eligible(filing: Filing) {
  const e = filing.eligibility;
  return e.formedInUS === "yes" && e.companyType === "llc" && e.ownerCount === "one" && e.ownerIsUSPerson === "no" && e.corporateElection === "no";
}

export function validateFiling(f: Filing): ValidationItem[] {
  const items: ValidationItem[] = [];
  if (!eligible(f)) items.push({ level: "error", title: "Eligibility not confirmed", message: "This version only supports a foreign-owned, single-member U.S. LLC treated as a disregarded entity.", step: 1 });
  if (!f.taxYear) items.push({ level: "error", title: "Tax year is missing", message: "Select the calendar year covered by this filing.", step: 2 });
  if (f.calendarYear !== "yes") items.push({ level: "error", title: "Calendar-year filers only", message: "Non-calendar tax years are outside this MVP.", step: 2 });
  if (!f.entity.legalName) items.push({ level: "error", title: "Business name is missing", message: "Enter the LLC's full legal name.", step: 3 });
  if (!/^\d{2}-?\d{7}$/.test(f.entity.ein)) items.push({ level: "error", title: "Check the EIN", message: "Enter a nine-digit EIN, for example 12-3456789.", step: 3 });
  if (!f.entity.address.line1 || !f.entity.address.city || !f.entity.address.region || !f.entity.address.postalCode) items.push({ level: "error", title: "Business address is incomplete", message: "Complete the street, city, state, and ZIP code.", step: 3 });
  if (!f.entity.formationDate || !f.entity.stateOfFormation) items.push({ level: "error", title: "Formation details are incomplete", message: "Enter the formation date and state.", step: 3 });
  if (!f.owner.fullName || !f.owner.address.country || !f.owner.taxResidence || !f.owner.citizenship) items.push({ level: "error", title: "Owner details are incomplete", message: "Complete the foreign owner's identity, country, citizenship, and tax residence.", step: 4 });
  if (!f.owner.foreignTaxId) items.push({ level: "warning", title: "Foreign tax ID is blank", message: "Confirm whether the owner has a foreign taxpayer identification number.", step: 4 });
  if (f.hasOtherRelatedParty === "yes" && (!f.relatedParty.name || !f.relatedParty.country)) items.push({ level: "error", title: "Related party is incomplete", message: "Enter the additional related party's name and country.", step: 5 });
  (Object.keys(f.transactions) as TransactionKey[]).forEach((key) => {
    const tx = f.transactions[key];
    if (tx.answer === "yes" && (!tx.amount || Number(tx.amount) <= 0)) items.push({ level: "error", title: `${transactionLabels[key]} amount is missing`, message: "Enter the total amount in U.S. dollars.", step: 6 });
    if (tx.answer === "yes") items.push({ level: "info", title: transactionLabels[key], message: "This answer may represent a reportable transaction and should be reviewed before filing.", step: 7 });
  });
  const answeredTransactions = Object.values(f.transactions).filter((t) => t.answer).length;
  if (answeredTransactions < Object.keys(f.transactions).length) items.push({ level: "warning", title: "Transaction checklist is incomplete", message: "Answer every Yes/No transaction question before generating final forms.", step: 6 });
  return items;
}

export function formatMoney(value: string) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
}
