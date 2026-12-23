import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import Brand from "../components/Brand";
import Notice from "../components/Notice";
import { useAuth } from "../lib/auth";
import { isSupabaseConfigured } from "../lib/supabase";

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signIn, signUp } = useAuth();
  const isRegister = location.pathname === "/register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      if (isRegister) {
        await signUp(name, email, password);
        setMessage("Account created. If email confirmation is enabled, check your inbox before logging in.");
        setSuccess(true);
      } else {
        await signIn(email, password);
        const destination = (location.state as { from?: string } | null)?.from ?? "/";
        navigate(destination);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <div className="auth-card">
      <div className="auth-brand"><Brand /></div>
      <div className="auth-icon"><ShieldCheck size={23} /></div>
      <span className="section-kicker">{isRegister ? "JOIN THE COMMUNITY" : "WELCOME BACK"}</span>
      <h1>{isRegister ? "Create your account" : "Log in to your account"}</h1>
      <p className="auth-intro">{isRegister ? "Save your order history and track every top-up." : "Continue to your CJ JIBON Gaming account."}</p>
      {!isSupabaseConfigured && <Notice>Authentication is unavailable until Supabase is configured.</Notice>}
      {message && <Notice success={success}>{message}</Notice>}
      <form className="form-stack" onSubmit={(event) => void submit(event)}>
        {isRegister && <label>Full name<input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" maxLength={100} /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
        <label>Password<input required type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>
        <button className="button button-primary button-full" type="submit" disabled={!isSupabaseConfigured || busy || success}>{busy ? "Please wait…" : isRegister ? "Create account" : "Log in"} <ArrowRight size={16} /></button>
      </form>
      <p className="auth-switch">{isRegister ? "Already have an account?" : "New to CJ JIBON?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link></p>
      <Link to="/" className="auth-back"><ArrowLeft size={14} /> Back to top-up</Link>
    </div>
  </main>;
}
