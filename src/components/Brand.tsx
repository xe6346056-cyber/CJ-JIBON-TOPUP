import { Link } from "react-router-dom";
import { Zap } from "lucide-react";

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="CJ JIBON Gaming home">
      <span className="brand-mark"><Zap size={19} fill="currentColor" /></span>
      <span className="brand-copy"><strong>CJ JIBON</strong><small>GAMING</small></span>
    </Link>
  );
}
