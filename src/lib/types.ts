export type Package = {
  id: string;
  name: string;
  diamonds: number;
  bonus_diamonds: number;
  price_bdt: number;
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
};

export type OrderStatus = "pending" | "processing" | "completed" | "rejected";
export type PaymentMethod = "bkash" | "rocket" | "nagad";

export type Order = {
  id: string;
  user_id: string;
  player_uid: string;
  package_name: string;
  diamonds: number;
  amount_bdt: number;
  payment_method: PaymentMethod;
  transaction_id: string;
  status: OrderStatus;
  created_at: string;
  profiles?: { full_name: string; email: string } | null;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  created_at: string;
};

export const paymentNumbers: Record<PaymentMethod, string> = {
  bkash: "01867899582",
  rocket: "01867899582",
  nagad: "01609815883",
};

export const paymentLabels: Record<PaymentMethod, string> = {
  bkash: "bKash",
  rocket: "Rocket",
  nagad: "Nagad",
};

export const statusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  processing: "Processing",
  completed: "Completed",
  rejected: "Rejected",
};

export function formatTaka(amount: number) {
  return `৳${Number(amount).toLocaleString("en-BD")}`;
}
