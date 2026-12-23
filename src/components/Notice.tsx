import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

export default function Notice({ children, success = false }: { children: ReactNode; success?: boolean }) {
  const Icon = success ? CheckCircle2 : AlertCircle;
  return <div className={`notice${success ? " notice-success" : ""}`} role="status"><Icon size={17} />{children}</div>;
}
