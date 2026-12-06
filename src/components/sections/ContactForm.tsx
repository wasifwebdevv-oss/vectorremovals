"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";
import { getAttribution } from "@/lib/attribution";
import { trackEvent } from "@/lib/tracking";

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Callback Request");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          topic,
          message,
          attribution: getAttribution(),
        }),
      });

      const data = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error || "Unable to send your message.");
        setSubmitting(false);
        return;
      }

      trackEvent("contact_submit", { topic });
      setSent(true);
      setSubmitting(false);
    } catch {
      setError("Network error. Please call or WhatsApp us directly.");
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h3 className="mt-3 font-heading text-xl font-bold text-slate-900">
          Message Received — We Will Call You Shortly
        </h3>
        <p className="mt-1.5 text-sm text-slate-600">
          Thank you, {name}. Our UK move team aims to respond within 2 hours
          during operating hours (7am – 9pm).
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card space-y-4"
    >
      <h3 className="font-heading text-xl font-bold text-brand-purple">
        Request a Callback or Ask a Question
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Your Name *
          </label>
          <Input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Phone Number *
          </label>
          <Input
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="07700 900123"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Email Address
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Optional"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Topic
          </label>
          <Select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="Callback Request">Request a Callback</option>
            <option value="House Removal">House Removal (2–4+ Bed)</option>
            <option value="Studio / 1-Bed Flat">Studio / 1-Bed Flat Move</option>
            <option value="Packing & Dismantling">Full Packing & Dismantling</option>
            <option value="Long Distance / Specialist">Long Distance & Heavy Items</option>
            <option value="Commercial / Office">Office & Pre-Move Clearance</option>
          </Select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
          Message
        </label>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us your moving date, postcodes, or question…"
        />
      </div>

      {error && (
        <p className="text-sm font-medium text-red-600" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Sending…</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            <span>Send Message</span>
          </>
        )}
      </Button>
    </form>
  );
}
