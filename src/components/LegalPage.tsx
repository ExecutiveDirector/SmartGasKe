import Head from 'next/head';
import Link from 'next/link';
import { ShieldCheck, FileText, RefreshCcw, ArrowLeft } from 'lucide-react';

export type LegalKind = 'privacy' | 'terms' | 'refund';

const policies = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'Your trust matters. This notice explains how AquaGas collects, uses, shares and protects personal information when you visit our website, use our customer app, place an order or contact our team.',
    icon: ShieldCheck,
    sections: [
      ['1. Who we are and scope', 'AquaGas operates a digital platform for LPG products, delivery and related household goods in Kenya. This policy applies to aquagas.co.ke, the AquaGas customer application and related customer support interactions. “AquaGas”, “we”, “us” and “our” refer to the service operator. For privacy questions, contact info@aquagas.co.ke or call +254 710 820 666.'],
      ['2. Information we collect', 'Depending on how you use the service, we may collect your name, phone number, email address, account credentials, delivery address, approximate or precise device location when you grant permission, order and item details, payment status and transaction references, support messages and attachments, ratings, and device or app diagnostics. We do not ask for or intentionally store your M-PESA PIN, card security code or full payment credentials. Payment credentials are handled by the relevant payment provider.'],
      ['3. How we use information', 'We use information to create and secure accounts; show nearby outlets and delivery options; confirm, prepare, dispatch and track orders; process payments and refunds through payment partners; maintain wallet and order records; provide customer support; investigate complaints and suspected fraud; improve reliability and safety; send service notices; and meet legal, tax, accounting and regulatory obligations. Marketing messages are sent where permitted and you can opt out.'],
      ['4. Location and device permissions', 'Location is used to help identify nearby outlets, calculate delivery availability and support delivery. You can disable location permission in your device settings; some location-based features may then be unavailable. We may receive device, operating-system, app-version, crash and diagnostic information to maintain service security and reliability.'],
      ['5. Lawful basis and your choices', 'We process information where necessary to perform a requested service or contract, comply with a legal obligation, protect legitimate operational and safety interests, or on the basis of your consent where consent is required. You may withdraw consent for consent-based processing without affecting processing already lawfully carried out. You can manage optional device permissions and marketing preferences at any time.'],
      ['6. Sharing and service providers', 'We share only information reasonably needed with participating vendors, delivery riders, customer-support personnel, payment providers and technology providers that help operate hosting, communications, authentication, analytics, storage and error reporting. We may disclose information to regulators, law-enforcement bodies or other parties where required by law or necessary to protect people, rights or the service. We do not sell personal information. Vendors and riders receive only the information needed to fulfil the relevant order.'],
      ['7. Cross-border processing', 'Some service providers may process or store information outside Kenya. Where this occurs, AquaGas will take steps required by applicable Kenyan data-protection law for transfers, including assessing the destination and requiring appropriate safeguards where applicable.'],
      ['8. Retention and security', 'We keep information only for as long as reasonably necessary for the purposes described, including order fulfilment, customer support, dispute handling, fraud prevention and statutory record-keeping. Retention periods vary by record type and legal requirements. We use access controls and appropriate technical and organisational safeguards, but no online system can be guaranteed completely secure. Please protect your password and notify us promptly if you suspect unauthorised account access.'],
      ['9. Your data-protection rights', 'Subject to applicable law, you may request access to your personal data, correction of inaccurate or incomplete data, deletion where permitted, restriction or objection to certain processing, information about how data is used, and withdrawal of consent where processing relies on consent. You may also lodge a complaint with the Office of the Data Protection Commissioner in Kenya. We may need to verify your identity and explain where a legal retention duty limits a request.'],
      ['10. Children', 'The platform is intended for people able to enter a binding transaction under applicable law. A parent or guardian should contact us if they believe a child has supplied personal information without appropriate authority.'],
      ['11. Cookies and similar technologies', 'The website may use essential cookies or similar technologies for security, session management and core functionality, and optional analytics where enabled. You can control cookies through your browser settings; disabling essential cookies may affect site functionality.'],
      ['12. Changes and contact', 'We may update this policy to reflect service or legal changes. The latest version and effective date will appear on this page. For privacy requests or complaints, email info@aquagas.co.ke with “Privacy Request” in the subject line or call +254 710 820 666. Our contact location is Nairobi, Kenya.']
    ]
  },
  terms: {
    title: 'Terms of Service',
    intro: 'These terms explain the rules for using AquaGas. By creating an account, browsing, placing an order or using the customer app, you agree to these terms. Please read them before ordering.',
    icon: FileText,
    sections: [
      ['1. The AquaGas service', 'AquaGas provides a digital platform through which customers can discover participating outlets, order LPG cylinders, refills, accessories and related household goods, arrange delivery and contact support. Product supply may be fulfilled by participating vendors and delivery by assigned riders. The party responsible for a particular product or service will be identified in the order flow or customer communication where applicable.'],
      ['2. Eligibility and account security', 'You must be legally capable of entering a contract and provide accurate, current account and delivery details. Keep your password, one-time codes and device secure. You are responsible for activity through your account unless you promptly report suspected unauthorised use. We may verify details or suspend access where reasonably necessary to protect customers, vendors, riders or the platform.'],
      ['3. Orders, listings and availability', 'Product descriptions, images, prices, stock and delivery estimates are provided to help you decide and may change as vendors update their listings. An order request is not accepted until the platform or vendor confirms it. We may contact you about substitutions, unavailable items, address clarification or revised delivery arrangements. You may decline a proposed change.'],
      ['4. Prices, fees and payment', 'Prices and delivery fees are shown before you confirm checkout. Unless stated otherwise, amounts are in Kenya shillings (KES). Payment options may include M-PESA or other payment methods displayed at checkout and may be processed by an authorised payment partner. Follow the provider’s secure payment prompts; never share your PIN or one-time password with a rider, vendor or AquaGas representative. An order is not treated as paid merely because a payment prompt was initiated.'],
      ['5. Delivery and customer responsibilities', 'Provide a complete address, reachable phone number and safe access instructions. Delivery estimates are not guarantees and may be affected by traffic, weather, stock, access restrictions or events outside reasonable control. An authorised recipient should be available to receive the order. Do not ask a rider to perform unsafe handling, installation or work outside the agreed delivery service.'],
      ['6. LPG and product safety', 'Use LPG cylinders, regulators, hoses and appliances only in accordance with supplier instructions and applicable safety guidance. Do not tamper with seals, valves or cylinders. If you suspect a leak or unsafe product, keep away from ignition sources, ventilate if safe, avoid operating electrical switches, and contact emergency services or a qualified gas professional. Report product concerns to AquaGas promptly.'],
      ['7. Cancellations, returns and refunds', 'Cancellation eligibility depends on order status and whether preparation or dispatch has begun. Where an order can no longer be cancelled in-app, contact support immediately. Refund eligibility, assessment, payment method and allocation are governed by the Refund Policy at /refund. Nothing in these terms removes rights that cannot lawfully be excluded under Kenyan consumer-protection law.'],
      ['8. Vendors, riders and platform conduct', 'You agree to use the platform lawfully and respectfully, provide truthful information, not misuse promotions or payment flows, and not interfere with platform security. Participating vendors and riders must comply with applicable law and platform standards. AquaGas may investigate reported misconduct and take proportionate action.'],
      ['9. Intellectual property and acceptable use', 'AquaGas names, logos, software, designs and platform content are protected by applicable intellectual-property laws. You may use the platform for personal, lawful shopping and service purposes. You must not copy, reverse engineer, scrape, disrupt or misuse the platform except where applicable law permits.'],
      ['10. Service availability and liability', 'We work to keep the platform available and accurate but do not promise uninterrupted access or error-free listings. To the extent permitted by law, AquaGas is not liable for indirect or consequential loss arising from events beyond reasonable control. Nothing in these terms excludes liability for fraud, wilful misconduct, death or personal injury caused by negligence, or any consumer right or liability that cannot lawfully be excluded or limited.'],
      ['11. Suspension and termination', 'We may restrict or suspend an account where necessary to investigate fraud, protect safety, comply with law, address misuse or enforce these terms. Where reasonably possible, we will explain the reason and provide a way to contact support. You may stop using the service and request account closure, subject to lawful retention of transaction and compliance records.'],
      ['12. Privacy, changes and governing law', 'Our Privacy Policy explains personal-data handling. We may update these terms by publishing a revised version with a new effective date; material changes will be communicated where reasonably appropriate. These terms are governed by the laws of Kenya, and disputes are subject to the jurisdiction of Kenyan courts, without limiting mandatory consumer rights.'],
      ['13. Contact', 'Questions or complaints: info@aquagas.co.ke, +254 710 820 666, Nairobi, Kenya.']
    ]
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    intro: 'We want every AquaGas order to arrive as agreed. This policy explains when you can cancel, when a refund may be due, how we assess issues and how money is returned.',
    icon: RefreshCcw,
    sections: [
      ['1. Our commitment', 'Refund requests are reviewed fairly, using the order record, payment confirmation, delivery status and information supplied by the customer, vendor and rider. This policy applies to LPG products, refills, accessories, household goods and delivery services ordered through AquaGas. It does not reduce rights available under Kenyan consumer-protection law.'],
      ['2. When to contact us', 'Contact us as soon as possible if an order is not delivered, arrives incomplete, contains the wrong item, is damaged, appears unsafe, or a payment was taken but the order was not completed. Include your order number, the phone number used at checkout, a short explanation and any useful photos or payment confirmation. Do not delay reporting an LPG safety concern.'],
      ['3. Cancellation before dispatch', 'You may request cancellation while an order is still pending or confirmed and has not been dispatched or otherwise committed for fulfilment. We will check the live order status and confirm whether cancellation is possible. Once preparation or dispatch has materially begun, cancellation may not be possible; contact support and we will assess the circumstances and any applicable consumer rights.'],
      ['4. Eligible refund situations', 'A refund may be appropriate where payment succeeded but the order was not accepted or delivered; an order was cancelled and the customer is entitled to repayment; an item was not supplied; the wrong or materially different item was supplied; an item arrived damaged or defective; a delivery service paid for was not provided; or a duplicate/incorrect charge is verified. Each case is assessed on its facts and applicable law.'],
      ['5. Product returns and safety', 'For a wrong, damaged, defective or unsafe item, contact support before returning it so we can give safe handling instructions. Do not transport, open, repair or tamper with a suspected leaking or unsafe LPG cylinder. Unused goods may be inspected or collected where appropriate. For hygiene, safety or regulatory reasons, some opened, used, customised or perishable goods may not be returnable unless faulty, unsafe, misdescribed or otherwise covered by law. Statutory rights remain unaffected.'],
      ['6. Delivery fees', 'Where the delivery service was not provided or the failure was attributable to the fulfilment process, the delivery fee may be refundable. If the product was supplied but a delivery-fee adjustment is due, we assess the delivery component separately from the product amount. A delivery-fee refund is not automatically due where a customer-provided address or availability issue prevented a properly attempted delivery; the facts and applicable law will be considered.'],
      ['7. How refund amounts are calculated', 'Refunds are assessed by component rather than treating every order as one undifferentiated amount. Product-related refunds are allocated against the relevant vendor product earnings. Delivery-fee refunds are allocated against rider earnings only to the extent the rider has not earned that entitlement. Goodwill adjustments that are not attributable to a vendor or rider are borne by AquaGas. The allocation must reconcile exactly to the approved refund amount and is recorded for audit.'],
      ['8. How money is returned', 'Where possible, approved refunds are sent to the original payment method or payment account used for the order, subject to the payment provider’s process and applicable law. We may offer an AquaGas wallet credit only where appropriate and with your informed agreement; you are not required to accept wallet credit instead of a cash refund where the law requires repayment. Payment-provider or bank processing times can vary, and we will share the available reference once the refund is processed.'],
      ['9. Review and timing', 'We acknowledge requests through our support channels and may ask for information needed to verify the order, payment or reported issue. We aim to investigate promptly and keep you informed. We do not promise a fixed number of days for every case because checks and payment-provider settlement times vary; this does not limit any statutory deadline or remedy.'],
      ['10. Refunds already paid and duplicate prevention', 'If a refund has already been paid outside the AquaGas platform, our finance team may record that completed payment against the order using its amount, reason and external payment receipt/reference. Recording an already-paid refund is a reconciliation and audit action only: it does not initiate another M-PESA payment or create a second wallet credit. A payment reference cannot be reused for a conflicting refund, and completed refunds are not eligible for payment retry.'],
      ['11. Non-refundable situations', 'A refund may not be due where an order was correctly supplied and delivered as described, a customer changes their mind after fulfilment where no legal return right applies, or a failed delivery resulted from inaccurate or inaccessible customer-provided details after reasonable contact and attempted delivery. This section is always subject to statutory consumer rights and the facts of the case.'],
      ['12. How to request a refund', 'Email info@aquagas.co.ke or call/WhatsApp +254 710 820 666. Include “Refund Request”, your order number, payment reference (if available), amount in dispute, the reason and supporting evidence. You can also raise a request through Help & Support in the customer app. Keep your original payment confirmation until the matter is resolved.'],
      ['13. Escalation and complaints', 'If you disagree with the outcome, reply to the support case and ask for a review by the AquaGas customer-care or finance team. You may also pursue remedies available through the relevant Kenyan consumer-protection or regulatory channels.'],
      ['14. Policy updates', 'We may update this policy as our services or legal obligations change. The version and effective date shown on this page apply to new requests, while applicable law governs existing rights.']
    ]
  }
} as const;

export default function LegalPage({ kind }: { kind: LegalKind }) {
  const policy = policies[kind];
  const Icon = policy.icon;
  return (
    <>
      <Head>
        <title>{policy.title} | AquaGas Kenya</title>
        <meta name="description" content={policy.intro} />
        <meta name="robots" content="index,follow" />
      </Head>
      <div className="min-h-screen bg-slate-50 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-900">
            <ArrowLeft size={16} /> Back to AquaGas
          </Link>
          <header className="mb-8 rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-7 text-white shadow-xl sm:p-10">
            <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300"><Icon size={25} /></div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">AquaGas Kenya · Customer information</p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{policy.title}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">{policy.intro}</p>
            <p className="mt-5 text-xs text-slate-400">Effective date: 26 December 2026 · Last reviewed: 26 December 2026</p>
          </header>
          <div className="mb-7 flex flex-wrap gap-2 text-sm">
            <Link className={kind === 'privacy' ? 'rounded-full bg-emerald-700 px-4 py-2 font-semibold text-white' : 'rounded-full bg-white px-4 py-2 font-semibold text-slate-600 ring-1 ring-slate-200'} href="/privacy">Privacy</Link>
            <Link className={kind === 'terms' ? 'rounded-full bg-emerald-700 px-4 py-2 font-semibold text-white' : 'rounded-full bg-white px-4 py-2 font-semibold text-slate-600 ring-1 ring-slate-200'} href="/terms">Terms</Link>
            <Link className={kind === 'refund' ? 'rounded-full bg-emerald-700 px-4 py-2 font-semibold text-white' : 'rounded-full bg-white px-4 py-2 font-semibold text-slate-600 ring-1 ring-slate-200'} href="/refund">Refunds</Link>
          </div>
          <main className="space-y-5">
            {policy.sections.map(([heading, body]) => (
              <section key={heading} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
                <h2 className="text-lg font-bold text-slate-900">{heading}</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{body}</p>
              </section>
            ))}
          </main>
          <footer className="mt-8 rounded-2xl bg-emerald-50 p-6 text-sm leading-6 text-emerald-950">
            <strong>Need help?</strong> Contact AquaGas at <a className="font-semibold underline" href="mailto:info@aquagas.co.ke">info@aquagas.co.ke</a> or <a className="font-semibold underline" href="tel:+254710820666">+254 710 820 666</a>. Nairobi, Kenya.
          </footer>
        </div>
      </div>
    </>
  );
}
