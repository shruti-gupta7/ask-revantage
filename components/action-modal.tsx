"use client";

import { FormEvent, useMemo, useState } from "react";
import { CalendarIcon, CarIcon, CheckIcon, CloseIcon, TicketIcon } from "@/components/icons";

export type ActionKind = "ticket" | "leave" | "cab";
type FormValues = Record<string, string>;
type Field = { name: string; label: string; type?: string; placeholder?: string; options?: string[]; help?: string };

const actionConfig: Record<ActionKind, { title: string; description: string; submitLabel: string; icon: typeof TicketIcon; fields: Field[] }> = {
  ticket: {
    title: "Create an HR or IT ticket", description: "Collect the details needed by the support team.", submitLabel: "Confirm and create ticket", icon: TicketIcon,
    fields: [
      { name: "service", label: "Support team", options: ["HR", "IT"] },
      { name: "issueType", label: "Issue type", options: ["Access or permissions", "Payroll or benefits", "Device or software", "Workplace policy", "Other"] },
      { name: "summary", label: "Short summary", placeholder: "Describe the issue in one line" },
      { name: "description", label: "Details", type: "textarea", placeholder: "What happened, what did you expect, and what have you tried?" },
      { name: "urgency", label: "Urgency", options: ["Normal", "High — work is blocked", "Critical — safety or security"] },
    ],
  },
  leave: {
    title: "Apply for leave", description: "Prepare a leave request for review and approval.", submitLabel: "Confirm and submit leave request", icon: CalendarIcon,
    fields: [
      { name: "leaveType", label: "Leave type", options: ["Casual leave", "Sick leave", "Earned leave", "Bereavement leave", "Other"] },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "endDate", label: "End date", type: "date" },
      { name: "reason", label: "Reason", type: "textarea", placeholder: "Add a brief reason for your approver" },
      { name: "handover", label: "Handover contact or note", placeholder: "Who will cover urgent work?" },
    ],
  },
  cab: {
    title: "Book a cab", description: "Prepare an office transport request.", submitLabel: "Confirm and submit cab booking", icon: CarIcon,
    fields: [
      { name: "tripType", label: "Trip type", options: ["Office pickup", "Office drop", "Business travel"] },
      { name: "tripDate", label: "Travel date", type: "date" },
      { name: "pickupTime", label: "Pickup time", type: "time" },
      { name: "pickupLocation", label: "Pickup location", placeholder: "Building, landmark, or full address" },
      { name: "dropLocation", label: "Drop location", placeholder: "Office or destination" },
      { name: "phone", label: "Contact number", type: "tel", placeholder: "+91 …" },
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
  const [step, setStep] = useState<"details" | "confirm" | "submitting">("details");
  const [error, setError] = useState("");
  const Icon = config.icon;
  const invalidDateRange = useMemo(() => kind === "leave" && values.startDate && values.endDate && values.endDate < values.startDate, [kind, values]);

  function update(name: string, value: string) { setValues((current) => ({ ...current, [name]: value })); }
  function review(event: FormEvent) { event.preventDefault(); if (invalidDateRange) { setError("End date must be on or after the start date."); return; } setError(""); setStep("confirm"); }

  async function submit() {
    setStep("submitting");
    setError("");
    try {
      const response = await fetch("/api/actions/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ actionType: kind, confirmed: true, data: values }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The request could not be submitted.");
      const mode = result.simulated ? "Prototype request saved safely" : "Request submitted";
      onComplete(`${mode}. Reference: ${result.reference}.`);
    } catch (caught) {
      setError((caught as Error).message);
      setStep("confirm");
    }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && step !== "submitting") onClose(); }}>
    <section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="action-modal-title">
      <header className="modal-header"><span className="modal-icon"><Icon size={22}/></span><div><span className="eyebrow">QUICK ACTION</span><h2 id="action-modal-title">{config.title}</h2><p>{config.description}</p></div><button type="button" className="modal-close" onClick={onClose} disabled={step === "submitting"} aria-label="Close"><CloseIcon size={18}/></button></header>
      {step === "details" ? <form onSubmit={review}>
        <div className="action-fields">{config.fields.map((field) => <label className={`action-field ${field.type === "textarea" ? "is-wide" : ""}`} key={field.name}>{field.label}
          {field.options ? <select required value={values[field.name] || ""} onChange={(event) => update(field.name, event.target.value)}><option value="" disabled>Select an option</option>{field.options.map((option) => <option key={option}>{option}</option>)}</select> : field.type === "textarea" ? <textarea required rows={4} value={values[field.name] || ""} placeholder={field.placeholder} onChange={(event) => update(field.name, event.target.value)}/> : <input required type={field.type || "text"} value={values[field.name] || ""} placeholder={field.placeholder} min={field.type === "date" ? new Date().toISOString().slice(0, 10) : undefined} onChange={(event) => update(field.name, event.target.value)}/>} {field.help && <small>{field.help}</small>}
        </label>)}</div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="modal-actions"><button type="button" className="button ghost" onClick={onClose}>Cancel</button><button className="primary-action" type="submit">Review request</button></footer>
      </form> : <div className="confirmation-step">
        <div className="confirmation-callout"><CheckIcon size={18}/><div><strong>Review before submitting</strong><p>Nothing is sent until you select the confirmation button below.</p></div></div>
        <dl className="confirmation-list">{config.fields.map((field) => <div key={field.name}><dt>{field.label}</dt><dd>{displayValue(values[field.name])}</dd></div>)}</dl>
        <p className="integration-note">When a Power Automate webhook is configured, this request is sent server-to-server. Otherwise the app returns a clearly labelled prototype reference without contacting an external service.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="modal-actions"><button type="button" className="button ghost" disabled={step === "submitting"} onClick={() => setStep("details")}>Back</button><button className="primary-action" type="button" disabled={step === "submitting"} onClick={() => void submit()}>{step === "submitting" ? "Submitting…" : config.submitLabel}</button></footer>
      </div>}
    </section>
  </div>;
}
