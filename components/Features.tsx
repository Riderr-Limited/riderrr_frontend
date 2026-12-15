// Every line here describes something that works in the app today. Check with the team before adding claims.
const features = [
  {
    title: "The fare before you book",
    description: "Riderr works out the price from the distance and shows it, with the time it should take, before you confirm.",
  },
  {
    title: "Riders near your pickup",
    description: "Your request goes to available riders close by, whether they ride independently or for a partner logistics company.",
  },
  {
    title: "Live tracking",
    description: "Follow your rider on the map from pickup to drop-off, with a status update at each stage.",
  },
  {
    title: "Call or message your rider",
    description: "Talk to your rider in the app about directions, landmarks or timing while the delivery is on.",
  },
  {
    title: "Pickup and drop-off codes",
    description: "The rider checks a code at each handover, so the package is collected from, and given to, the right person.",
  },
  {
    title: "Now or later",
    description: "Send right away, or schedule the pickup for any time from 30 minutes to 7 days ahead.",
  },
  {
    title: "Pay online or by transfer",
    description: "Pay by card, bank transfer, OPay or USSD on a secure checkout page, or transfer to a one-off account.",
  },
  {
    title: "Checked riders",
    description: "Independent riders verify their NIN with NIMC, take a selfie matched to it, check their plate number and add two guarantors.",
  },
  {
    title: "Send on WhatsApp",
    description: "No app to hand? Message us on WhatsApp with the pickup, drop-off and what you're sending, and we'll arrange it.",
  },
  {
    title: "Support when you need it",
    description: "Raise a ticket or chat with support in the app, call our support line, or email us.",
  },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-white py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="text-4xl font-bold tracking-[-0.02em] text-brand-ink">What you get with every delivery</h2>
          <p className="mt-4 text-lg leading-relaxed text-brand-ink-muted">
            Whether you send one package a month or run a busy shop, it all happens in the same app.
          </p>
        </div>

        <dl className="grid gap-x-10 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="border-t border-brand-hairline py-6">
              <dt className="font-semibold text-brand-ink">{f.title}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-brand-ink-muted">{f.description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
