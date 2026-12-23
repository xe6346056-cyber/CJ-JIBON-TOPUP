import { useEffect, useState } from "react";
import { ArrowDown, ArrowRight, Check, Clock3, Headphones, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import Notice from "../components/Notice";
import { useAuth } from "../lib/auth";
import { formatTaka, type Package } from "../lib/types";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

function DiamondCard({ item, index }: { item: Package; index: number }) {
  return <article className={`package-card${item.is_popular ? " package-popular" : ""}`} style={{ animationDelay: `${index * 55}ms` }}>
    {item.is_popular && <span className="popular-ribbon"><Sparkles size={12} /> Popular</span>}
    <div className="package-art"><img src="/diamond.svg" alt="" /><span className="package-diamond-count">{item.diamonds.toLocaleString()}<small> DIAMONDS</small></span></div>
    <div className="package-info">
      <h3>{item.name}</h3>
      {item.bonus_diamonds > 0 ? <p className="package-bonus">+{item.bonus_diamonds} bonus diamonds</p> : <p className="package-bonus">Instant order submission</p>}
      <div className="package-buy"><strong>{formatTaka(item.price_bdt)}</strong><Link to={`/checkout/${item.id}`} className="button button-small">Buy now <ArrowRight size={15} /></Link></div>
    </div>
  </article>;
}

export default function HomePage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    if (!supabase) return;
    void supabase.from("diamond_packages").select("*").eq("is_active", true).order("sort_order").then(({ data, error: queryError }) => {
      if (queryError) setError(queryError.message);
      else setPackages(data ?? []);
      setLoading(false);
    });
  }, []);

  return <main>
    <section className="hero">
      <div className="hero-orb hero-orb-one" /><div className="hero-orb hero-orb-two" />
      <div className="hero-inner">
        <div className="hero-content">
          <div className="eyebrow"><span className="live-dot" /> FREE FIRE DIAMONDS, SIMPLIFIED</div>
          <h1>Power up your<br /><span>Free Fire</span> game.</h1>
          <p>Diamonds made simple. Choose your package, pay with bKash, Rocket or Nagad, and track your order every step of the way.</p>
          <div className="hero-actions"><a className="button button-primary" href="#packages">Explore packages <ArrowDown size={16} /></a><Link className="hero-secondary" to={user ? "/orders" : "/register"}>{user ? "Track your orders" : "Create an account"} <ArrowRight size={15} /></Link></div>
          <div className="hero-trust"><span><ShieldCheck size={16} /> Secure checkout</span><span><Clock3 size={16} /> Manual payment review</span></div>
        </div>
        <div className="hero-visual">
          <div className="hero-art-frame">
            <img className="ff-art" src="https://static.wikia.nocookie.net/freefire/images/b/b3/Alok_Render.png" alt="Free Fire character artwork" onError={(event) => {
              const image = event.currentTarget;
              if (!image.dataset.fallback) {
                image.dataset.fallback = "true";
                image.src = "https://upload.wikimedia.org/wikipedia/en/6/6b/Garena_Free_Fire_logo.png";
              } else {
                image.remove();
              }
            }} />
            <div className="hero-art-overlay" />
            <div className="hero-game-label"><span>FREE FIRE</span><small>DIAMOND TOP-UP</small></div>
            <div className="float-diamond float-diamond-one"><img src="/diamond.svg" alt="" /></div>
            <div className="float-diamond float-diamond-two"><img src="/diamond.svg" alt="" /></div>
            <div className="hero-art-caption"><span className="hero-caption-icon"><Sparkles size={17} /></span><span><strong>Level up your play</strong><small>Fast, safe, and easy</small></span></div>
          </div>
        </div>
      </div>
    </section>

    <section className="assurance-strip">
      <div><ShieldCheck size={19} /><span><strong>Safe & secure</strong><small>Your account stays yours</small></span></div>
      <div><Clock3 size={19} /><span><strong>Order tracking</strong><small>Status updates in your account</small></span></div>
      <div><Headphones size={19} /><span><strong>Order support</strong><small>Check your account for updates</small></span></div>
      <div><Check size={19} /><span><strong>Manual verification</strong><small>No fake auto-confirmations</small></span></div>
    </section>

    <section id="packages" className="packages-section">
      <div className="section-heading">
        <div><span className="section-kicker">PICK YOUR POWER</span><h2>Diamond packages</h2><p>Choose the right top-up for your next match.</p></div>
        <span className="secure-label"><ShieldCheck size={15} /> Secure payments</span>
      </div>
      {!isSupabaseConfigured && <Notice>Store is being set up. Supabase configuration is required before orders can be placed.</Notice>}
      {error && <Notice>Could not load packages: {error}</Notice>}
      {loading && <div className="loading-grid">{[1, 2, 3].map((n) => <div className="skeleton-card" key={n} />)}</div>}
      {!loading && packages.length > 0 && <div className="packages-grid">{packages.map((item, index) => <DiamondCard key={item.id} item={item} index={index} />)}</div>}
      {!loading && isSupabaseConfigured && !error && packages.length === 0 && <div className="empty-state compact"><h3>Packages are being prepared</h3><p>Please check back soon or contact our support team.</p></div>}
    </section>

    <section id="how-it-works" className="how-section">
      <div className="how-heading"><span className="section-kicker">SIMPLE AND TRANSPARENT</span><h2>Three steps. That's it.</h2><p>From selecting your diamonds to tracking your order.</p></div>
      <div className="steps-grid">
        {[["01", "Choose a package", "Pick the diamond amount that fits your game."], ["02", "Pay & submit", "Send payment to our number, then enter your transaction ID. Never share your PIN or OTP."], ["03", "Track your order", "We manually verify each payment. Follow the status in My Orders."]].map(([number, title, copy]) => <article className="step-card" key={number}><span className="step-number">{number}</span><div className="step-line" /><h3>{title}</h3><p>{copy}</p></article>)}
      </div>
    </section>
  </main>;
}
