"use client";

import { FaPhoneAlt, FaWhatsapp, FaEnvelope, FaHeadset, FaMapMarkerAlt } from "react-icons/fa";
import {
  COMPANY_ADDRESS,
  COMPANY_NAME,
  CONTACT_EMAIL,
  CONTACT_PHONES,
  SUPPORT_PHONE,
  WHATSAPP_DELIVERY,
  WHATSAPP_DELIVERY_URL,
} from "@/lib/site";
import { API_BASE } from "@/lib/app/api";
import { useState } from "react";

export default function ContactUs() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus("");

    try {
      const res = await fetch(
        `${API_BASE}/contact`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...formData, subject: "contact" }),
        },
      );

      if (res.ok) {
        setStatus("success");
        setFormData({ name: "", email: "", message: "" });
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    } finally {
      setLoading(false);
    }
  };
  return (
    <section
      id="contact"
      className="relative w-full overflow-hidden bg-white text-brand-ink"
    >
      <div className="relative z-10 container mx-auto px-6 md:px-12 lg:px-20 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-start">
          {/* Left Content */}
          <div className="space-y-6">
            <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.02em] text-brand-ink">
              Contact us
            </h2>

            <p className="text-brand-ink-muted text-lg max-w-xl">
              Questions about a delivery, joining as a rider or partner, or
              connecting your shop to our API? Reach out and we&apos;ll help.
            </p>

            {/* Quick Contact Options */}
            <div className="space-y-3 pt-4">
              <a
                href={WHATSAPP_DELIVERY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-5 bg-white border border-brand-hairline rounded-xl hover:shadow-soft transition-shadow duration-300"
              >
                <div className="w-11 h-11 shrink-0 rounded-lg bg-brand-canvas-soft text-brand-primary ring-1 ring-brand-hairline flex items-center justify-center text-base">
                  <FaWhatsapp />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink">Send a delivery on WhatsApp</p>
                  <p className="text-sm text-brand-ink-muted">{WHATSAPP_DELIVERY.display}</p>
                </div>
              </a>

              <a
                href={`tel:${SUPPORT_PHONE.tel}`}
                className="flex items-center gap-4 p-5 bg-white border border-brand-hairline rounded-xl hover:shadow-soft transition-shadow duration-300"
              >
                <div className="w-11 h-11 shrink-0 rounded-lg bg-brand-canvas-soft text-brand-primary ring-1 ring-brand-hairline flex items-center justify-center text-base">
                  <FaHeadset />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink">Customer support</p>
                  <p className="text-sm text-brand-ink-muted">{SUPPORT_PHONE.display}</p>
                </div>
              </a>

              <div className="flex items-center gap-4 p-5 bg-white border border-brand-hairline rounded-xl">
                <div className="w-11 h-11 shrink-0 rounded-lg bg-brand-canvas-soft text-brand-primary ring-1 ring-brand-hairline flex items-center justify-center text-base">
                  <FaPhoneAlt />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink">Call us</p>
                  <p className="text-sm text-brand-ink-muted">
                    {CONTACT_PHONES.map((p, i) => (
                      <span key={p.tel}>
                        {i > 0 && " · "}
                        <a href={`tel:${p.tel}`} className="hover:text-brand-primary">
                          {p.display}
                        </a>
                      </span>
                    ))}
                  </p>
                </div>
              </div>

              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex items-center gap-4 p-5 bg-white border border-brand-hairline rounded-xl hover:shadow-soft transition-shadow duration-300"
              >
                <div className="w-11 h-11 shrink-0 rounded-lg bg-brand-canvas-soft text-brand-primary ring-1 ring-brand-hairline flex items-center justify-center text-base">
                  <FaEnvelope />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink">Email</p>
                  <p className="text-sm text-brand-ink-muted">{CONTACT_EMAIL}</p>
                </div>
              </a>

              <div className="flex items-center gap-4 p-5 bg-white border border-brand-hairline rounded-xl">
                <div className="w-11 h-11 shrink-0 rounded-lg bg-brand-canvas-soft text-brand-primary ring-1 ring-brand-hairline flex items-center justify-center text-base">
                  <FaMapMarkerAlt />
                </div>
                <div>
                  <p className="font-semibold text-brand-ink">Company</p>
                  <p className="text-sm text-brand-ink-muted">
                    {COMPANY_NAME}, {COMPANY_ADDRESS}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="bg-brand-canvas-soft rounded-xl border border-brand-hairline p-8 lg:p-10">
            <h3 className="text-xl font-bold mb-7 text-brand-ink">
              Send us a message
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-brand-ink-secondary mb-2">
                  Full name
                </label>
                <input
                  type="text"
                  placeholder="Your name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                  className="w-full px-4 py-3 bg-white border border-brand-hairline rounded focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-brand-ink-secondary mb-2">
                  Email address
                </label>
                <input
                  type="email"
                  placeholder="youremail@example.com"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                  className="w-full px-4 py-3 bg-white border border-brand-hairline rounded focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-brand-ink-secondary mb-2">
                  Message
                </label>
                <textarea
                  rows={5}
                  placeholder="Tell us how we can help..."
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  required
                  className="w-full px-4 py-3 bg-white border border-brand-hairline rounded focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary transition-all resize-none"
                />
              </div>

              {status === "success" && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-center text-sm">
                  Thanks, your message has been sent. We&apos;ll reply by email.
                </div>
              )}
              {status === "error" && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-center text-sm">
                  Your message didn&apos;t send. Please try again, or email contact@riderr.ng.
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-brand-primary text-white font-semibold rounded-full hover:bg-brand-primary-active transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Sending..." : "Send message"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
