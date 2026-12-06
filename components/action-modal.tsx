"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { CalendarIcon, CarIcon, CheckIcon, CloseIcon, TicketIcon } from "@/components/icons";

export type ActionKind = "ticket" | "leave" | "cab";
type FormValues = Record<string, string>;
type Field = { name: string; label: string; type?: string; placeholder?: string; options?: string[]; wide?: boolean; optional?: boolean };

const actionConfig: Record<ActionKind, { title: string; description: string; submitLabel: string; doneTitle: string; doneText: string; icon: typeof TicketIcon; fields: Field[] }> = {
  ticket: {
    title: "Raise an HR or IT ticket", description: "The support team will reply by email.", submitLabel: "Submit ticket", icon: TicketIcon,
    doneTitle: "Ticket raised", doneText: "The support team has your ticket and will reply by email.",
    fields: [
      { name: "service", label: "Team", options: ["HR", "IT"] },
      { name: "urgency", label: "Urgency", options: ["Normal", "High — work is blocked", "Critical — safety or security"] },
      { name: "issueType", label: "Issue type", options: ["Access or permissions", "Payroll or benefits", "Device or software", "Workplace policy", "Other"], wide: true },
      { name: "summary", label: "Summary", placeholder: "One line, e.g. VPN won’t connect", wide: true },
      { name: "description", label: "Details", type: "textarea", placeholder: "What happened and what you’ve already tried", wide: true, optional: true },
    ],
  },
  leave: {
    title: "Apply for leave", description: "Your manager gets the request for approval.", submitLabel: "Submit request", icon: CalendarIcon,
    doneTitle: "Leave request sent", doneText: "Your manager has been asked to approve it. You’ll get an email when they do.",
    fields: [
      { name: "leaveType", label: "Leave type", options: ["Casual leave", "Sick leave", "Earned leave", "Bereavement leave", "Other"], wide: true },
      { name: "startDate", label: "From", type: "date" },
      { name: "endDate", label: "To", type: "date" },
      { name: "reason", label: "Reason", type: "textarea", placeholder: "A short note for your approver", wide: true, optional: true },
      { name: "handover", label: "Covering for you", placeholder: "Name of a colleague", wide: true, optional: true },
    ],
  },
  cab: {
    title: "Book a cab", description: "Office transport confirms your pickup by SMS.", submitLabel: "Book cab", icon: CarIcon,
    doneTitle: "Cab booked", doneText: "Transport will confirm the driver and vehicle by SMS before pickup.",
    fields: [
      { name: "tripType", label: "Trip", options: ["Office pickup", "Office drop", "Business travel"], wide: true },
      { name: "tripDate", label: "Date", type: "date" },
      { name: "pickupTime", label: "Pickup time", type: "time" },
      { name: "pickupLocation", label: "Pickup from", placeholder: "Building, landmark, or address", wide: true },
      { name: "dropLocation", label: "Drop at", placeholder: "Office or destination", wide: true },
      { name: "phone", label: "Phone", type: "tel", placeholder: "+91 98765 43210", wide: true },
    ],
  },
};

function displayValue(value: string) {
  if (!value) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(`${value}T00:00:00`));
  return value;
}

export function ActionModal({ kind, onClose, onComplete }: { kind: ActionKind; onClose: () => void; onComplete: (message: string) => void }) {
  const config = actionConfig[kind];
  const [values, setValues] = useState<FormValues>({});
  const [step, setStep] = useState<"details" | "submitting" | "done">("details");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const doneRef = useRef<HTMLButtonElement | null>(null);
  const Icon = config.icon;
  const invalidDateRange = useMemo(() => kind === "leave" && values.startDate && values.endDate && values.endDate < values.startDate, [kind, values]);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && step !== "submitting") finish(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => { if (step === "done") doneRef.current?.focus(); }, [step]);

  function update(name: string, value: string) { setValues((current) => ({ ...current, [name]: value })); }
  function finish() { if (step === "done") onComplete(`${config.doneTitle}. Reference ${reference}.`); else onClose(); }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (invalidDateRange) { setError("The end date must be on or after the start date."); return; }
    setError("");
    setStep("submitting");
    try {
      // Sent to the Power Automate flow when POWER_AUTOMATE_HR_IT_WEBHOOK_URL is set on the server.
      const response = await fetch("/api/actions/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ actionType: kind, confirmed: true, data: values }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The request couldn’t be sent. Try again.");
      setReference(String(result.reference || ""));
      setStep("done");
    } catch (caught) {
      setError((caught as Error).message);
      setStep("details");
    }
  }

  return <div className="modal-backdrop qa-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && step !== "submitting") finish(); }}>
    <section className={`qa-modal ${step === "done" ? "is-done" : ""}`} role="dialog" aria-modal="true" aria-labelledby="action-modal-title">
      {step === "done" ? <div className="qa-success" role="status">
        <span className="qa-success-icon"><CheckIcon size={26}/></span>
        <h2 id="action-modal-title">{config.doneTitle}</h2>
        <p>{config.doneText}</p>
        {reference && <div className="qa-reference"><span>Reference</span><strong>{reference}</strong></div>}
        <dl className="qa-summary">{config.fields.filter((field) => values[field.name]).map((field) => <div key={field.name}><dt>{field.label}</dt><dd>{displayValue(values[field.name])}</dd></div>)}</dl>
        <button ref={doneRef} type="button" className="qa-button is-primary is-block" onClick={finish}>Done</button>
      </div> : <form onSubmit={submit} noValidate={false}>
        <header className="qa-header">
          <span className="qa-icon" aria-hidden="true"><Icon size={18}/></span>
          <div><h2 id="action-modal-title">{config.title}</h2><p>{config.description}</p></div>
          <button type="button" className="qa-close" onClick={onClose} disabled={step === "submitting"} aria-label="Close"><CloseIcon size={16}/></button>
        </header>
        <fieldset className="qa-fields" disabled={step === "submitting"}>
          {config.fields.map((field) => {
            const id = `qa-${kind}-${field.name}`;
            return <div className={`qa-field ${field.wide ? "is-wide" : ""}`} key={field.name}>
              <label htmlFor={id}>{field.label}{field.optional && <span>Optional</span>}</label>
              {field.options ? <div className="qa-select"><select id={id} required value={values[field.name] || ""} onChange={(event) => update(field.name, event.target.value)}><option value="" disabled>Choose…</option>{field.options.map((option) => <option key={option}>{option}</option>)}</select></div>
                : field.type === "textarea" ? <textarea id={id} required={!field.optional} rows={3} value={values[field.name] || ""} placeholder={field.placeholder} onChange={(event) => update(field.name, event.target.value)}/>
                : <input id={id} required={!field.optional} type={field.type || "text"} value={values[field.name] || ""} placeholder={field.placeholder} min={field.type === "date" ? (field.name === "endDate" && values.startDate ? values.startDate : today) : undefined} onChange={(event) => update(field.name, event.target.value)}/>}
            </div>;
          })}
        </fieldset>
        {error && <p className="qa-error" role="alert">{error}</p>}
        <footer className="qa-footer">
          <button type="button" className="qa-button" onClick={onClose} disabled={step === "submitting"}>Cancel</button>
          <button type="submit" className="qa-button is-primary" disabled={step === "submitting"}>{step === "submitting" ? <><span className="qa-spinner" aria-hidden="true"/>Sending…</> : config.submitLabel}</button>
        </footer>
      </form>}
    </section>
  </div>;
}
