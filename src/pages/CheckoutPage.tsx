import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Copy, ShieldCheck } from "lucide-react";
import Notice from "../components/Notice";
import { useAuth } from "../lib/auth";
import { formatTaka, paymentLabels, paymentNumbers, type Package, type PaymentMethod } from "../lib/types";
import { supabase } from "../lib/supabase";

export default function CheckoutPage() {
  const { packageId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [item, setItem] = useState<Package | null>(null);
  const [uid, setUid] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("bkash");
  const [transactionId, setTransactionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !packageId) { setLoading(false); return; }
    void supabase.from("diamond_packages").select("*").eq("id", packageId).eq("is_active", true).maybeSingle().then(({ data, error: queryError }) => {
      if (queryError) setError(queryError.message);
      setItem(data);
      setLoading(false);
    });
  }, [packageId]);

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(paymentNumbers[method]);
    } catch {
      setError("Could not copy the payment number. Please copy it manually.");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !item || !user) return;
    setBusy(true);
    setError("");
    const { data, error: orderError } = await supabase.rpc("place_order", {
      p_package_id: item.id,
      p_player_uid: uid.trim(),
      p_payment_method: method,
      p_transaction_id: transactionId.trim(),
    });
    setBusy(false);
    if (orderError) { setError(orderError.message); return; }
    navigate(`/orders?submitted=${encodeURIComponent(String(data))}`);
  }

  return <main className="inner-page checkout-page">
    <Link to="/" className="back-link"><ArrowLeft size={15} /> Back to packages</Link>
    <div className="page-title"><span className="section-kicker">SECURE CHECKOUT</span><h1>Complete your top-up</h1><p>Enter your Free Fire player UID and payment details.</p></div>
    {loading && <div className="skeleton-card checkout-skeleton" />}
    {!loading && !item && <div className="empty-state"><h2>Package unavailable</h2><p>This package may have been removed or is temporarily inactive.</p><Link to="/" className="button button-primary">Choose another package</Link></div>}
    {item && <div className="checkout-layout">
      <form onSubmit={(event) => void submit(event)} className="checkout-form">
        <section className="checkout-panel"><div className="panel-title"><span className="panel-step">1</span><div><h2>Player details</h2><p>Double-check your UID before submitting.</p></div></div>
          <label>Free Fire player UID<input required inputMode="numeric" pattern="[0-9]{6,15}" maxLength={15} minLength={6} value={uid} onChange={(event) => setUid(event.target.value)} placeholder="Enter your numeric UID" /><small>Find your UID in your in-game profile. Do not enter your password.</small></label>
        </section>
        <section className="checkout-panel"><div className="panel-title"><span className="panel-step">2</span><div><h2>Payment method</h2><p>Send the exact amount, then submit your transaction ID.</p></div></div>
          <div className="payment-options">{(["bkash", "rocket", "nagad"] as PaymentMethod[]).map((option) => <button type="button" className={`payment-option payment-${option}${method === option ? " payment-selected" : ""}`} key={option} onClick={() => setMethod(option)}><span className="payment-dot" /><span><strong>{paymentLabels[option]}</strong><small>Send Money</small></span></button>)}</div>
          <div className="payment-instructions"><div><span>Send payment to</span><strong>{paymentNumbers[method]}</strong></div><button type="button" className="copy-button" onClick={() => void copyNumber()} aria-label="Copy payment number"><Copy size={16} /> Copy</button></div>
          <p className="payment-warning"><ShieldCheck size={15} /> We will manually verify your payment. Never share your PIN or OTP.</p>
          <label>Transaction ID<input required value={transactionId} onChange={(event) => setTransactionId(event.target.value)} placeholder="Enter the transaction ID from your payment receipt" maxLength={100} /><small>Submit the transaction ID only after completing the Send Money payment.</small></label>
        </section>
        {error && <Notice>{error}</Notice>}
        <button className="button button-primary button-full" type="submit" disabled={busy || !supabase}>{busy ? "Submitting order…" : "Submit order"} <ArrowRight size={16} /></button>
        <p className="checkout-consent">Submitting means you have completed payment to the number above. Orders stay pending until a team member verifies the payment.</p>
      </form>
      <aside className="order-summary"><span className="section-kicker">ORDER SUMMARY</span><div className="summary-package"><img src="/diamond.svg" alt="" /><span><strong>{item.name}</strong><small>{item.diamonds.toLocaleString()} diamonds{item.bonus_diamonds ? ` + ${item.bonus_diamonds} bonus` : ""}</small></span></div><div className="summary-divider" /><div className="summary-total"><span>Total to pay</span><strong>{formatTaka(item.price_bdt)}</strong></div><div className="summary-security"><ShieldCheck size={16} /><span>Secure order submission<br /><small>Payments manually verified by admin</small></span></div></aside>
    </div>}
  </main>;
}
