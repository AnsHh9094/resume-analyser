import { useState, useCallback, useRef, useEffect } from 'react';
import type { AnalysisResult } from '../types';
import { initiateRazorpayPayment } from '../utils/payment';

interface BulletPointsPanelProps {
  readonly result: AnalysisResult;
  readonly resumeText: string;
  readonly jobDescription: string;
  readonly optimizedHtml: string | null;
  readonly isOptimizing: boolean;
  readonly onOptimizeResume?: (
    resume: string,
    jd: string,
    analysisRes: AnalysisResult,
    socialLinks?: { linkedin?: string; portfolio?: string; github?: string; other?: string },
    githubProjects?: Array<{ name: string; description: string; html_url: string; language: string; stars?: number }>
  ) => Promise<string>;
}

export function BulletPointsPanel({
  result,
  resumeText,
  jobDescription,
  optimizedHtml,
  isOptimizing,
  onOptimizeResume,
}: BulletPointsPanelProps) {
  const isPro = localStorage.getItem('xevos_pro_status') === 'active';
  const [subTab, setSubTab] = useState<'bullets' | 'full'>('bullets');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Social profiles state
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [otherUrl, setOtherUrl] = useState('');
  
  // GitHub integration state
  const [githubUsername, setGithubUsername] = useState('');
  const [repos, setRepos] = useState<any[]>([]);
  const [isFetchingRepos, setIsFetchingRepos] = useState(false);
  const [repoFetchError, setRepoFetchError] = useState<string | null>(null);
  const [selectedRepoUrls, setSelectedRepoUrls] = useState<string[]>([]);

  const extractGitHubUsername = (input: string): string => {
    let cleaned = input.trim();
    if (!cleaned) return '';
    cleaned = cleaned.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '');
    return cleaned.split('/')[0].split('?')[0];
  };

  const handleCopy = useCallback(async (text: string, index: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  }, []);

  const fetchGitHubRepos = async () => {
    const username = extractGitHubUsername(githubUsername);
    if (!username) return;
    setIsFetchingRepos(true);
    setRepoFetchError(null);
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=15`);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('GitHub username not found.');
        } else if (res.status === 403) {
          throw new Error('GitHub API rate limit exceeded. Please try again later.');
        } else {
          throw new Error(`Failed to fetch: HTTP ${res.status}`);
        }
      }
      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new Error('Invalid response from GitHub.');
      }
      setRepos(data);
      // Automatically select the top 3 projects based on stargazers_count or recent updates
      const sorted = [...data].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
      setSelectedRepoUrls(sorted.slice(0, 3).map(r => r.html_url));
    } catch (err: any) {
      setRepoFetchError(err.message || 'Failed to fetch repositories.');
      setRepos([]);
    } finally {
      setIsFetchingRepos(false);
    }
  };

  const handleGenerateFullResume = async () => {
    if (onOptimizeResume) {
      try {
        const username = extractGitHubUsername(githubUsername);
        const socialLinks = {
          linkedin: linkedinUrl.trim() || undefined,
          portfolio: portfolioUrl.trim() || undefined,
          github: username ? `https://github.com/${username}` : undefined,
          other: otherUrl.trim() || undefined,
        };

        const githubProjects = repos
          .filter(r => selectedRepoUrls.includes(r.html_url))
          .map(r => ({
            name: r.name,
            description: r.description || '',
            html_url: r.html_url,
            language: r.language || '',
            stars: r.stargazers_count,
          }));

        await onOptimizeResume(resumeText, jobDescription, result, socialLinks, githubProjects);
      } catch (err) {
        console.error('Failed to generate optimized resume:', err);
      }
    }
  };

  const handleDownloadPdf = () => {
    if (!optimizedHtml) return;

    // Create a temporary element to hold the HTML content for html2pdf
    const element = document.createElement('div');
    element.innerHTML = optimizedHtml;

    const opt = {
      margin: 0.5,
      filename: 'Optimized_Resume.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
    };

    // Trigger the html2pdf save command
    if (typeof html2pdf !== 'undefined') {
      html2pdf().set(opt).from(element).save();
    } else if (typeof (window as any).html2pdf !== 'undefined') {
      (window as any).html2pdf().set(opt).from(element).save();
    } else {
      alert('PDF download engine is still loading. Please try again in a moment.');
    }
  };

  // Keep the iframe preview updated reactively when optimizedHtml is loaded
  useEffect(() => {
    if (subTab === 'full' && iframeRef.current && optimizedHtml) {
      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(optimizedHtml);
        doc.close();
      }
    }
  }, [subTab, optimizedHtml]);

  return (
    <div className="tab-panel active glass-panel glass-panel-elevated" id="panel-bullets" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="panel-section-header" style={{ marginBottom: '12px' }}>
        <h3 className="section-title">ATS Resume Optimizer</h3>
        <p className="section-subtitle">
          Optimize your experience statements and synthesize a fully rewritten resume.
        </p>
      </div>

      {/* Sub Tab Navigation */}
      <div className="tab-nav" style={{ display: 'flex', gap: '8px', padding: '4px', backgroundColor: 'var(--surface-container-low)', borderRadius: 'var(--radius-default)', width: 'max-content', marginBottom: '8px' }}>
        <button
          type="button"
          className={`tab-btn ${subTab === 'bullets' ? 'active' : ''}`}
          onClick={() => setSubTab('bullets')}
          style={{ padding: '6px 16px', fontSize: '12px', border: 'none', background: 'none', cursor: 'pointer', borderRadius: '4px', fontWeight: 600 }}
        >
          Bullet Enhancements
        </button>
        <button
          type="button"
          className={`tab-btn ${subTab === 'full' ? 'active' : ''}`}
          onClick={() => setSubTab('full')}
          style={{ padding: '6px 16px', fontSize: '12px', border: 'none', background: 'none', cursor: 'pointer', borderRadius: '4px', fontWeight: 600 }}
        >
          Full Optimized Resume
        </button>
      </div>

      {/* Paywall Container */}
      <div style={{ position: 'relative' }}>
        
        {/* Content area that gets blurred if not Pro */}
        <div style={{
          filter: !isPro ? 'blur(10px)' : 'none',
          pointerEvents: !isPro ? 'none' : 'auto',
          userSelect: !isPro ? 'none' : 'auto',
          transition: 'filter 0.3s ease',
          opacity: !isPro ? 0.6 : 1
        }}>

          {subTab === 'bullets' && (
        <div className="bullets-enhancement-list">
          {(result?.bullets || []).map((bullet, i) => (
            <div key={i} className="bullet-comparison-card">
              <div className="bullet-block">
                <span className="bullet-block-label orig">Original Resume Bullet</span>
                <div className="bullet-content-container">{bullet?.original || ''}</div>
              </div>
              <div className="bullet-block">
                <span className="bullet-block-label imp">Optimized Suggestion</span>
                <div className="bullet-content-container improved">
                  {bullet?.improved || ''}
                  <button
                    type="button"
                    className="copy-btn absolute-right"
                    onClick={() => handleCopy(bullet?.improved || '', i)}
                    title="Copy optimized bullet"
                  >
                    <span className="material-symbols-outlined text-sm">
                      {copiedIndex === i ? 'check' : 'content_copy'}
                    </span>
                  </button>
                </div>
              </div>
              {bullet?.explanation && (
                <div className="bullet-explanation">{bullet.explanation}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === 'full' && (
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', width: '100%', alignItems: 'stretch' }}>
          {/* Left Panel: Settings & Integration */}
          <div className="glass-panel" style={{ flex: '1 1 340px', maxWidth: '400px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px', backgroundColor: 'var(--surface-container-low)' }}>
            
            {/* Social Profiles */}
            <div>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px', color: 'var(--primary)' }}>share</span>
                Social Links
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <label htmlFor="linkedin-input" style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 500 }}>LinkedIn URL</label>
                  <input
                    id="linkedin-input"
                    type="url"
                    placeholder="https://linkedin.com/in/username"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '13px',
                      borderRadius: 'var(--radius-default)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                      color: 'var(--text-primary)',
                      outline: 'none',
                      transition: 'border-color 0.2s',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="portfolio-input" style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 500 }}>Portfolio/Website URL</label>
                  <input
                    id="portfolio-input"
                    type="url"
                    placeholder="https://myportfolio.dev"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '13px',
                      borderRadius: 'var(--radius-default)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                      color: 'var(--text-primary)',
                      outline: 'none',
                      transition: 'border-color 0.2s',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="other-input" style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 500 }}>Other URL (e.g. Instagram, Twitter)</label>
                  <input
                    id="other-input"
                    type="url"
                    placeholder="https://instagram.com/username"
                    value={otherUrl}
                    onChange={(e) => setOtherUrl(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '13px',
                      borderRadius: 'var(--radius-default)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                      color: 'var(--text-primary)',
                      outline: 'none',
                      transition: 'border-color 0.2s',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Divider */}
            <div style={{ height: '1px', backgroundColor: 'rgba(255, 255, 255, 0.08)' }} />

            {/* GitHub Sync */}
            <div>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px', color: 'var(--primary)' }}>sync</span>
                GitHub Project Sync
              </h4>
              
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <div style={{ flex: 1 }}>
                  <input
                    type="text"
                    placeholder="GitHub Username"
                    value={githubUsername}
                    onChange={(e) => setGithubUsername(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      fontSize: '13px',
                      borderRadius: 'var(--radius-default)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                      color: 'var(--text-primary)',
                      outline: 'none',
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={fetchGitHubRepos}
                  disabled={isFetchingRepos || !githubUsername.trim()}
                  style={{
                    padding: '8px 14px',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    borderRadius: 'var(--radius-default)',
                  }}
                >
                  {isFetchingRepos ? 'Fetching...' : 'Fetch Repos'}
                </button>
              </div>

              {repoFetchError && (
                <div style={{ color: 'var(--error, #ef4444)', fontSize: '12px', marginBottom: '10px' }}>
                  {repoFetchError}
                </div>
              )}

              {/* Repos checklist */}
              {repos.length > 0 ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>Select repositories to sync:</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedRepoUrls.length === repos.length) {
                          setSelectedRepoUrls([]);
                        } else {
                          setSelectedRepoUrls(repos.map(r => r.html_url));
                        }
                      }}
                      style={{ border: 'none', background: 'none', fontSize: '10px', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600, padding: 0 }}
                    >
                      {selectedRepoUrls.length === repos.length ? 'Clear All' : 'Select All'}
                    </button>
                  </div>
                  
                  <div style={{
                    maxHeight: '180px',
                    overflowY: 'auto',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 'var(--radius-default)',
                    padding: '8px',
                    backgroundColor: 'rgba(0, 0, 0, 0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}>
                    {repos.map(repo => {
                      const isChecked = selectedRepoUrls.includes(repo.html_url);
                      return (
                        <label
                          key={repo.id}
                          style={{
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'flex-start',
                            fontSize: '12px',
                            cursor: 'pointer',
                            padding: '6px 4px',
                            borderRadius: '4px',
                            backgroundColor: isChecked ? 'rgba(2, 132, 199, 0.05)' : 'transparent',
                            transition: 'background-color 0.2s',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedRepoUrls(prev => 
                                prev.includes(repo.html_url)
                                  ? prev.filter(url => url !== repo.html_url)
                                  : [...prev, repo.html_url]
                              );
                            }}
                            style={{ marginTop: '2px' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {repo.name}
                              </span>
                              {repo.language && (
                                <span style={{ fontSize: '9px', background: 'rgba(255, 255, 255, 0.1)', color: 'var(--text-muted)', padding: '1px 4px', borderRadius: '3px' }}>
                                  {repo.language}
                                </span>
                              )}
                              {repo.stargazers_count > 0 && (
                                <span style={{ fontSize: '10px', color: '#eab308', display: 'flex', alignItems: 'center', gap: '1px' }}>
                                  ★ {repo.stargazers_count}
                                </span>
                              )}
                            </div>
                            {repo.description && (
                              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.3 }}>
                                {repo.description}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="glass-panel" style={{ padding: '12px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.4, borderStyle: 'dashed', borderColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                  <span className="material-symbols-outlined text-secondary" style={{ fontSize: '16px', marginTop: '2px' }}>lightbulb</span>
                  <span>
                    <strong>Sync GitHub Repos:</strong> Enter your username above and click Fetch to choose projects you want synced to your optimized resume!
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Compile/Preview */}
          <div style={{ flex: '1 1 450px', display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            {!optimizedHtml && !isOptimizing && (
              <div className="glass-panel" style={{ padding: '60px 40px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', height: '100%', justifyContent: 'center' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(2, 132, 199, 0.2)' }}>
                  <span className="material-symbols-outlined text-secondary" style={{ fontSize: '28px', color: 'var(--secondary)' }}>auto_fix_high</span>
                </div>
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>Compile Optimized Resume</h4>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', maxWidth: '450px', lineHeight: 1.5 }}>
                  Synthesize a brand new ATS-optimized profile. The AI will inject your custom social profiles and details of selected GitHub repositories.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleGenerateFullResume}
                  style={{ padding: '10px 24px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>build</span>
                  Compile Optimized Resume
                </button>
              </div>
            )}

            {isOptimizing && (
              <div className="glass-panel" style={{ padding: '60px 40px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', height: '100%', justifyContent: 'center' }}>
                <div className="status-indicator success animate-pulse" style={{ width: '24px', height: '24px', backgroundColor: 'var(--primary)', borderRadius: '50%', boxShadow: '0 0 16px var(--primary)' }} />
                <div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '15px', fontWeight: 700 }}>Optimizing & Structuring Layout...</h4>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', maxWidth: '350px', marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.4 }}>
                    Calibrating keyword density, styling printable sections, injecting clickable profiles, and syncing technical projects.
                  </p>
                </div>
              </div>
            )}

            {optimizedHtml && !isOptimizing && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
                    Preview: Print-ready ATS resume compiled.
                  </span>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleGenerateFullResume}
                      style={{ padding: '8px 16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>refresh</span>
                      Re-Compile
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleDownloadPdf}
                      style={{ padding: '8px 16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'var(--primary)', border: 'none' }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>picture_as_pdf</span>
                      Download Ready-to-use PDF
                    </button>
                  </div>
                </div>

                {/* Sandboxed iframe preview to prevent global CSS pollution */}
                <iframe
                  ref={iframeRef}
                  title="Optimized Resume Preview"
                  style={{
                    width: '100%',
                    height: '650px',
                    border: 'none',
                    borderRadius: 'var(--radius-default)',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
      
      </div> {/* End of blurred content area */}

      {/* Paywall Overlay */}
      {!isPro && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10,
        }}>
          <div className="glass-panel glass-panel-elevated" style={{
            padding: '40px',
            maxWidth: '480px',
            textAlign: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            border: '1px solid rgba(236, 72, 153, 0.3)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 40px rgba(236, 72, 153, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '24px'
          }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'linear-gradient(135deg, #4f46e5, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
              <span className="material-symbols-outlined" style={{ color: 'white', fontSize: '32px' }}>lock_open</span>
            </div>
            
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 12px 0', background: 'linear-gradient(to right, #fff, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Unlock ATS Optimizer
              </h2>
              <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Your resume currently matches at <strong style={{ color: 'var(--text-primary)' }}>{result?.matchScore || 50}%</strong>. 
                Our AI can rewrite your experience bullets to hit the <strong style={{ color: '#10b981' }}>95%+</strong> mark and instantly compile a beautiful, ATS-compliant PDF.
              </p>
            </div>

            {/* Micro Graph / Visual */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%', padding: '16px', backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current</div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#f59e0b' }}>{result?.matchScore || 50}%</div>
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>arrow_right_alt</span>
              </div>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Optimized</div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#10b981' }}>95%+</div>
              </div>
            </div>

            <button
              onClick={async () => {
                await initiateRazorpayPayment();
              }}
              style={{
                background: 'linear-gradient(to right, #4f46e5, #ec4899)',
                color: 'white',
                border: 'none',
                padding: '14px 32px',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 10px 15px -3px rgba(236, 72, 153, 0.3)',
                transition: 'transform 0.2s',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>workspace_premium</span>
              Upgrade to Pro - ₹70
            </button>
            
            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>
              One-time payment. Lifetime access.
            </p>
          </div>
        </div>
      )}

      </div> {/* End of Paywall Container */}
    </div>
  );
}

declare const html2pdf: any;
