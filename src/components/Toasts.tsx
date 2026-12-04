import { Check, Sparkles, X } from "lucide-react";
import { toastStore, useStore } from "../app";

export default function Toasts() {
  const items = useStore(toastStore);
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind} ${t.leaving ? "leaving" : ""}`}>
          <span className="toast-icon">{t.kind === "error" ? <X /> : t.kind === "ai" ? <Sparkles /> : <Check />}</span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
