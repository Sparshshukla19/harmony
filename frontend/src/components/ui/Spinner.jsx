export default function Spinner({ className = '', label = 'Loading' }) {
  return (
    <div className={`flex items-center justify-center py-10 ${className}`} role="status" aria-label={label}>
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/20 border-t-brand" />
    </div>
  );
}
