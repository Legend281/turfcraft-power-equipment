"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Send } from "lucide-react";

const INQUIRY_TOPICS = [
  "Find a Specific OEM Part",
  "New or Used Mower Availability / Freight Quote",
  "Commercial Fleet / Trade-In Valuation",
  "Order Status or Shipping Support",
  "General Dealership Question",
] as const;

export function ContactFormClient() {
  const searchParams = useSearchParams();
  const prefillBrand = searchParams.get("brand") ?? "";
  const prefillModel = searchParams.get("model") ?? "";
  const prefillPart = searchParams.get("part") ?? "";
  const prefillCondition = searchParams.get("condition") ?? "";

  const initialMessage = prefillPart
    ? `Hi TurfCraft team, I am looking for a ${
        prefillCondition === "used" ? "used OEM" : "new OEM"
      } ${prefillPart}${
        prefillBrand ? ` for my ${prefillBrand}` : ""
      }${prefillModel ? ` ${prefillModel}` : ""}. Please check availability and pricing.`
    : "";

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [topic, setTopic] = React.useState<string>(INQUIRY_TOPICS[0]);
  const [equipmentBrand, setEquipmentBrand] = React.useState(prefillBrand);
  const [modelOrMpn, setModelOrMpn] = React.useState(
    prefillModel || prefillPart
  );
  const [message, setMessage] = React.useState(initialMessage);
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedMsg, setSubmittedMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill in your name, email address, and message.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          topic,
          equipmentBrand: equipmentBrand.trim(),
          modelOrMpn: modelOrMpn.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as { ok: boolean; message: string };
      if (!data.ok) {
        setError(data.message);
        return;
      }
      setSubmittedMsg(data.message);
    } catch {
      setError("Unable to send inquiry right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedMsg) {
    return (
      <div className="bg-surface-container border border-primary/30 rounded-md p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-sm text-primary">
          <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h3 className="font-headline text-headline-sm text-on-surface">
            Inquiry Received
          </h3>
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          Thank you, <strong className="text-on-surface">{name}</strong>.{" "}
          {submittedMsg}
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmittedMsg(null);
            setMessage("");
            setModelOrMpn("");
          }}
          className="self-start px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
        >
          Send Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
      {error && (
        <div className="p-gutter-sm bg-error-container text-on-error-container rounded font-body text-body-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface uppercase">
            Full Name *
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface uppercase">
            Email Address *
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface uppercase">
            Phone Number (Optional)
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 (573) 555-0199"
            className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface uppercase">
            How Can We Help?
          </span>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
            {INQUIRY_TOPICS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs border-t border-outline-variant">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface-variant uppercase">
            Equipment Brand (Optional)
          </span>
          <input
            type="text"
            value={equipmentBrand}
            onChange={(e) => setEquipmentBrand(e.target.value)}
            placeholder="e.g. John Deere, Cub Cadet, Kohler"
            className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface-variant uppercase">
            Model # / Engine Spec / OEM Part #
          </span>
          <input
            type="text"
            value={modelOrMpn}
            onChange={(e) => setModelOrMpn(e.target.value)}
            placeholder="e.g. ZT1-54, KT735-3031, 918-04822B"
            className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-sm text-on-surface uppercase">
          Message / Parts Needed *
        </span>
        <textarea
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us the part, mower, engine spec, or shipping ZIP code you need help with..."
          className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
        <span className="font-body text-body-sm text-on-surface-variant">
          Tip: Include the model &amp; serial tag under your mower seat for the
          fastest parts lookup.
        </span>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-gutter-sm px-gutter-xl py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary active:scale-[0.97] disabled:opacity-60 transition-[transform,background-color]"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4" aria-hidden="true" />
          )}
          <span>Send to Parts Counter</span>
        </button>
      </div>
    </form>
  );
}
