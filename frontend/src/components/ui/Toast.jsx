const STYLES = {
  info: 'bg-zinc-100 text-zinc-900',
  success: 'bg-brand text-black',
  error: 'bg-red-500 text-white',
};

export default function Toast({ items, onDismiss }) {
  return (
    <div className="pointer-events-none fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[80] flex flex-col items-center gap-2">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onDismiss(item.id)}
          role="status"
          className={`animate-slide-up pointer-events-auto max-w-md rounded-lg px-4 py-2.5 text-left text-sm font-medium shadow-lg ${
            STYLES[item.type] || STYLES.info
          }`}
        >
          {item.message}
        </button>
      ))}
    </div>
  );
}
