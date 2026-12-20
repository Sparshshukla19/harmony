import { useEffect } from 'react';
import { CloseIcon } from './Icons.jsx';

/** Bottom sheet on phones, centered dialog on larger screens. Sits above the YouTube player (z-70). */
export default function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="animate-slide-up max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-surface-raised p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:max-w-md sm:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1 text-muted hover:text-white" aria-label="Close">
            <CloseIcon size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
