import { useMemo } from 'react';

interface EmptyStateProps {
  readonly resumeText?: string;
  readonly resumeFileName?: string;
  readonly jobDescription?: string;
}

export function EmptyState({ resumeText = '', resumeFileName = '', jobDescription = '' }: EmptyStateProps) {
  const hasResume = resumeText.length > 0;
  const hasJD = jobDescription.length > 0;
  const isReady = hasResume && hasJD;

  const resumeMetrics = useMemo(() => {
    if (!hasResume) return null;
    const words = resumeText.split(/\s+/).filter(Boolean);
    const sentences = resumeText.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const actionVerbs = countActionVerbs(resumeText);
    const readingTimeSec = Math.ceil(words.length / 3.5); // ~3.5 words/sec reading speed
    return {
      wordCount: words.length,
      charCount: resumeText.length,
      sentenceCount: sentences.length,
      actionVerbs,
      readingTime: readingTimeSec > 60 ? `${Math.floor(readingTimeSec / 60)}m ${readingTimeSec % 60}s` : `${readingTimeSec}s`,
    };
  }, [resumeText, hasResume]);

  const jdMetrics = useMemo(() => {
    if (!hasJD) return null;
    const words = jobDescription.split(/\s+/).filter(Boolean);
    return { wordCount: words.length };
  }, [jobDescription, hasJD]);

  // Readiness score 0-100
  const readiness = (hasResume ? 50 : 0) + (hasJD ? 50 : 0);
  const readinessLabel = isReady ? 'Ready' : hasResume || hasJD ? 'Partial' : 'Awaiting';

  return (
    <div className="flex-col w-full" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Readiness Gauge Card */}
      <div className={`glass-panel ${isReady ? 'emerald-bloom' : 'violet-bloom'}`} style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', position: 'relative' }}>
        <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '24px', width: '100%', textAlign: 'left', marginTop: 0 }}>
          {isReady ? 'Analysis Ready' : 'System Readiness'}
        </h3>
        
        <div style={{ position: 'relative', width: '160px', height: '160px', marginBottom: '24px' }}>
          <svg viewBox="0 0 36 36" style={{ display: 'block', margin: '0 auto', width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              style={{ fill: 'none', stroke: 'rgba(255, 255, 255, 0.05)', strokeWidth: '3.8' }}
            />
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              stroke={isReady ? 'var(--primary)' : 'var(--secondary)'}
              strokeDasharray={`${readiness}, 100`}
              style={{ fill: 'none', strokeWidth: '2.8', strokeLinecap: 'round', transition: 'stroke-dasharray 0.8s ease-out' }}
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '36px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)', letterSpacing: '-0.04em' }}>{readiness}</span>
            <span style={{ fontSize: '10px', color: isReady ? 'var(--primary)' : 'var(--secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600, marginTop: '2px' }}>{readinessLabel}</span>
          </div>
        </div>

        {/* Checklist */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-default)', border: `1px solid ${hasResume ? 'rgba(78, 222, 163, 0.2)' : 'var(--border-ghost)'}`, fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '14px', color: hasResume ? 'var(--primary)' : 'var(--text-muted)' }}>{hasResume ? 'check_circle' : 'radio_button_unchecked'}</span>
              Resume Document
            </span>
            <span style={{ fontFamily: 'var(--font-headline)', fontWeight: 700, fontSize: '11px', color: hasResume ? 'var(--primary)' : 'var(--text-muted)' }}>
              {hasResume ? resumeFileName || 'Uploaded' : 'Pending'}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-default)', border: `1px solid ${hasJD ? 'rgba(78, 222, 163, 0.2)' : 'var(--border-ghost)'}`, fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '14px', color: hasJD ? 'var(--primary)' : 'var(--text-muted)' }}>{hasJD ? 'check_circle' : 'radio_button_unchecked'}</span>
              Job Description
            </span>
            <span style={{ fontFamily: 'var(--font-headline)', fontWeight: 700, fontSize: '11px', color: hasJD ? 'var(--primary)' : 'var(--text-muted)' }}>
              {hasJD ? `${jdMetrics?.wordCount} words` : 'Pending'}
            </span>
          </div>
        </div>
      </div>

      {/* Live Metrics Cards Grid (2x2) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div className="glass-panel metric-card-live" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', aspectRatio: '1/1' }}>
          <span className="material-symbols-outlined" style={{ color: hasResume ? 'var(--primary)' : 'var(--text-muted)', fontSize: '24px' }}>sort_by_alpha</span>
          <div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-headline)', marginBottom: '4px' }}>
              {resumeMetrics ? formatCount(resumeMetrics.wordCount) : '—'}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Word Count</div>
          </div>
        </div>

        <div className="glass-panel metric-card-live" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', aspectRatio: '1/1' }}>
          <span className="material-symbols-outlined" style={{ color: resumeMetrics && resumeMetrics.actionVerbs > 5 ? 'var(--primary)' : 'var(--text-muted)', fontSize: '24px' }}>trending_up</span>
          <div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-headline)', marginBottom: '4px' }}>
              {resumeMetrics ? resumeMetrics.actionVerbs : '—'}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Impact Verbs</div>
          </div>
        </div>

        <div className="glass-panel metric-card-live" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', aspectRatio: '1/1' }}>
          <span className="material-symbols-outlined" style={{ color: resumeMetrics ? 'var(--secondary)' : 'var(--text-muted)', fontSize: '24px' }}>timer</span>
          <div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-headline)', marginBottom: '4px' }}>
              {resumeMetrics ? resumeMetrics.readingTime : '—'}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Read Time</div>
          </div>
        </div>

        <div className="glass-panel metric-card-live" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', aspectRatio: '1/1' }}>
          <span className="material-symbols-outlined" style={{ color: resumeMetrics ? 'var(--primary)' : 'var(--text-muted)', fontSize: '24px' }}>fact_check</span>
          <div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-headline)', marginBottom: '4px' }}>
              {resumeMetrics ? resumeMetrics.sentenceCount : '—'}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Statements</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

const ACTION_VERBS = new Set([
  'achieved', 'administered', 'analyzed', 'architected', 'automated',
  'built', 'collaborated', 'configured', 'created', 'decreased',
  'delivered', 'deployed', 'designed', 'developed', 'directed',
  'drove', 'eliminated', 'engineered', 'enhanced', 'established',
  'executed', 'expanded', 'generated', 'grew', 'implemented',
  'improved', 'increased', 'initiated', 'integrated', 'launched',
  'led', 'managed', 'mentored', 'migrated', 'modernized',
  'negotiated', 'optimized', 'orchestrated', 'oversaw', 'partnered',
  'pioneered', 'planned', 'produced', 'programmed', 'reduced',
  'refactored', 'resolved', 'revamped', 'scaled', 'shipped',
  'spearheaded', 'streamlined', 'strengthened', 'supervised', 'transformed',
]);

function countActionVerbs(text: string): number {
  const words = text.toLowerCase().split(/\s+/);
  const found = new Set<string>();
  for (const word of words) {
    const clean = word.replace(/[^a-z]/g, '');
    if (ACTION_VERBS.has(clean)) found.add(clean);
  }
  return found.size;
}
