import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { ArrowRight, BadgeDollarSign, CircleUserRound, LayoutDashboard, LogOut, Package, RefreshCw, ShieldCheck, ShoppingBag, Users } from "lucide-react";
import Brand from "../components/Brand";
import Notice from "../components/Notice";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../lib/auth";
import { formatTaka, paymentLabels, type Order, type OrderStatus, type Package as PackageType, type Profile } from "../lib/types";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

function AdminLogin() {
  const { user, signIn, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(Boolean(user));

  useEffect(() => {
    if (!user || !supabase) { setChecking(false); return; }
    void supabase.rpc("is_admin").then(({ data, error: checkError }) => {
      if (checkError) setError(checkError.message);
      setAuthorized(Boolean(data));
      setChecking(false);
    });
  }, [user]);

  useEffect(() => {
    if (authorized) navigate("/admin/dashboard", { replace: true });
  }, [authorized, navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await signIn(email, password); }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }

  if (loading || checking) return <div className="page-loading">Checking admin access…</div>;
  if (user && authorized) return <Navigate to="/admin/dashboard" replace />;
  return <main className="auth-page admin-auth-page"><div className="auth-card">
    <div className="auth-brand"><Brand /></div><div className="auth-icon admin-icon"><ShieldCheck size={23} /></div>
    <span className="section-kicker">RESTRICTED AREA</span><h1>Admin sign in</h1><p className="auth-intro">Only accounts explicitly authorized in the database can access the admin panel.</p>
    {!isSupabaseConfigured && <Notice>Supabase is not configured.</Notice>}
    {user && !authorized && <Notice>This account is not authorized for admin access. Ask the database owner to add your account to the admin allow-list.</Notice>}
    {error && <Notice>{error}</Notice>}
    <form className="form-stack" onSubmit={(event) => void submit(event)}>
      <label>Email address<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
      <button className="button button-primary button-full" type="submit" disabled={!isSupabaseConfigured || busy}>{busy ? "Signing in…" : "Sign in securely"} <ArrowRight size={16} /></button>
    </form>
    <Link className="auth-back" to="/">Back to customer store</Link>
  </div></main>;
}

function AdminLayout({ children }: { children: React.ReactNode }) {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  async function logout() { await signOut(); navigate("/admin"); }
  return <div className="admin-shell"><aside className="admin-sidebar"><Brand /><span className="admin-nav-label">WORKSPACE</span>
    <nav><Link to="/admin/dashboard"><LayoutDashboard size={17} /> Dashboard</Link><Link to="/admin/orders"><ShoppingBag size={17} /> Orders</Link><Link to="/admin/packages"><Package size={17} /> Packages</Link><Link to="/admin/customers"><Users size={17} /> Customers</Link></nav>
    <div className="admin-sidebar-bottom"><span className="admin-user"><CircleUserRound size={17} /><span>{user?.email}</span></span><button onClick={() => void logout()}><LogOut size={16} /> Sign out</button><Link to="/" className="store-link">← View customer store</Link></div>
  </aside><section className="admin-main"><header className="admin-topbar"><div><span className="admin-live-dot" /> CJ JIBON ADMIN</div><span>Secure admin workspace</span></header>{children}</section></div>;
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!user || !supabase) { setAuthorized(false); return; }
    setAuthorized(null);
    void supabase.rpc("is_admin").then(({ data, error: checkError }) => {
      if (checkError) setError(checkError.message);
      setAuthorized(Boolean(data));
    });
  }, [user]);
  if (loading || authorized === null) return <div className="page-loading">Verifying administrator permissions…</div>;
  if (!user || !authorized) return <Navigate to="/admin" replace />;
  return <AdminLayout>{error && <Notice>{error}</Notice>}{children}</AdminLayout>;
}

function Dashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [packageCount, setPackageCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  async function load() {
    if (!supabase) { setLoading(false); return; }
    setError("");
    const [orderResult, customerResult, packageResult] = await Promise.all([
      supabase.from("orders").select("id,user_id,player_uid,package_name,diamonds,amount_bdt,payment_method,transaction_id,status,created_at,profiles(full_name,email)").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("diamond_packages").select("id", { count: "exact", head: true }).eq("is_active", true),
    ]);
    const failure = orderResult.error ?? customerResult.error ?? packageResult.error;
    if (failure) setError(failure.message);
    else { setOrders((orderResult.data ?? []) as unknown as Order[]); setCustomerCount(customerResult.count ?? 0); setPackageCount(packageResult.count ?? 0); }
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  const pending = orders.filter((order) => order.status === "pending").length;
  const completedRevenue = orders.filter((order) => order.status === "completed").reduce((sum, order) => sum + Number(order.amount_bdt), 0);
  return <div className="admin-content"><div className="admin-page-heading"><div><span className="section-kicker">OVERVIEW</span><h1>Dashboard</h1><p>Store activity and order verification at a glance.</p></div><button className="button button-outline" onClick={() => { setLoading(true); void load(); }}><RefreshCw size={15} /> Refresh</button></div>
    {error && <Notice>{error}</Notice>}
    <div className="stats-grid"><article className="stat-card"><span className="stat-icon stat-violet"><ShoppingBag size={19} /></span><span>All orders</span><strong>{orders.length}</strong></article><article className="stat-card"><span className="stat-icon stat-amber"><RefreshCw size={19} /></span><span>Pending review</span><strong>{pending}</strong></article><article className="stat-card"><span className="stat-icon stat-green"><BadgeDollarSign size={19} /></span><span>Verified revenue</span><strong>{formatTaka(completedRevenue)}</strong></article><article className="stat-card"><span className="stat-icon stat-blue"><Users size={19} /></span><span>Customers</span><strong>{customerCount}</strong></article><article className="stat-card"><span className="stat-icon stat-teal"><Package size={19} /></span><span>Active packages</span><strong>{packageCount}</strong></article></div>
    <div className="admin-table-card"><div className="table-heading"><div><h2>Recent orders</h2><p>Newest customer payment submissions</p></div><Link to="/admin/orders">View all <ArrowRight size={14} /></Link></div>{loading ? <div className="table-loading">Loading order data…</div> : orders.length === 0 ? <div className="table-empty">No customer orders have been submitted.</div> : <div className="table-scroll"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>UID</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th></tr></thead><tbody>{orders.slice(0, 6).map((order) => <tr key={order.id}><td>#{order.id.slice(0, 8).toUpperCase()}</td><td>{order.profiles?.full_name || order.profiles?.email || "Customer"}</td><td>{order.player_uid}</td><td>{formatTaka(order.amount_bdt)}</td><td><StatusBadge status={order.status} /></td><td>{new Date(order.created_at).toLocaleDateString("en-BD")}</td></tr>)}</tbody></table></div>}</div>
  </div>;
}

function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);
  async function load() {
    if (!supabase) { setLoading(false); return; }
    const { data, error: queryError } = await supabase.from("orders").select("id,user_id,player_uid,package_name,diamonds,amount_bdt,payment_method,transaction_id,status,created_at,profiles(full_name,email)").order("created_at", { ascending: false });
    if (queryError) setError(queryError.message);
    else setOrders((data ?? []) as unknown as Order[]);
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  async function updateStatus(order: Order, status: OrderStatus) {
    if (!supabase) return;
    setBusyId(order.id); setError("");
    const { error: updateError } = await supabase.from("orders").update({ status }).eq("id", order.id);
    if (updateError) setError(updateError.message);
    else setOrders((current) => current.map((entry) => entry.id === order.id ? { ...entry, status } : entry));
    setBusyId("");
  }
  const shown = filter === "all" ? orders : orders.filter((order) => order.status === filter);
  return <div className="admin-content"><div className="admin-page-heading"><div><span className="section-kicker">PAYMENT REVIEW</span><h1>Customer orders</h1><p>Verify payments manually before updating order status.</p></div></div>
    {error && <Notice>{error}</Notice>}
    <div className="filter-tabs">{["all", "pending", "processing", "completed", "rejected"].map((item) => <button key={item} className={filter === item ? "filter-active" : ""} onClick={() => setFilter(item)}>{item === "all" ? "All orders" : item[0].toUpperCase() + item.slice(1)}{item === "pending" && orders.filter((order) => order.status === "pending").length > 0 && <span>{orders.filter((order) => order.status === "pending").length}</span>}</button>)}</div>
    <div className="admin-table-card">{loading ? <div className="table-loading">Loading order data…</div> : shown.length === 0 ? <div className="table-empty">No orders in this view.</div> : <div className="table-scroll"><table><thead><tr><th>ORDER / CUSTOMER</th><th>PLAYER UID</th><th>PACKAGE</th><th>PAYMENT</th><th>TRANSACTION ID</th><th>AMOUNT</th><th>DATE & TIME</th><th>STATUS / ACTION</th></tr></thead><tbody>{shown.map((order) => <tr key={order.id}><td><strong>#{order.id.slice(0, 8).toUpperCase()}</strong><small className="table-subtext">{order.profiles?.full_name || "Customer"} · {order.profiles?.email || ""}</small></td><td>{order.player_uid}</td><td>{order.package_name}<small className="table-subtext">{order.diamonds.toLocaleString()} diamonds</small></td><td>{paymentLabels[order.payment_method]}</td><td className="transaction-cell">{order.transaction_id}</td><td>{formatTaka(order.amount_bdt)}</td><td>{new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "short", timeStyle: "short" })}</td><td><div className="admin-order-action"><StatusBadge status={order.status} /><select aria-label={`Update status for order ${order.id}`} disabled={busyId === order.id} value={order.status} onChange={(event) => void updateStatus(order, event.target.value as OrderStatus)}><option value="pending">Pending</option><option value="processing">Processing</option><option value="completed">Completed</option><option value="rejected">Rejected</option></select></div></td></tr>)}</tbody></table></div>}</div>
  </div>;
}

function AdminPackages() {
  const [packages, setPackages] = useState<PackageType[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<PackageType | null>(null);
  const [name, setName] = useState("");
  const [diamonds, setDiamonds] = useState("");
  const [bonus, setBonus] = useState("0");
  const [price, setPrice] = useState("");
  const [popular, setPopular] = useState(false);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  async function load() {
    if (!supabase) { setLoading(false); return; }
    const { data, error: queryError } = await supabase.from("diamond_packages").select("*").order("sort_order");
    if (queryError) setError(queryError.message); else setPackages(data ?? []);
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  function startEdit(item?: PackageType) {
    setEditorOpen(true);
    setEditing(item ?? null); setName(item?.name ?? ""); setDiamonds(String(item?.diamonds ?? "")); setBonus(String(item?.bonus_diamonds ?? 0)); setPrice(String(item?.price_bdt ?? "")); setPopular(item?.is_popular ?? false); setActive(item?.is_active ?? true);
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!supabase) return;
    setBusy(true); setError("");
    const values = { name: name.trim(), diamonds: Number(diamonds), bonus_diamonds: Number(bonus), price_bdt: Number(price), is_popular: popular, is_active: active };
    const result = editing ? await supabase.from("diamond_packages").update(values).eq("id", editing.id) : await supabase.from("diamond_packages").insert(values);
    if (result.error) setError(result.error.message);
    else { setEditorOpen(false); setEditing(null); await load(); }
    setBusy(false);
  }
  return <div className="admin-content"><div className="admin-page-heading"><div><span className="section-kicker">CATALOG</span><h1>Diamond packages</h1><p>Set current prices and choose which packages customers can order.</p></div><button className="button button-primary" onClick={() => startEdit()}>Add package <ArrowRight size={15} /></button></div>
    {error && <Notice>{error}</Notice>}
    {editorOpen ? <form onSubmit={(event) => void save(event)} className="package-editor"><div className="editor-heading"><h2>{editing ? "Edit package" : "New package"}</h2><button type="button" className="text-button" onClick={() => { setEditorOpen(false); setEditing(null); }}>Cancel</button></div><div className="editor-grid"><label>Package name<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 115 Diamonds" /></label><label>Diamonds<input required type="number" min="1" value={diamonds} onChange={(e) => setDiamonds(e.target.value)} /></label><label>Bonus diamonds<input type="number" min="0" value={bonus} onChange={(e) => setBonus(e.target.value)} /></label><label>Price (BDT)<input required type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} /></label></div><div className="editor-toggles"><label><input type="checkbox" checked={popular} onChange={(e) => setPopular(e.target.checked)} /> Mark as popular</label><label><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Available in store</label></div><button type="submit" className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save package"}</button></form> : null}
    <div className="admin-table-card">{loading ? <div className="table-loading">Loading package catalog…</div> : packages.length === 0 ? <div className="table-empty">No packages configured yet.</div> : <div className="table-scroll"><table><thead><tr><th>PACKAGE</th><th>DIAMONDS</th><th>PRICE</th><th>POPULAR</th><th>AVAILABILITY</th><th></th></tr></thead><tbody>{packages.map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.diamonds.toLocaleString()}{item.bonus_diamonds ? ` + ${item.bonus_diamonds} bonus` : ""}</td><td>{formatTaka(item.price_bdt)}</td><td>{item.is_popular ? "Popular" : "—"}</td><td><span className={`status-badge ${item.is_active ? "status-completed" : "status-rejected"}`}>{item.is_active ? "Active" : "Hidden"}</span></td><td><button className="table-action" onClick={() => startEdit(item)}>Edit</button></td></tr>)}</tbody></table></div>}</div>
  </div>;
}

function AdminCustomers() {
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    void supabase.from("profiles").select("*").order("created_at", { ascending: false }).then(({ data, error: queryError }) => {
      if (queryError) setError(queryError.message); else setCustomers(data ?? []);
      setLoading(false);
    });
  }, []);
  return <div className="admin-content"><div className="admin-page-heading"><div><span className="section-kicker">CUSTOMER DIRECTORY</span><h1>Customers</h1><p>Customer accounts and registration dates.</p></div></div>{error && <Notice>{error}</Notice>}<div className="admin-table-card">{loading ? <div className="table-loading">Loading customer accounts…</div> : customers.length === 0 ? <div className="table-empty">No customer accounts have registered yet.</div> : <div className="table-scroll"><table><thead><tr><th>CUSTOMER</th><th>EMAIL</th><th>PHONE</th><th>JOINED</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id}><td><strong>{customer.full_name || "Customer"}</strong></td><td>{customer.email}</td><td>{customer.phone || "—"}</td><td>{new Date(customer.created_at).toLocaleDateString("en-BD", { dateStyle: "medium" })}</td></tr>)}</tbody></table></div>}</div></div>;
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  if (!user || loading) return <Routes><Route path="*" element={<AdminLogin />} /></Routes>;
  return <Routes><Route path="*" element={<AdminGuard><Routes><Route path="dashboard" element={<Dashboard />} /><Route path="orders" element={<AdminOrders />} /><Route path="packages" element={<AdminPackages />} /><Route path="customers" element={<AdminCustomers />} /><Route path="*" element={<Navigate to="dashboard" replace />} /></Routes></AdminGuard>} /></Routes>;
}
