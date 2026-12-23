import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ClipboardList, PackageCheck } from "lucide-react";
import Notice from "../components/Notice";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../lib/auth";
import { formatTaka, paymentLabels, type Order } from "../lib/types";
import { supabase } from "../lib/supabase";

export default function OrdersPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !user) { setLoading(false); return; }
    void supabase.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).then(({ data, error: queryError }) => {
      if (queryError) setError(queryError.message);
      else setOrders(data ?? []);
      setLoading(false);
    });
  }, [user]);

  return <main className="inner-page">
    <div className="page-title page-title-row"><div><span className="section-kicker">YOUR ACCOUNT</span><h1>My orders</h1><p>View your top-ups and payment verification status.</p></div><Link to="/" className="button button-primary">Buy diamonds <ArrowRight size={15} /></Link></div>
    {searchParams.get("submitted") && <Notice success>Order submitted successfully. Save your order ID to follow its status.</Notice>}
    {error && <Notice>Could not load your orders: {error}</Notice>}
    {loading && <div className="order-list">{[1, 2].map((n) => <div className="skeleton-card order-skeleton" key={n} />)}</div>}
    {!loading && !error && orders.length === 0 && <div className="empty-state order-empty"><span className="empty-icon"><ClipboardList size={25} /></span><h2>No orders yet</h2><p>Your submitted orders will appear here with their verification status.</p><Link to="/" className="button button-primary">Browse packages <ArrowRight size={15} /></Link></div>}
    {!loading && orders.length > 0 && <div className="order-list">{orders.map((order) => <article className="order-card" key={order.id}>
      <div className="order-card-top"><div className="order-card-name"><span className="order-icon"><PackageCheck size={18} /></span><div><strong>{order.package_name}</strong><small>Order #{order.id.toUpperCase()}</small></div></div><StatusBadge status={order.status} /></div>
      <div className="order-details-grid"><div><small>Free Fire UID</small><strong>{order.player_uid}</strong></div><div><small>Amount</small><strong>{formatTaka(order.amount_bdt)}</strong></div><div><small>Payment</small><strong>{paymentLabels[order.payment_method]}</strong></div><div><small>Transaction ID</small><strong>{order.transaction_id}</strong></div><div><small>Date & time</small><strong>{new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short" })}</strong></div><div><small>Diamonds</small><strong>{order.diamonds.toLocaleString()}</strong></div></div>
    </article>)}</div>}
  </main>;
}
