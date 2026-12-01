"use client";

import { FormEvent, useState } from "react";
import { CloseIcon, ThumbDownIcon } from "@/components/icons";

const reasons = ["The answer was incorrect", "It did not answer my question", "The sources were not useful", "The answer was hard to understand", "Other"];

export function FeedbackModal({ messageId, onClose, onSubmitted }: { messageId: string; onClose: () => void; onSubmitted: () => void }) {
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messageId, rating: "down", reason, comment: comment.trim() || undefined }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Feedback could not be saved.");
      onSubmitted();
    } catch (caught) {
      setError((caught as Error).message);
      setSubmitting(false);
    }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose(); }}>
    <form className="feedback-modal" role="dialog" aria-modal="true" aria-labelledby="feedback-title" onSubmit={submit}>
      <header className="modal-header"><span className="modal-icon"><ThumbDownIcon size={21}/></span><div><span className="eyebrow">HELP US IMPROVE</span><h2 id="feedback-title">What could be better?</h2><p>Select one reason. A comment is optional.</p></div><button type="button" className="modal-close" onClick={onClose} disabled={submitting} aria-label="Close"><CloseIcon size={18}/></button></header>
      <div className="feedback-reasons">{reasons.map((item) => <label key={item}><input type="radio" name="reason" value={item} checked={reason === item} onChange={() => setReason(item)} required/><span>{item}</span></label>)}</div>
      <label className="feedback-comment">Optional comment<textarea rows={4} maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Tell us what you expected or what was missing…"/><small>{comment.length}/1000</small></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <footer className="modal-actions"><button type="button" className="button ghost" onClick={onClose} disabled={submitting}>Cancel</button><button className="primary-action" type="submit" disabled={!reason || submitting}>{submitting ? "Sending…" : "Submit feedback"}</button></footer>
    </form>
  </div>;
}
