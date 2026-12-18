"use client";

import { useEffect, useRef, useState } from "react";

// Summer priority-list pop-up. Opens once per visit, then leaves a small button
// in the corner so people can come back to it. Leads go through /api/contact.

const SERVICES = [
  "Luxury Private Swim Lessons",
  "Sibling Package",
  "Private Lifeguard Hire",
];
const OPEN_DELAY = 1400;
const SEEN_KEY = "luve-priority-seen";
const JOINED_KEY = "luve-priority-joined";

const EMPTY = { name: "", email: "", phone: "", zip: "", service: "", message: "" };
type Field = keyof typeof EMPTY;

// Storage throws in some private-browsing modes; the pop-up should still work.
function read(store: "localStorage" | "sessionStorage", key: string) {
  try { return window[store].getItem(key); } catch { return null; }
}
function write(store: "localStorage" | "sessionStorage", key: string) {
  try { window[store].setItem(key, "1"); } catch {}
}

const WAVE = "M0 30 Q150 0 300 30 Q450 60 600 30 Q750 0 900 30 Q1050 60 1200 30 L1200 60 L0 60 Z";

function Wave({ className }: { className: string }) {
  return (
    <div className={`pl-wave ${className}`} aria-hidden="true">
      {[0, 1].map((k) => (
        <svg key={k} viewBox="0 0 1200 60" preserveAspectRatio="none">
          <path d={WAVE} />
        </svg>
      ))}
    </div>
  );
}

export default function PriorityPopup({ blocked }: { blocked: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const blockedRef = useRef(blocked);
  const [open, setOpen] = useState(false);
  const [showTab, setShowTab] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "sending" | "joined" | "error">("idle");

  useEffect(() => { blockedRef.current = blocked; }, [blocked]);

  const show = () => {
    const d = dialogRef.current;
    if (!d || d.open) return;
    d.showModal();
    setOpen(true);
    write("sessionStorage", SEEN_KEY);
  };

  useEffect(() => {
    if (read("localStorage", JOINED_KEY)) return;
    const seen = read("sessionStorage", SEEN_KEY);
    const t = setTimeout(() => {
      // Never interrupt someone already filling in the lesson form.
      if (seen || blockedRef.current) setShowTab(true);
      else show();
    }, seen ? 0 : OPEN_DELAY);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = prev; };
  }, [open]);

  const set = (k: Field) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: "priority" }),
      });
      if (!res.ok) throw new Error();
      write("localStorage", JOINED_KEY);
      setForm(EMPTY);
      setStatus("joined");
      dialogRef.current?.scrollTo({ top: 0 });
    } catch {
      setStatus("error");
    }
  };

  const joined = status === "joined";

  return (
    <>
      {showTab && !open && !joined && !blocked && (
        <button type="button" className="pl-tab" onClick={show}>
          Join the Summer 2027 list
        </button>
      )}

      <dialog
        ref={dialogRef}
        className={`pl${joined ? " pl-joined" : ""}`}
        aria-labelledby="pl-title"
        onClose={() => { setOpen(false); setShowTab(true); }}
        onMouseDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      >
        <div className="pl-card">
          <button type="button" className="pl-close" aria-label="Close" onClick={() => dialogRef.current?.close()}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M2 2 L14 14 M14 2 L2 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>

          <div className="pl-sky">
            <div className="pl-sun" aria-hidden="true" />
            <h2 id="pl-title">{joined ? "You’re on the list." : "Summer 2027 starts here."}</h2>
            <p>{joined ? "Check your email for a confirmation." : "Confidence. Safety. Swimming."}</p>
            <Wave className="pl-wave-back" />
            <Wave className="pl-wave-front" />
          </div>

          <div className="pl-water">
            {joined ? (
              <div className="pl-done" role="status">
                <p>We&rsquo;ll reach out with early access before summer registration opens to everyone.</p>
                <button type="button" className="pl-submit" onClick={() => dialogRef.current?.close()}>
                  Back to the site
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <h3>Join our priority list</h3>
                <p className="pl-sub">Get early access to summer registration.</p>

                <div className="pl-grid">
                  <div className="pl-field pl-wide">
                    <input id="pl-name" required placeholder=" " autoComplete="name" value={form.name} onChange={set("name")} />
                    <label htmlFor="pl-name">Parent / guardian name *</label>
                  </div>
                  <div className="pl-field">
                    <input id="pl-email" required type="email" placeholder=" " autoComplete="email" value={form.email} onChange={set("email")} />
                    <label htmlFor="pl-email">Email address *</label>
                  </div>
                  <div className="pl-field">
                    <input id="pl-phone" required type="tel" placeholder=" " autoComplete="tel" pattern="[+]?[\d\s\-\(\)\.]{7,18}" title="Please enter a valid phone number" value={form.phone} onChange={set("phone")} />
                    <label htmlFor="pl-phone">Phone number *</label>
                  </div>
                  <div className="pl-field">
                    <input id="pl-zip" required inputMode="numeric" placeholder=" " autoComplete="postal-code" pattern="\d{5}" maxLength={5} title="Please enter a 5-digit ZIP code" value={form.zip} onChange={set("zip")} />
                    <label htmlFor="pl-zip">Service ZIP code *</label>
                  </div>
                  <div className="pl-field">
                    <select id="pl-service" required value={form.service} onChange={set("service")} data-filled={form.service !== ""}>
                      <option value="" disabled hidden />
                      {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <label htmlFor="pl-service">Interested service *</label>
                    <svg className="pl-chevron" viewBox="0 0 14 8" width="14" height="8" aria-hidden="true">
                      <path d="M1 1 L7 7 L13 1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="pl-details pl-wide">
                    <label htmlFor="pl-message">Additional details (optional)</label>
                    <textarea id="pl-message" rows={2} placeholder="Ages of swimmers, number of children, party date, location, or other information." value={form.message} onChange={set("message")} />
                  </div>
                </div>

                {status === "error" && (
                  <p className="pl-error" role="alert">
                    That didn&rsquo;t go through. Please try again, or email contact@luveswim.com.
                  </p>
                )}
                <button type="submit" className="pl-submit" disabled={status === "sending"}>
                  {status === "sending" ? "Sending…" : "Join the Priority List"}
                </button>
                <p className="pl-req">* Required fields</p>
              </form>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
