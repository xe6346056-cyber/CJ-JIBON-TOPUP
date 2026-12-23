import { statusLabels, type OrderStatus } from "../lib/types";

export default function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`status-badge status-${status}`}>{statusLabels[status]}</span>;
}
