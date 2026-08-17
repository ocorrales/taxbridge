"use client";

import { useEffect, useMemo, useState } from "react";
import { createFiling, eligible, Filing, formatMoney, transactionLabels, TransactionKey, validateFiling, YesNo } from "../lib/filing";
import { clearFilings, listFilings, removeFiling, saveFiling } from "../lib/storage";
import { generate1120, generate5472 } from "../lib/pdf";

const steps = ["Welcome", "Eligibility", "Tax year", "Business", "Owner", "Related parties", "Transactions", "Review", "Generate"];
const groups = ["Start", "Business", "Owner", "Transactions", "Review"];
const US_STATES = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"], ["FL", "Florida"],
  ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"],
  ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"],
  ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"],
  ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"],
  ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"],
  ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"],
  ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"],
  ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
] as const;

function Icon({ name }: { name: "arrow" | "check" | "lock" | "file" | "clock" | "plus" | "trash" | "edit" | "download" }) {
  const paths: Record<string, React.ReactNode> = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    check: <path d="m5 12 4 4L19 6" />,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    file: <><path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5M9 13h6M9 17h6"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    plus: <path d="M12 5v14M5 12h14"/>, trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14"/></>,
    edit: <><path d="m4 20 4-1 11-11-3-3L5 16z"/><path d="m14 7 3 3"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 21h14"/></>,
  };
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[name]}</svg>;
}

function Choice({ value, selected, onChange, children, note }: { value: string; selected: string; onChange: (v: string) => void; children: React.ReactNode; note?: string }) {
  return <button type="button" className={`choice ${selected === value ? "selected" : ""}`} onClick={() => onChange(value)}><span className="radio"><span /></span><span><b>{children}</b>{note && <small>{note}</small>}</span></button>;
}

function Field({ label, value, onChange, placeholder, type = "text", hint, required, className = "" }: { label: string; value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string; hint?: string; required?: boolean; className?: string }) {
  return <label className={`field ${className}`}><span>{label}{required && <em>*</em>}</span><input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />{hint && <small>{hint}</small>}</label>;
}

function SelectField({ label, value, onChange, options, placeholder, required, className = "" }: { label: string; value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[]; placeholder: string; required?: boolean; className?: string }) {
  const isLegacyValue = Boolean(value) && !options.some(([optionValue]) => optionValue === value);
  return <label className={`field ${className}`}><span>{label}{required && <em>*</em>}</span><select value={value} onChange={(e) => onChange(e.target.value)}><option value="">{placeholder}</option>{isLegacyValue && <option value={value}>{value}</option>}{options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}</select></label>;
}

function Question({ title, help, children }: { title: string; help?: string; children: React.ReactNode }) {
  return <div className="question"><h3>{title}</h3>{help && <p>{help}</p>}<div className="choices">{children}</div></div>;
}

export default function Home() {
  const [filings, setFilings] = useState<Filing[]>([]);
  const [active, setActive] = useState<Filing | null>(null);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewName, setPreviewName] = useState("");
  const [generating, setGenerating] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  useEffect(() => setFilings(listFilings()), []);
  useEffect(() => {
    if (!active) return;
    setSaved(false);
    const timer = setTimeout(() => {
      const next = saveFiling({ ...active, currentStep: step });
      setFilings(listFilings()); setSaved(true); setActive((current) => current ? { ...current, updatedAt: next.updatedAt } : current);
    }, 500);
    return () => clearTimeout(timer);
  }, [active, step]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const update = (recipe: (draft: Filing) => Filing) => active && setActive(recipe(active));
  const errors = useMemo(() => active ? validateFiling(active) : [], [active]);
  const blocking = errors.filter((item) => item.level === "error");
  const activeTransactions = active ? (Object.keys(active.transactions) as TransactionKey[]).filter((key) => active.transactions[key].answer === "yes") : [];

  function start() { const filing = createFiling(); setActive(filing); setStep(1); }
  function resume(filing: Filing) { setActive(filing); setStep(Math.max(1, filing.currentStep || 1)); }
  function go(next: number) { setStep(Math.max(0, Math.min(8, next))); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function setEligibility(key: keyof Filing["eligibility"], value: string) { update((f) => ({ ...f, eligibility: { ...f.eligibility, [key]: value } })); }
  function resetEligibility() {
    update((f) => ({
      ...f,
      eligibility: { formedInUS: "", companyType: "", ownerCount: "", ownerIsUSPerson: "", corporateElection: "" },
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function setEntity(key: keyof Filing["entity"], value: string) { update((f) => ({ ...f, entity: { ...f.entity, [key]: value } })); }
  function setOwner(key: keyof Filing["owner"], value: string | number) { update((f) => ({ ...f, owner: { ...f.owner, [key]: value } })); }
  function setAddress(kind: "entity" | "owner", key: keyof Filing["entity"]["address"], value: string) {
    update((f) => ({ ...f, [kind]: { ...f[kind], address: { ...f[kind].address, [key]: value } } }));
  }
  function setTx(key: TransactionKey, prop: string, value: string) { update((f) => ({ ...f, transactions: { ...f.transactions, [key]: { ...f.transactions[key], [prop]: value } } })); }

  async function preview(kind: "5472" | "1120") {
    if (!active) return; setGenerating(true);
    const url = kind === "5472" ? await generate5472(active, true) : await generate1120(active, true);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(url || ""); setPreviewName(kind === "5472" ? "Form 5472" : "Pro Forma Form 1120"); setGenerating(false);
  }

  if (!active || step === 0) return <Landing filings={filings} onStart={start} onResume={resume} onDelete={(id) => { removeFiling(id); setFilings(listFilings()); }} onPrivacy={() => setShowPrivacy(true)} privacy={showPrivacy} closePrivacy={() => setShowPrivacy(false)} onClear={() => { clearFilings(); setFilings([]); setShowPrivacy(false); }} />;

  const progress = Math.round((step / 8) * 100);
  return <main className="app-shell">
    <header className="topbar"><button className="brand" onClick={() => { setActive(null); setStep(0); }}><span className="brand-mark">TB</span><span>Taxbridge<small>5472 PREPARATION</small></span></button><div className="save-state"><span className={saved ? "saved-dot" : "saving-dot"} />{saved ? "Saved locally" : "Saving…"}</div><button className="text-button" onClick={() => setShowPrivacy(true)}><Icon name="lock"/> Privacy</button></header>
    <div className="progress-wrap"><div className="progress-meta"><span>Step {step} of 8 · {steps[step]}</span><b>{progress}%</b></div><div className="progress"><span style={{ width: `${progress}%` }} /></div><div className="group-nav">{groups.map((g, i) => <span className={i <= Math.ceil(step / 2) ? "done" : ""} key={g}>{g}</span>)}</div></div>

    <section className="wizard-wrap">
      {step === 1 && <><Kicker n="01" text="ELIGIBILITY"/><h1>Let’s make sure this filing fits.</h1><p className="lead">A few quick questions confirm whether this version supports your company.</p>
        <Question title="Where was the company formed?"><Choice value="yes" selected={active.eligibility.formedInUS} onChange={(v) => setEligibility("formedInUS", v)}>United States</Choice><Choice value="no" selected={active.eligibility.formedInUS} onChange={(v) => setEligibility("formedInUS", v)}>Outside the United States</Choice></Question>
        <Question title="What type of company is it?"><Choice value="llc" selected={active.eligibility.companyType} onChange={(v) => setEligibility("companyType", v)}>LLC</Choice><Choice value="corporation" selected={active.eligibility.companyType} onChange={(v) => setEligibility("companyType", v)}>Corporation</Choice><Choice value="other" selected={active.eligibility.companyType} onChange={(v) => setEligibility("companyType", v)}>Other</Choice></Question>
        <Question title="How many owners does the LLC have?"><Choice value="one" selected={active.eligibility.ownerCount} onChange={(v) => setEligibility("ownerCount", v)}>One owner</Choice><Choice value="multiple" selected={active.eligibility.ownerCount} onChange={(v) => setEligibility("ownerCount", v)}>More than one owner</Choice></Question>
        <Question title="Is the owner a U.S. person for tax purposes?" help="This is about U.S. tax status, not where the owner happens to be today."><Choice value="no" selected={active.eligibility.ownerIsUSPerson} onChange={(v) => setEligibility("ownerIsUSPerson", v)}>No</Choice><Choice value="yes" selected={active.eligibility.ownerIsUSPerson} onChange={(v) => setEligibility("ownerIsUSPerson", v)}>Yes</Choice><Choice value="unsure" selected={active.eligibility.ownerIsUSPerson} onChange={(v) => setEligibility("ownerIsUSPerson", v)}>I’m not sure</Choice></Question>
        <Question title="Has the LLC elected to be taxed as a corporation?"><Choice value="no" selected={active.eligibility.corporateElection} onChange={(v) => setEligibility("corporateElection", v)}>No</Choice><Choice value="yes" selected={active.eligibility.corporateElection} onChange={(v) => setEligibility("corporateElection", v)}>Yes</Choice><Choice value="unsure" selected={active.eligibility.corporateElection} onChange={(v) => setEligibility("corporateElection", v)}>I’m not sure</Choice></Question>
        {Object.values(active.eligibility).every(Boolean) && (eligible(active) ? <div className="notice success"><Icon name="check"/><span><b>This filing fits the MVP.</b> We’ll prepare a Form 5472 and pro forma Form 1120 draft for review.</span></div> : <div className="notice warning eligibility-warning"><span>!</span><div className="notice-content"><span><b>This version may not support your filing.</b> It currently supports foreign-owned, single-member U.S. LLCs treated as disregarded entities. Change your answers above if you selected something by mistake.</span><div className="notice-actions"><button type="button" className="notice-button" onClick={resetEligibility}>Change my answers</button><button type="button" className="notice-link" onClick={() => { setActive(null); setStep(0); }}>Save and return to filings</button></div></div></div>)}
      </>}

      {step === 2 && <><Kicker n="02" text="TAX YEAR"/><h1>Which year are you filing?</h1><p className="lead">This MVP currently supports calendar-year filings.</p><div className="form-card"><Field label="Tax year" required type="number" value={active.taxYear} onChange={(v) => update((f) => ({ ...f, taxYear: Number(v) }))}/><Question title="Does the filing cover January 1 through December 31?"><Choice value="yes" selected={active.calendarYear} onChange={(v) => update((f) => ({ ...f, calendarYear: v as YesNo }))}>Yes, calendar year</Choice><Choice value="no" selected={active.calendarYear} onChange={(v) => update((f) => ({ ...f, calendarYear: v as YesNo }))}>No, fiscal year</Choice></Question></div></>}

      {step === 3 && <><Kicker n="03" text="BUSINESS"/><h1>Tell us about the LLC.</h1><p className="lead">Use the legal details shown on the company’s IRS and formation records.</p><div className="form-card grid"><Field className="wide" label="Legal business name" required value={active.entity.legalName} onChange={(v) => setEntity("legalName", v)} placeholder="Acme Ventures LLC"/><Field label="EIN" required value={active.entity.ein} onChange={(v) => setEntity("ein", v)} placeholder="12-3456789"/><Field label="Date formed" required type="date" value={active.entity.formationDate} onChange={(v) => setEntity("formationDate", v)}/><SelectField label="State of formation" required value={active.entity.stateOfFormation} onChange={(v) => setEntity("stateOfFormation", v)} placeholder="Select a state" options={US_STATES.map(([code, name]) => [name, `${name} (${code})`] as const)}/><Field className="wide" label="Street address" required value={active.entity.address.line1} onChange={(v) => setAddress("entity", "line1", v)} placeholder="100 Main Street"/><Field className="wide" label="Suite or unit" value={active.entity.address.line2} onChange={(v) => setAddress("entity", "line2", v)} placeholder="Suite 200"/><Field label="City" required value={active.entity.address.city} onChange={(v) => setAddress("entity", "city", v)}/><SelectField label="State" required value={active.entity.address.region} onChange={(v) => setAddress("entity", "region", v)} placeholder="Select a state" options={US_STATES}/><Field label="ZIP code" required value={active.entity.address.postalCode} onChange={(v) => setAddress("entity", "postalCode", v)}/><Field className="wide" label="Principal business activity" value={active.entity.activity} onChange={(v) => setEntity("activity", v)} placeholder="Software consulting"/><Field className="wide" label="Principal product or service" value={active.entity.product} onChange={(v) => setEntity("product", v)} placeholder="Technology consulting services"/></div></>}

      {step === 4 && <><Kicker n="04" text="FOREIGN OWNER"/><h1>Who owns the company?</h1><p className="lead">Enter the owner’s full legal details. For this scenario, ownership is fixed at 100%.</p><div className="form-card grid"><Field className="wide" label="Full legal name" required value={active.owner.fullName} onChange={(v) => setOwner("fullName", v)} placeholder="Juan Pérez"/><div className="form-section-heading wide"><b>Owner’s address in their country of residence</b><span>Enter the owner’s current address outside the United States—not the LLC’s U.S. business address.</span></div><Field className="wide" label="Foreign street address" value={active.owner.address.line1} onChange={(v) => setAddress("owner", "line1", v)} placeholder="Street and building number in the owner’s country"/><Field label="City" value={active.owner.address.city} onChange={(v) => setAddress("owner", "city", v)}/><Field label="State / province / region" value={active.owner.address.region} onChange={(v) => setAddress("owner", "region", v)}/><Field label="Postal code" value={active.owner.address.postalCode} onChange={(v) => setAddress("owner", "postalCode", v)}/><Field label="Country of residence" required value={active.owner.address.country} onChange={(v) => setAddress("owner", "country", v)} placeholder="Spain"/><Field label="Country of citizenship" required value={active.owner.citizenship} onChange={(v) => setOwner("citizenship", v)}/><Field label="Country of tax residence" required value={active.owner.taxResidence} onChange={(v) => setOwner("taxResidence", v)}/><Field label="Foreign tax ID" value={active.owner.foreignTaxId} onChange={(v) => setOwner("foreignTaxId", v)} hint="Leave blank only if the owner does not have one."/><Field label="Ownership (%)" value={active.owner.ownershipPercentage} onChange={() => {}} hint="Fixed at 100% for this single-member LLC scenario."/></div></>}

      {step === 5 && <><Kicker n="05" text="RELATED PARTIES"/><h1>Did the LLC deal with anyone else related to the owner?</h1><p className="lead">Think of companies, family members, or other persons controlled by or connected to the owner.</p><Question title="Besides the owner, did the company transact with another related person or company?"><Choice value="no" selected={active.hasOtherRelatedParty} onChange={(v) => update((f) => ({ ...f, hasOtherRelatedParty: v as YesNo }))}>No</Choice><Choice value="yes" selected={active.hasOtherRelatedParty} onChange={(v) => update((f) => ({ ...f, hasOtherRelatedParty: v as YesNo }))}>Yes</Choice></Question>{active.hasOtherRelatedParty === "yes" && <div className="form-card grid"><Field className="wide" label="Related party name" required value={active.relatedParty.name} onChange={(v) => update((f) => ({ ...f, relatedParty: { ...f.relatedParty, name: v } }))}/><Field label="Relationship" value={active.relatedParty.relationship} onChange={(v) => update((f) => ({ ...f, relatedParty: { ...f.relatedParty, relationship: v } }))} placeholder="Owner-controlled company"/><Field label="Country" required value={active.relatedParty.country} onChange={(v) => update((f) => ({ ...f, relatedParty: { ...f.relatedParty, country: v } }))}/><Field label="Tax ID, if applicable" value={active.relatedParty.taxId} onChange={(v) => update((f) => ({ ...f, relatedParty: { ...f.relatedParty, taxId: v } }))}/></div>}</>}

      {step === 6 && <><Kicker n="06" text="TRANSACTIONS"/><h1>What moved between the company and related parties?</h1><p className="lead">Answer what happened economically. We’ll organize it for the forms.</p><div className="transaction-list">{(Object.keys(transactionLabels) as TransactionKey[]).map((key) => <TransactionQuestion key={key} txKey={key} filing={active} setTx={setTx}/>)}</div></>}

      {step === 7 && <><Kicker n="07" text="REVIEW"/><h1>Review your filing.</h1><p className="lead">We found {errors.length} item{errors.length === 1 ? "" : "s"} to check. Errors must be resolved before forms can be marked complete.</p><div className="review-layout"><div><ReviewCard title="Company" onEdit={() => go(3)}><h3>{active.entity.legalName || "Business name missing"}</h3><p>EIN: {active.entity.ein || "—"}<br/>{active.entity.stateOfFormation || "State missing"} · Tax year {active.taxYear}</p></ReviewCard><ReviewCard title="Foreign owner" onEdit={() => go(4)}><h3>{active.owner.fullName || "Owner name missing"}</h3><p>{active.owner.taxResidence || "Tax residence missing"}<br/>{active.owner.ownershipPercentage}% ownership</p></ReviewCard><ReviewCard title="Transactions" onEdit={() => go(6)}>{activeTransactions.length ? <div className="review-transactions">{activeTransactions.map((key) => <div key={key}><span>{transactionLabels[key]}</span><b>{formatMoney(active.transactions[key].amount)}</b></div>)}</div> : <p>No reportable transactions selected.</p>}</ReviewCard></div><aside className="checks"><h3>Filing checks</h3>{errors.length ? errors.map((item, i) => <button key={`${item.title}${i}`} onClick={() => go(item.step)} className={`check ${item.level}`}><span>{item.level === "error" ? "!" : item.level === "warning" ? "?" : "i"}</span><div><b>{item.title}</b><small>{item.message}</small></div></button>) : <div className="notice success"><Icon name="check"/><span>All required checks passed.</span></div>}</aside></div></>}

      {step === 8 && <><Kicker n="08" text="GENERATE"/><h1>Your draft forms are ready.</h1><p className="lead">Preview or download official IRS-form drafts generated entirely in your browser.</p>{blocking.length > 0 ? <div className="notice warning"><span>!</span><span><b>{blocking.length} required item{blocking.length === 1 ? "" : "s"} still need attention.</b> Return to Review before downloading a filing draft.</span></div> : <><div className="ready-grid"><FormReady name="Form 5472" detail="Official IRS template · 3 pages + transaction worksheet" onPreview={() => preview("5472")} onDownload={() => active && generate5472(active)}/><FormReady name="Pro Forma Form 1120" detail="Official IRS template · required first page" onPreview={() => preview("1120")} onDownload={() => active && generate1120(active)}/></div><div className="notice info"><Icon name="file"/><span><b>Drafts for professional review.</b> Form classification and line mapping may require tax judgment. This tool does not provide legal or tax advice.</span></div></>}{generating && <div className="generating">Preparing secure local preview…</div>}{previewUrl && <div className="pdf-preview"><div><h3>{previewName} preview</h3><button onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(""); }}>Close</button></div><iframe title={`${previewName} preview`} src={previewUrl}/></div>}</>}

      <div className="wizard-actions"><button className="secondary" onClick={() => step === 1 ? (setActive(null), setStep(0)) : go(step - 1)}>Back</button><div className="continue-area">{step === 1 && !eligible(active) && Object.values(active.eligibility).every(Boolean) && <small>Update your eligibility answers to continue.</small>}<button className="primary" disabled={step === 1 && !eligible(active)} onClick={() => step < 8 ? go(step + 1) : (setActive(null), setStep(0))}>{step === 7 ? "Generate forms" : step === 8 ? "Return to filings" : "Continue"}<Icon name="arrow"/></button></div></div>
    </section>
    <footer className="app-footer">Taxbridge · Information stays in this browser · Not legal or tax advice</footer>
    {showPrivacy && <PrivacyModal close={() => setShowPrivacy(false)} clear={() => { clearFilings(); setFilings([]); setActive(null); setStep(0); setShowPrivacy(false); }}/>} 
  </main>;
}

function Kicker({ n, text }: { n: string; text: string }) { return <div className="kicker"><span>{n}</span>{text}</div>; }

function TransactionQuestion({ txKey, filing, setTx }: { txKey: TransactionKey; filing: Filing; setTx: (key: TransactionKey, prop: string, value: string) => void }) {
  const tx = filing.transactions[txKey];
  const prompts: Record<TransactionKey, string> = {
    contribution: "Did the owner put money or property into the business?", distribution: "Did the business send money or property to the owner?", ownerLoan: "Did the owner lend money to the company?", companyLoan: "Did the company lend money to the owner?", servicesToCompany: "Did the owner or another related party provide services to the company?", servicesByCompany: "Did the company provide services to a related party?", rentPaid: "Did the company pay rent to a related party?", rentReceived: "Did a related party pay rent to the company?", royaltiesPaid: "Did the company pay royalties to a related party?", royaltiesReceived: "Did the company receive royalties from a related party?", interestPaid: "Did the company pay interest to a related party?", interestReceived: "Did the company receive interest from a related party?", purchases: "Did the company buy products, property, or assets from a related party?", sales: "Did the company sell products, property, or assets to a related party?", other: "Were there any other related-party transactions?",
  };
  return <div className={`transaction ${tx.answer === "yes" ? "open" : ""}`}><div className="transaction-head"><div><span>{transactionLabels[txKey]}</span><h3>{prompts[txKey]}</h3></div><div className="yes-no"><button className={tx.answer === "no" ? "active" : ""} onClick={() => setTx(txKey, "answer", "no")}>No</button><button className={tx.answer === "yes" ? "active" : ""} onClick={() => setTx(txKey, "answer", "yes")}>Yes</button></div></div>{tx.answer === "yes" && <div className="transaction-fields"><Field label="Total amount (USD)" required type="number" value={tx.amount} onChange={(v) => setTx(txKey, "amount", v)} placeholder="0"/><Field className="wide" label="Brief description" value={tx.description} onChange={(v) => setTx(txKey, "description", v)} placeholder="What happened?"/></div>}</div>;
}

function ReviewCard({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) { return <article className="review-card"><div className="review-card-head"><span>{title}</span><button onClick={onEdit}><Icon name="edit"/>Edit</button></div>{children}</article>; }
function FormReady({ name, detail, onPreview, onDownload }: { name: string; detail: string; onPreview: () => void; onDownload: () => void }) { return <article className="form-ready"><div className="paper"><span>IRS</span><b>{name.replace("Form ", "")}</b><i><Icon name="check"/></i></div><div><h3>{name}</h3><p>{detail}</p><div><button className="secondary" onClick={onPreview}>Preview</button><button className="primary small" onClick={onDownload}><Icon name="download"/>Download PDF</button></div></div></article>; }

function Landing({ filings, onStart, onResume, onDelete, onPrivacy, privacy, closePrivacy, onClear }: { filings: Filing[]; onStart: () => void; onResume: (f: Filing) => void; onDelete: (id: string) => void; onPrivacy: () => void; privacy: boolean; closePrivacy: () => void; onClear: () => void }) {
  return <main className="landing"><nav><div className="brand"><span className="brand-mark">TB</span><span>Taxbridge<small>5472 PREPARATION</small></span></div><button className="text-button" onClick={onPrivacy}><Icon name="lock"/>Your data stays local</button></nav><section className="hero"><div className="hero-copy"><div className="eyebrow"><span /> BUILT FOR FOREIGN-OWNED U.S. LLCs</div><h1>Foreign-owned LLC<br/>filing, made <em>clear.</em></h1><p>Prepare your Form 5472 and required pro forma Form 1120 through a guided, plain-English questionnaire.</p><button className="primary hero-button" onClick={onStart}>Start a filing <Icon name="arrow"/></button><small>No account required · Progress saves in your browser</small></div><div className="hero-card"><div className="card-top"><span>FILING OVERVIEW</span><i>2025</i></div><div className="mini-company"><span>MT</span><div><b>Miami Tech LLC</b><small>Foreign-owned U.S. DE</small></div><i><Icon name="check"/></i></div><div className="mini-section"><span>OWNER TRANSACTIONS</span><div><b>Capital contribution</b><strong>$45,000</strong></div><div><b>Owner distribution</b><strong>$12,000</strong></div></div><div className="mini-ready"><Icon name="file"/><div><b>2 forms ready</b><small>5472 + Pro Forma 1120</small></div><span>Ready</span></div></div></section><section className="benefits"><div><Icon name="check"/><span><b>Plain-English guidance</b><small>No IRS jargon required</small></span></div><div><Icon name="clock"/><span><b>Automatic checks</b><small>Catch missing information</small></span></div><div><Icon name="file"/><span><b>Official form drafts</b><small>PDFs ready for review</small></span></div><div><Icon name="lock"/><span><b>Private by design</b><small>Saved only in your browser</small></span></div></section>{filings.length > 0 && <section className="filings"><div className="section-title"><div><span>YOUR FILINGS</span><h2>Pick up where you left off.</h2></div><button className="primary small" onClick={onStart}><Icon name="plus"/>Start new filing</button></div><div className="filing-list">{filings.sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).map((f) => <article key={f.id}><div className="filing-year">{f.taxYear}</div><div><h3>{f.entity.legalName || "Untitled LLC"}</h3><p><span className={f.status}>{f.status === "draft" ? "In progress" : "Completed"}</span> Last edited {new Date(f.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p></div><button className="secondary" onClick={() => onResume(f)}>Continue <Icon name="arrow"/></button><button className="icon-button" aria-label="Delete filing" onClick={() => confirm("Delete this locally saved filing?") && onDelete(f.id)}><Icon name="trash"/></button></article>)}</div></section>}<section className="how"><span>HOW IT WORKS</span><h2>From questions to forms in four calm steps.</h2><div><article><b>01</b><h3>Check eligibility</h3><p>Confirm this focused version fits your LLC.</p></article><article><b>02</b><h3>Answer clearly</h3><p>Tell us about the business, owner, and money movements.</p></article><article><b>03</b><h3>Review checks</h3><p>Resolve missing details and review possible reportable items.</p></article><article><b>04</b><h3>Generate drafts</h3><p>Preview and download official-form PDFs.</p></article></div></section><footer><div className="brand"><span className="brand-mark">TB</span><span>Taxbridge</span></div><p>This tool does not provide legal or tax advice. Consult a qualified professional if you are unsure.</p><button onClick={onPrivacy}>Privacy & local data</button></footer>{privacy && <PrivacyModal close={closePrivacy} clear={onClear}/>}</main>;
}

function PrivacyModal({ close, clear }: { close: () => void; clear: () => void }) { return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Privacy and local data"><div className="modal"><button className="modal-close" onClick={close}>×</button><div className="modal-icon"><Icon name="lock"/></div><h2>Private by design</h2><p>Your filing data is stored in this browser’s local storage. This MVP has no account, application database, or server-side filing storage.</p><div className="notice info"><span>i</span><span>Browser extensions, device access, and future product changes can affect privacy. Avoid shared or public computers.</span></div><button className="danger" onClick={() => confirm("Permanently remove every locally saved filing from this browser?") && clear()}><Icon name="trash"/>Clear all filing data</button><button className="secondary full" onClick={close}>Done</button></div></div>; }
