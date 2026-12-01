export function Brand({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? 'brand brand--large' : 'brand'}>
      <svg className="brand__logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <rect width="32" height="32" rx="7" fill="currentColor" />
        <path d="M5 17l22-9-6 17-5-6-5 4 1-6z" fill="#fff" />
      </svg>
      <span className="brand__name">SkyLink</span>
    </span>
  );
}
