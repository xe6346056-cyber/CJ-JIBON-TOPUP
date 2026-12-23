import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Save, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import Notice from "../components/Notice";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";

export default function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase || !user) { setBusy(false); return; }
    void supabase.from("profiles").select("full_name,phone").eq("id", user.id).single().then(({ data, error: queryError }) => {
      if (queryError) setError(queryError.message);
      else { setName(data.full_name ?? ""); setPhone(data.phone ?? ""); }
      setBusy(false);
    });
  }, [user]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !user) return;
    setSaving(true); setMessage(""); setError("");
    const { error: saveError } = await supabase.from("profiles").update({ full_name: name.trim(), phone: phone.trim() || null }).eq("id", user.id);
    setSaving(false);
    if (saveError) setError(saveError.message);
    else setMessage("Your profile has been updated.");
  }

  return <main className="inner-page narrow-page">
    <Link to="/orders" className="back-link"><ArrowLeft size={15} /> Back to My orders</Link>
    <div className="page-title"><span className="section-kicker">YOUR ACCOUNT</span><h1>Profile settings</h1><p>Update your account information.</p></div>
    <section className="profile-card"><div className="profile-avatar"><UserRound size={23} /></div><div className="profile-email"><small>ACCOUNT EMAIL</small><strong>{user?.email}</strong></div>
      {busy ? <div className="skeleton-card order-skeleton" /> : <form onSubmit={(event) => void save(event)} className="form-stack">
        <label>Full name<input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Phone number <span className="optional-label">Optional</span><input type="tel" maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01XXXXXXXXX" /></label>
        {error && <Notice>{error}</Notice>}{message && <Notice success>{message}</Notice>}
        <button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save profile"} <Save size={15} /></button>
      </form>}
    </section>
  </main>;
}
