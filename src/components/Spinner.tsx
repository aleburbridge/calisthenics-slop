export function Spinner({ label }: { label?: string }) {
  return (
    <span className="spinner" role={label ? 'status' : undefined} aria-hidden={!label || undefined}>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="loading-screen">
      <Spinner label={label} />
    </div>
  );
}
