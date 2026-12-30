const WingSvg = ({ className }) => (
  <svg viewBox="0 0 120 90" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M112 10C84 18 62 32 45 50c15-3 33-7 54-16-14 14-31 21-50 24 14 1 28-2 42-8-13 10-28 15-45 16 11 2 22 1 33-3-11 7-24 10-39 9-10-1-20-6-26-14 9-14 27-29 48-39C80 12 97 9 112 10Z" />
  </svg>
);

export const AuthBrandPanel = ({ eyebrow = "TRACE Angel X", title, subtitle }) => (
  <div className="relative mb-7">
    <WingSvg className="pointer-events-none absolute -right-4 -top-6 h-36 w-48 text-primary-400/15" />
    <span className="relative inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-100/90 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary-800">
      <WingSvg className="h-3.5 w-4.5 text-primary-600" />
      {eyebrow}
    </span>
    {title && <h1 className="relative mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>}
    {subtitle && <p className="relative mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-base">{subtitle}</p>}
  </div>
);
