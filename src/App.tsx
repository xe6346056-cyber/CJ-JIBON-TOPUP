import { useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import Brand from "./components/Brand";
import { useAuth } from "./lib/auth";
import AdminPage from "./pages/AdminPage";
import AuthPage from "./pages/AuthPage";
import CheckoutPage from "./pages/CheckoutPage";
import HomePage from "./pages/HomePage";
import OrdersPage from "./pages/OrdersPage";
import ProfilePage from "./pages/ProfilePage";

function Header() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  async function handleSignOut() {
    await signOut();
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <button className="mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`main-nav${menuOpen ? " nav-open" : ""}`}>
          <Link onClick={() => setMenuOpen(false)} className={location.pathname === "/" ? "nav-active" : ""} to="/">Top up</Link>
          <a onClick={() => setMenuOpen(false)} href="/#how-it-works">How it works</a>
          {user ? <>
            <Link onClick={() => setMenuOpen(false)} to="/orders">My orders</Link>
            <Link onClick={() => setMenuOpen(false)} to="/profile">Profile</Link>
            <button className="nav-signout" onClick={() => void handleSignOut()}>Sign out</button>
          </> : <Link className="nav-login" onClick={() => setMenuOpen(false)} to="/login">Log in <ArrowRight size={14} /></Link>}
        </nav>
      </div>
    </header>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="page-loading">Loading your account…</div>;
  return user ? <>{children}</> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

export default function App() {
  return <>
    <Header />
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage />} />
      <Route path="/checkout/:packageId" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/admin/*" element={<AdminPage />} />
      <Route path="*" element={<main className="empty-state"><h1>Page not found</h1><Link className="button button-primary" to="/">Back to top-up</Link></main>} />
    </Routes>
    <footer className="site-footer">
      <div className="footer-inner">
        <Brand />
        <p>Top up with confidence. Payments are manually verified by our team.</p>
        <Link to="/admin">Admin access</Link>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} CJ JIBON Gaming</span><span>Free Fire is a trademark of Garena.</span></div>
    </footer>
  </>;
}
