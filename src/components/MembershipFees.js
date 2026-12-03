import { useState } from 'react';
import membershipQr from '../assets/images/alumni-membership-qr.png';

const upiId = 'sjmarsg@okhdfcbank';
const gpayPaymentUrl = `gpay://upi/pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('Johnson Mar')}&cu=INR&tn=${encodeURIComponent('Santhome Alumni Association Membership')}`;

export default function MembershipFees() {
  const [copied, setCopied] = useState(false);

  async function copyUpiId() {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="membership-fees" aria-labelledby="membership-fees-heading">
      <div className="membership-fees-heading">
        <p className="section-kicker">KEEP THE SANTHOME FAMILY STRONG</p>
        <h2 id="membership-fees-heading">Alumni membership</h2>
        <p>Choose the membership option that works for you. Recent pass-outs can join free for their first three years.</p>
      </div>
      <div className="membership-fees-content">
        <div className="membership-fee-options">
          <article className="membership-fee-card membership-fee-featured">
            <span className="membership-fee-label">LIFE MEMBERSHIP</span>
            <strong>₹5,000</strong>
            <p>Membership term: 15 years</p>
          </article>
          <article className="membership-fee-card">
            <span className="membership-fee-label">ANNUAL MEMBERSHIP</span>
            <strong>₹1,000</strong>
            <p>Renew each year</p>
          </article>
          <article className="membership-fee-card membership-fee-student">
            <span className="membership-fee-label">RECENT PASS-OUTS</span>
            <strong>Free</strong>
            <p>For the first three years</p>
          </article>
        </div>
        <div className="membership-payment">
          <div className="membership-payment-copy">
            <img className="membership-qr" src={membershipQr} alt="Alumni membership payment QR code" />
            <div className="membership-upi-row">
              <div><span>UPI ID</span><strong>{upiId}</strong></div>
              <button type="button" onClick={copyUpiId}>{copied ? 'Copied' : 'Copy UPI ID'}</button>
            </div>
            <a className="membership-pay-now" href={gpayPaymentUrl}>Pay now <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </div>
    </section>
  );
}
