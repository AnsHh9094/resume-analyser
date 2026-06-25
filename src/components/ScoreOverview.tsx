import { RibbonAnimation } from './RibbonAnimation';
import type { AnalysisResult } from '../types';

interface ScoreOverviewProps {
  readonly result: AnalysisResult;
  readonly jobDescription?: string;
}

export function ScoreOverview({ result, jobDescription = '' }: ScoreOverviewProps) {
  const { matchScore, summary, metrics, strengths, weaknesses, matchedKeywords, missingKeywords } = result;

  // Extract a clean job title from the job description
  const getJobTitle = () => {
    if (!jobDescription) return 'Resume Alignment Intelligence';
    const firstLine = jobDescription.split('\n')[0].replace(/^position:\s*/i, '').trim();
    return firstLine.length > 50 ? firstLine.substring(0, 47) + '...' : firstLine;
  };

  const handlePrint = () => {
    window.print();
  };

  // Fallback skills gap data if not returned dynamically
  const skillsGapData = result.skillsGap || [
    { name: 'React', score: 85 },
    { name: 'TypeScript', score: 92 },
    { name: 'Node.js', score: 40 },
    { name: 'AWS', score: 60 },
    { name: 'GraphQL', score: 15 },
  ];

  return (
    <div className="tab-panel active" id="panel-score" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Hero Header Section with Canvas Ribbon */}
      <section className="results-hero-card glass-panel" style={{ padding: '24px', position: 'relative', overflow: 'hidden', minHeight: '180px', display: 'flex', flexDirection: 'column', justifyContent: 'center', borderRadius: 'var(--radius-large)', borderLeft: '1px solid var(--border-refractive)' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.65, pointerEvents: 'none' }}>
          <RibbonAnimation />
        </div>
        
        <div className="relative" style={{ zIndex: 5, maxWidth: '80%' }}>
          <div className="flex-row items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span className="badge-complete" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', fontSize: '10px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--success)', backgroundColor: 'rgba(62, 240, 162, 0.1)', border: '1px solid rgba(62, 240, 162, 0.2)', borderRadius: 'var(--radius-full)' }}>
              <span className="status-indicator success" style={{ width: '4px', height: '4px', backgroundColor: 'var(--success)', borderRadius: '50%' }} />
              Analysis Complete
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-headline)' }}>ID: AR-{Math.floor(1000 + Math.random() * 9000)}</span>
          </div>
          
          <h2 style={{ fontFamily: 'var(--font-headline)', fontSize: '22px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>{getJobTitle()}</h2>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>{summary}</p>
        </div>

        <button 
          className="btn btn-secondary" 
          onClick={handlePrint}
          style={{ position: 'absolute', right: '24px', top: '24px', zIndex: 10, padding: '8px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>download</span>
          Export PDF
        </button>
      </section>

      {/* Main Dashboard Widgets Grid */}
      <div className="dashboard-widgets-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        
        {/* Left Widget Panel: Score & ATS parsing metrics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Match Score Gauge */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '16px', right: '16px' }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--primary)', opacity: 0.5 }}>auto_awesome</span>
            </div>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '24px', width: '100%', textAlign: 'left', margin: 0 }}>Job Match Scoring</h3>
            
            <div className="relative" style={{ width: '150px', height: '150px', position: 'relative', marginBottom: '16px' }}>
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray={`${matchScore}, 100`} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(0,229,255,0.3))' }} />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '38px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)', lineHeight: 1 }}>{matchScore}<span style={{ fontSize: '18px', color: 'var(--text-muted)' }}>%</span></span>
              </div>
            </div>

            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'var(--surface-container-high)', borderRadius: 'var(--radius-default)', border: '1px solid var(--border-ghost)', fontSize: '11px' }}>
              <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-headline)', textTransform: 'uppercase' }}>Confidence Level</span>
              <span className="text-primary" style={{ fontFamily: 'var(--font-headline)', fontWeight: 700 }}>HIGH</span>
            </div>
          </div>

          {/* ATS Metrics Progress Trackers */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', margin: 0 }}>ATS Parseability</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span>Structure & Format</span>
                  <span className="text-primary" style={{ fontWeight: 600 }}>{metrics.ats}/100</span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--surface-container-high)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${metrics.ats}%`, height: '100%', backgroundColor: 'var(--primary)', borderRadius: '3px' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span>Action Verbs Density</span>
                  <span className="text-secondary" style={{ fontWeight: 600 }}>{metrics.impact}/100</span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--surface-container-high)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${metrics.impact}%`, height: '100%', backgroundColor: 'var(--secondary)', borderRadius: '3px' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span>Measurable Outcomes</span>
                  <span style={{ fontWeight: 600, color: metrics.tone < 50 ? 'var(--error)' : 'var(--text-primary)' }}>{metrics.tone}/100</span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--surface-container-high)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${metrics.tone}%`, height: '100%', backgroundColor: metrics.tone < 50 ? 'var(--error)' : 'var(--text-primary)', borderRadius: '3px' }} />
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Right Widget Panel: Skills Gap Bar Chart & Keyword semantic alignments */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Skills Gap Chart Card */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', minHeight: '235px' }}>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '20px', margin: 0 }}>Skills Gap Analysis</h3>
            
            {/* Bar chart canvas mock container */}
            <div className="skills-chart-container" style={{ flexGrow: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', position: 'relative', paddingTop: '24px', paddingBottom: '24px', minHeight: '120px' }}>
              {/* Y Axis Grid Lines */}
              <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }} />
                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }} />
                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }} />
                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }} />
              </div>

              {/* Bar columns */}
              {skillsGapData.map((item, idx) => {
                const getBarColor = (score: number) => {
                  if (score >= 70) return 'var(--primary)';
                  if (score >= 40) return 'var(--secondary)';
                  return 'var(--error)';
                };
                const getBarBg = (score: number) => {
                  if (score >= 70) return 'rgba(0, 229, 255, 0.15)';
                  if (score >= 40) return 'rgba(124, 77, 255, 0.15)';
                  return 'rgba(255, 113, 108, 0.15)';
                };

                return (
                  <div key={idx} className="chart-column-group" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 5, width: '45px', position: 'relative' }}>
                    
                    {/* The bar track */}
                    <div style={{ width: '22px', height: '100px', backgroundColor: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', borderRadius: '3px 3px 0 0', position: 'relative', display: 'flex', alignItems: 'flex-end', cursor: 'pointer' }} className="chart-bar-track">
                      {/* Active bar */}
                      <div 
                        style={{ 
                          width: '100%', 
                          height: `${item.score}%`, 
                          backgroundColor: getBarColor(item.score), 
                          borderRadius: '2px 2px 0 0',
                          boxShadow: `0 0 6px ${getBarBg(item.score)}`,
                          position: 'relative',
                          transition: 'height 1s ease-out'
                        }} 
                      >
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '2px', backgroundColor: '#fff', opacity: 0.3 }} />
                      </div>
                      
                      {/* Tooltip on hover */}
                      <div className="chart-tooltip" style={{ display: 'none', position: 'absolute', bottom: `${item.score + 5}%`, backgroundColor: 'var(--surface-container-highest)', color: 'var(--text-primary)', padding: '4px 6px', fontSize: '10px', borderRadius: '4px', whiteSpace: 'nowrap', border: '1px solid var(--border-ghost)', zIndex: 20, transform: 'translateX(-25%)', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                        {item.score}% Match
                      </div>
                    </div>

                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%', fontFamily: 'var(--font-headline)' }}>
                      {item.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Keyword Semantic Alignments lists */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '16px', margin: 0 }}>Keyword Semantic Alignment</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              
              {/* Optimized Tier */}
              <div>
                <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '10px', color: 'var(--primary)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="status-indicator success" style={{ width: '4px', height: '4px', backgroundColor: 'var(--primary)', borderRadius: '50%' }} />
                  Optimized Tier
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {matchedKeywords.slice(0, 3).map((kw, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', backgroundColor: 'var(--surface-container-low)', border: '1px solid var(--border-ghost)', borderRadius: 'var(--radius-default)', fontSize: '11px' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '80%' }}>{kw}</span>
                      <span className="material-symbols-outlined text-primary" style={{ fontSize: '12px' }}>check_circle</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Deficient Tier */}
              <div>
                <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '10px', color: 'var(--error)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="status-indicator warning" style={{ width: '4px', height: '4px', backgroundColor: 'var(--error)', borderRadius: '50%' }} />
                  Deficient Tier
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {missingKeywords.slice(0, 3).map((kw, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', backgroundColor: 'var(--surface-container-low)', border: '1px solid var(--border-ghost)', borderRadius: 'var(--radius-default)', fontSize: '11px' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '80%', color: 'var(--text-muted)' }}>{kw}</span>
                      <span className="material-symbols-outlined text-error" style={{ fontSize: '12px' }}>warning</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Secondary Section: Key Strengths & Areas to Improve */}
      <div className="strengths-weaknesses-grid">
        <div className="feedback-card strengths">
          <h5 className="feedback-title">
            <span className="material-symbols-outlined text-primary">check_circle</span>
            Key Strengths
          </h5>
          <ul className="feedback-list">
            {strengths.map((s, i) => (
              <li key={i}>
                <span className="material-symbols-outlined text-primary">bolt</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
        
        <div className="feedback-card weaknesses">
          <h5 className="feedback-title">
            <span className="material-symbols-outlined text-error">warning</span>
            Areas to Improve
          </h5>
          <ul className="feedback-list">
            {weaknesses.map((w, i) => (
              <li key={i}>
                <span className="material-symbols-outlined text-error">arrow_right</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

    </div>
  );
}
