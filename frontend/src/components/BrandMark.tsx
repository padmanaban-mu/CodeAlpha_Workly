import worklyMark from '@/assets/workly-mark.svg';

interface BrandMarkProps {
  tone?: 'dark' | 'light';
  showTagline?: boolean;
}

export function BrandMark({ tone = 'dark', showTagline = false }: BrandMarkProps) {
  const titleColor = tone === 'light' ? 'text-surface' : 'text-brand-navy';
  const taglineColor = tone === 'light' ? 'text-brand-mint' : 'text-slate-text';

  return (
    <div className="flex items-center gap-3">
      <img src={worklyMark} alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
      <div className="leading-tight">
        <span className={`font-heading text-lg font-bold tracking-tight ${titleColor}`}>
          WORKLY
        </span>
        {showTagline ? (
          <p className={`text-xs font-medium ${taglineColor}`}>Better work. Together.</p>
        ) : null}
      </div>
    </div>
  );
}
