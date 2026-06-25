import type { AnalysisResult } from '../types';
import type { AnalysisHistoryEntry } from '../hooks/useAnalysisHistory';
import { RibbonAnimation } from './RibbonAnimation';

interface DashboardPageProps {
  readonly result: AnalysisResult | null;
  readonly onStartAnalysis: () => void;
  readonly history: readonly AnalysisHistoryEntry[];
  readonly bestScore: number;
  readonly averageScore: number;
  readonly totalAnalyses: number;
  readonly onClearHistory: () => void;
}

export function DashboardPage({ result, onStartAnalysis, history, bestScore, averageScore, totalAnalyses, onClearHistory }: DashboardPageProps) {
  const hasHistory = totalAnalyses > 0;

  return (
    <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Hero Section */}
      <section className="glass-panel" style={{ padding: '32px', position: 'relative', overflow: 'hidden', minHeight: '200px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.5, pointerEvents: 'none' }}>
          <RibbonAnimation />
        </div>
        <div style={{ position: 'relative', zIndex: 5 }}>
          <h2 style={{ fontFamily: 'var(--font-headline)', fontSize: '28px', fontWeight: 700, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
            Welcome to Xevos
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, maxWidth: '600px', margin: '0 0 24px 0' }}>
            Your premium resume intelligence platform. Upload a resume, paste a job description, and let our neural engine analyze compatibility, optimize bullet points, and prepare you for interviews.
          </p>
          <button className="btn btn-primary" onClick={onStartAnalysis} style={{ padding: '12px 24px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>add_circle</span>
              New Analysis
            </span>
          </button>
        </div>
      </section>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '24px' }}>analytics</span>
            {hasHistory && <span style={{ fontSize: '10px', color: 'var(--primary)', backgroundColor: 'rgba(78, 222, 163, 0.1)', padding: '2px 8px', borderRadius: 'var(--radius-full)', fontWeight: 600 }}>Active</span>}
          </div>
          <div>
            <div style={{ fontSize: '32px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)', lineHeight: 1 }}>{totalAnalyses}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginTop: '4px' }}>Total Analyses</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--secondary)', fontSize: '24px' }}>speed</span>
          <div>
            <div style={{ fontSize: '32px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)', lineHeight: 1 }}>
              {hasHistory ? `${averageScore}%` : '—'}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginTop: '4px' }}>Avg Match Score</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '24px' }}>emoji_events</span>
          <div>
            <div style={{ fontSize: '32px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)', lineHeight: 1 }}>
              {hasHistory ? `${bestScore}%` : '—'}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginTop: '4px' }}>Best Match</div>
          </div>
        </div>
      </div>

      {/* Recent Analyses / Onboarding */}
      {hasHistory ? (
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Recent Analyses</h3>
            <button className="btn btn-secondary" onClick={onClearHistory} style={{ padding: '6px 12px', fontSize: '11px' }}>
              Clear History
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {history.slice(0, 5).map((entry) => (
              <div key={entry.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', backgroundColor: 'var(--surface-container-low)', borderRadius: 'var(--radius-default)', border: '1px solid var(--border-ghost)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: getScoreColor(entry.matchScore, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${getScoreColor(entry.matchScore, 0.3)}`, flexShrink: 0 }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: getScoreColor(entry.matchScore, 1) }}>{entry.matchScore}</span>
                  </div>
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.jobTitle}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{entry.resumeName} · {formatTimestamp(entry.timestamp)}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className={`status-indicator ${entry.matchScore >= 70 ? 'success' : entry.matchScore >= 40 ? '' : 'warning'}`} style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: getScoreColor(entry.matchScore, 1) }} />
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-headline)' }}>
                    {entry.matchScore >= 70 ? 'Strong' : entry.matchScore >= 40 ? 'Moderate' : 'Weak'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Onboarding Cards */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          {[
            { icon: 'upload_file', title: 'Upload Resume', desc: 'Drag & drop your PDF, DOCX, or TXT resume for instant parsing.', color: 'var(--primary)' },
            { icon: 'description', title: 'Paste Job Description', desc: 'Add the target role requirements for semantic alignment analysis.', color: 'var(--secondary)' },
            { icon: 'auto_awesome', title: 'Get AI Insights', desc: 'Receive ATS scores, keyword gaps, bullet rewrites, and interview prep.', color: 'var(--primary)' },
          ].map((card) => (
            <div key={card.title} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: `color-mix(in srgb, ${card.color} 10%, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid color-mix(in srgb, ${card.color} 20%, transparent)` }}>
                <span className="material-symbols-outlined" style={{ fontSize: '20px', color: card.color }}>{card.icon}</span>
              </div>
              <h4 style={{ fontSize: '14px', fontWeight: 700, fontFamily: 'var(--font-headline)', margin: 0 }}>{card.title}</h4>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>{card.desc}</p>
            </div>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      {result && (
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(78, 222, 163, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(78, 222, 163, 0.2)', flexShrink: 0 }}>
            <span className="material-symbols-outlined" style={{ fontSize: '20px', color: 'var(--primary)' }}>task_alt</span>
          </div>
          <div style={{ flexGrow: 1 }}>
            <div style={{ fontSize: '14px', fontWeight: 600, fontFamily: 'var(--font-headline)' }}>Latest Analysis Complete</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Match Score: {result.matchScore}% — {result.summary.substring(0, 80)}...</div>
          </div>
          <button className="btn btn-secondary" onClick={onStartAnalysis} style={{ padding: '8px 16px', fontSize: '12px', flexShrink: 0 }}>
            View Results
          </button>
        </div>
      )}
    </div>
  );
}

function getScoreColor(score: number, alpha: number): string {
  if (score >= 70) return `rgba(78, 222, 163, ${alpha})`;
  if (score >= 40) return `rgba(208, 188, 255, ${alpha})`;
  return `rgba(255, 180, 171, ${alpha})`;
}

function formatTimestamp(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'Just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return new Date(ts).toLocaleDateString();
}
