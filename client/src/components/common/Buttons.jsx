import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

const base = "t inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold min-h-11 disabled:opacity-60 disabled:cursor-not-allowed";
const styles = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 shadow-sm",
  secondary: "bg-white text-brand-700 border border-brand-700 hover:bg-lavender",
  danger: "bg-white text-red-800 border border-red-800 hover:bg-red-50",
};

function make(variant) {
  return function Button({ to, loading = false, children, className = "", disabled, type = "button", ...rest }) {
    const cls = `${base} ${styles[variant]} ${className}`;
    if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
    return (
      <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  };
}

export const PrimaryButton = make("primary");
export const SecondaryButton = make("secondary");
export const DangerButton = make("danger");
