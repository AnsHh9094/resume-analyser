import type { AnalysisResult } from '../types';
import type { AnalysisHistoryEntry } from '../hooks/useAnalysisHistory';

interface JobMatcherPageProps {
  readonly result: AnalysisResult | null;
  readonly onStartAnalysis: () => void;
  readonly history: readonly AnalysisHistoryEntry[];
}

export function JobMatcherPage({ result, onStartAnalysis, history }: JobMatcherPageProps) {
  if (!result) {
    return (
      <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div>
          <h2 className="panel-heading" style={{ margin: '0 0 8px 0', fontSize: '24px' }}>Job Match Intelligence</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
            Compare your resume against job descriptions and track improvements across multiple analyses.
          </p>
        </div>
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', maxWidth: '600px', margin: '40px auto' }}>
          <span className="material-symbols-outlined text-secondary" style={{ fontSize: '48px', marginBottom: '16px' }}>target</span>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>No Analysis Data</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.6 }}>
            Complete a resume analysis first to see match intelligence, skill alignment, and comparison data.
          </p>
          <button className="btn btn-primary" onClick={onStartAnalysis}>
            Start Analysis
          </button>
        </div>
      </div>
    );
  }

  const { matchScore, metrics, matchedKeywords, missingKeywords, skillsGap, strengths, weaknesses } = result;
  const skillsData = skillsGap || [];

  return (
    <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2 className="panel-heading" style={{ margin: '0 0 8px 0', fontSize: '24px' }}>Job Match Intelligence</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
          Deep analysis of your resume-to-job alignment with skill radar and keyword coverage metrics.
        </p>
      </div>

      {/* Main Score + Keyword Coverage Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        
        {/* Match Score Card */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '20px', width: '100%', textAlign: 'left', margin: '0 0 20px 0' }}>Overall Match</h3>
          <div style={{ position: 'relative', width: '140px', height: '140px', marginBottom: '20px' }}>
            <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
              <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="3" />
              <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray={`${matchScore}, 100`} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(78, 222, 163, 0.3))', transition: 'stroke-dasharray 1s ease-out' }} />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '34px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)', lineHeight: 1 }}>{matchScore}<span style={{ fontSize: '16px', color: 'var(--text-muted)' }}>%</span></span>
            </div>
          </div>
          {/* Sub-metrics */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[
              { label: 'Impact', value: metrics.impact, color: 'var(--primary)' },
              { label: 'ATS Format', value: metrics.ats, color: 'var(--secondary)' },
              { label: 'Tone', value: metrics.tone, color: metrics.tone < 50 ? 'var(--error)' : 'var(--text-primary)' },
            ].map((m) => (
              <div key={m.label} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                <span style={{ width: '70px', color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', fontFamily: 'var(--font-headline)' }}>{m.label}</span>
                <div style={{ flexGrow: 1, height: '4px', backgroundColor: 'var(--surface-container-high)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ width: `${m.value}%`, height: '100%', backgroundColor: m.color, borderRadius: '2px', transition: 'width 0.8s ease-out' }} />
                </div>
                <span style={{ fontWeight: 600, fontFamily: 'var(--font-headline)', color: m.color, fontSize: '11px', width: '32px', textAlign: 'right' }}>{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Keyword Coverage Card */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', margin: '0 0 16px 0' }}>Keyword Coverage</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--primary)' }}>{matchedKeywords.length}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Matched</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--error)' }}>{missingKeywords.length}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Missing</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)' }}>
                {Math.round((matchedKeywords.length / (matchedKeywords.length + missingKeywords.length)) * 100) || 0}%
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Coverage</div>
            </div>
          </div>
          {/* Keyword pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {matchedKeywords.map((kw, i) => (
              <span key={`m-${i}`} style={{ fontSize: '11px', padding: '4px 10px', backgroundColor: 'rgba(78, 222, 163, 0.1)', color: 'var(--primary)', borderRadius: 'var(--radius-full)', border: '1px solid rgba(78, 222, 163, 0.2)' }}>{kw}</span>
            ))}
            {missingKeywords.map((kw, i) => (
              <span key={`x-${i}`} style={{ fontSize: '11px', padding: '4px 10px', backgroundColor: 'rgba(255, 180, 171, 0.08)', color: 'var(--error)', borderRadius: 'var(--radius-full)', border: '1px solid rgba(255, 180, 171, 0.15)', textDecoration: 'line-through', opacity: 0.7 }}>{kw}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Skills Alignment Bars */}
      {skillsData.length > 0 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', margin: '0 0 20px 0' }}>Skills Alignment Radar</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {skillsData.map((skill, i) => {
              const barColor = skill.score >= 70 ? 'var(--primary)' : skill.score >= 40 ? 'var(--secondary)' : 'var(--error)';
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ width: '100px', fontSize: '12px', color: 'var(--text-primary)', fontFamily: 'var(--font-headline)', fontWeight: 500 }}>{skill.name}</span>
                  <div style={{ flexGrow: 1, height: '8px', backgroundColor: 'var(--surface-container-high)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${skill.score}%`, height: '100%', backgroundColor: barColor, borderRadius: '4px', transition: 'width 1s ease-out', boxShadow: `0 0 8px color-mix(in srgb, ${barColor} 40%, transparent)` }} />
                  </div>
                  <span style={{ width: '40px', textAlign: 'right', fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: barColor }}>{skill.score}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Strengths / Weaknesses Quick View */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>check_circle</span>
            Top Strengths
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {strengths.slice(0, 3).map((s, i) => (
              <li key={i} style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, paddingLeft: '12px', borderLeft: '2px solid rgba(78, 222, 163, 0.3)' }}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--error)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>warning</span>
            Key Gaps
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {weaknesses.slice(0, 3).map((w, i) => (
              <li key={i} style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, paddingLeft: '12px', borderLeft: '2px solid rgba(255, 180, 171, 0.3)' }}>{w}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* History Comparison */}
      {history.length > 1 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', margin: '0 0 16px 0' }}>Score Trend</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '80px' }}>
            {history.slice(0, 10).reverse().map((entry, i) => (
              <div key={entry.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1 }}>
                <div style={{
                  width: '100%',
                  maxWidth: '40px',
                  height: `${entry.matchScore * 0.75}px`,
                  backgroundColor: entry.matchScore >= 70 ? 'var(--primary)' : entry.matchScore >= 40 ? 'var(--secondary)' : 'var(--error)',
                  borderRadius: '3px 3px 0 0',
                  transition: 'height 0.5s ease-out',
                  opacity: i === history.length - 1 ? 1 : 0.6,
                }} />
                <span style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '4px' }}>{entry.matchScore}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
