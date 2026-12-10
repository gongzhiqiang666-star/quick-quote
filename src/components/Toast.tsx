import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const toneStyles =
    toast.tone === 'success'
      ? 'border-emerald-700 bg-slate-900 text-white'
      : toast.tone === 'error'
        ? 'border-rose-600 bg-rose-950 text-white'
        : 'border-slate-700 bg-slate-900 text-white';

  const Icon =
    toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertCircle : Info;

  const iconColor =
    toast.tone === 'success'
      ? 'text-emerald-400'
      : toast.tone === 'error'
        ? 'text-rose-400'
        : 'text-amber-400';

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6">
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-xl sm:text-sm ${toneStyles}`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
        <span className="flex-1 leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
