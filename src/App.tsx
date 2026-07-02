/* ==========================================
   Copyright (c) 2026 Ansh (AnsHh9094). All rights reserved.
   This code is the exclusive property of Ansh.
   Unauthorized copying, modification, or distribution is strictly prohibited.
   ========================================== */
import { useState, useCallback, useEffect } from 'react';
import { useAnalysis } from './hooks/useAnalysis';
import { useAnalysisHistory } from './hooks/useAnalysisHistory';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { SettingsModal } from './components/SettingsModal';
import { AnalyzeControl } from './components/AnalyzeControl';
import { EmptyState } from './components/EmptyState';
import { SiriWaveLoader } from './components/SiriWaveLoader';
import { ResultsView } from './components/ResultsView';
import { BackgroundShader } from './components/BackgroundShader';
import { DashboardPage } from './components/DashboardPage';
import { JobMatcherPage } from './components/JobMatcherPage';
import { BulletPointsPanel } from './components/BulletPointsPanel';

import type { PageName } from './types';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageName>('analysis');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const {
    viewState,
    currentTab,
    setCurrentTab,
    result,
    resumeText,
    setResumeText,
    resumeFileName,
    setResumeFileName,
    jobDescription,
    setJobDescription,
    activeStage,
    triggerAnalysis,
    reset,
    error,
    dismissError,
    hasBackendKey,
    inferJobDescription,
    optimizedHtml,
    isOptimizing,
    optimizeResume,
  } = useAnalysis();

  const {
    history,
    addToHistory,
    clearHistory,
    bestScore,
    averageScore,
    totalAnalyses,
  } = useAnalysisHistory();

  // When analysis completes, add to history
  useEffect(() => {
    if (viewState === 'results' && result) {
      addToHistory(resumeFileName || 'Untitled Resume', jobDescription, result);
    }
    // Only trigger when viewState transitions to 'results'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewState]);

  const handleResumeChange = useCallback(
    async (text: string, name: string) => {
      setResumeText(text);
      setResumeFileName(name);

      if (text.trim()) {
        try {
          setJobDescription('Analyzing resume to automatically infer target job profile...');
          const inferred = await inferJobDescription(text);
          if (inferred && inferred.jobDescription) {
            setJobDescription(inferred.jobDescription);
          }
        } catch (err) {
          console.error('Failed to automatically infer target job description:', err);
          setJobDescription('');
        }
      }
    },
    [setResumeText, setResumeFileName, inferJobDescription, setJobDescription]
  );



  const handleAnalyze = useCallback(() => {
    if (!resumeText) {
      alert('Please upload a resume file (PDF, DOCX, or TXT) first.');
      return;
    }
    if (!jobDescription) {
      alert('Please paste the target job description to match your resume against.');
      return;
    }
    setCurrentPage('analysis');
    triggerAnalysis(false);
  }, [resumeText, jobDescription, triggerAnalysis]);

  const handleStartAnalysis = useCallback(() => {
    setCurrentPage('analysis');
    reset();
  }, [reset]);

  return (
    <>
      <BackgroundShader />
      <div className="ambient-orb" id="orb-1" />
      <div className="ambient-orb" id="orb-2" />
      <div className="ambient-orb" id="orb-3" />

      {/* Main Sidebar Navigation */}
      <Sidebar 
        currentPage={currentPage} 
        onNavigate={setCurrentPage} 
        onReset={reset} 
      />

      <div className="main-wrapper">
        <TopBar
          hasApiKey={hasBackendKey}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
        
        <SettingsModal 
          isOpen={isSettingsOpen} 
          onClose={() => setIsSettingsOpen(false)} 
          onSave={(key) => {
            localStorage.setItem('gemini_api_key', key);
            window.dispatchEvent(new Event('storage'));
          }}
        />

        {/* Inline Error Banner */}
        {error && (
          <div className="error-banner" style={{ margin: '0 24px', padding: '12px 16px', backgroundColor: 'rgba(255, 180, 171, 0.08)', border: '1px solid rgba(255, 180, 171, 0.2)', borderRadius: 'var(--radius-default)', display: 'flex', alignItems: 'center', gap: '12px', animation: 'fadeIn 0.3s ease-out' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--error)', fontSize: '20px' }}>error</span>
            <span style={{ flexGrow: 1, fontSize: '13px', color: 'var(--error)', lineHeight: 1.4 }}>{error}</span>
            <button onClick={dismissError} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', display: 'flex' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
            </button>
          </div>
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage 
            result={result} 
            onStartAnalysis={handleStartAnalysis}
            history={history}
            bestScore={bestScore}
            averageScore={averageScore}
            totalAnalyses={totalAnalyses}
            onClearHistory={clearHistory}
          />
        )}

        {currentPage === 'analysis' && (
          <>
            {viewState === 'results' && result ? (
              /* Results view occupies the full width for a spacious premium dashboard grid */
              <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1 }}>
                <ResultsView 
                  result={result} 
                  currentTab={currentTab} 
                  onTabChange={setCurrentTab} 
                  jobDescription={jobDescription} 
                  resumeText={resumeText}
                  optimizedHtml={optimizedHtml}
                  isOptimizing={isOptimizing}
                  onOptimizeResume={optimizeResume}
                />
              </div>
            ) : (
              /* Scanning/Empty View shows side-by-side inputs and trackers */
              <main className="dashboard-grid">
                <section className="left-panel">
                  <AnalyzeControl
                    resumeFileName={resumeFileName}
                    jobDescription={jobDescription}
                    onResumeChange={handleResumeChange}
                    onJobDescriptionChange={setJobDescription}
                    onAnalyze={handleAnalyze}
                  />
                </section>

                <section className="right-panel">
                  <EmptyState 
                    resumeText={resumeText}
                    resumeFileName={resumeFileName}
                    jobDescription={jobDescription}
                  />
                </section>
              </main>
            )}
          </>
        )}

        {currentPage === 'matcher' && (
          <JobMatcherPage 
            result={result} 
            onStartAnalysis={handleStartAnalysis}
            history={history}
          />
        )}

        {currentPage === 'optimizer' && (
          <div style={{ padding: '24px', overflowY: 'auto', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <h2 className="panel-heading" style={{ margin: '0 0 8px 0', fontSize: '24px' }}>ATS Bullet Optimizer</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
                Analyze and refine your bullet descriptions to maximize active vocabulary and quantifiable action outcomes.
              </p>
            </div>
            
            {result ? (
              <BulletPointsPanel 
                result={result} 
                resumeText={resumeText}
                jobDescription={jobDescription}
                optimizedHtml={optimizedHtml}
                isOptimizing={isOptimizing}
                onOptimizeResume={optimizeResume}
              />
            ) : (
              <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', maxWidth: '600px', margin: '40px auto' }}>
                <span className="material-symbols-outlined text-secondary" style={{ fontSize: '48px', marginBottom: '16px' }}>tune</span>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Bullet Analysis Pending</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.6 }}>
                  Upload a resume and complete the parsing scan to view AI-optimized bullet suggestions.
                </p>
                <button className="btn btn-primary" onClick={handleStartAnalysis}>
                  Start Analysis
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {viewState === 'loading' && (
        <SiriWaveLoader viewState={viewState} activeStage={activeStage} />
      )}

      {/* Permanent UI Watermark */}
      <div style={{
        position: 'fixed',
        bottom: '12px',
        right: '16px',
        fontSize: '11px',
        color: 'rgba(255,255,255,0.15)',
        pointerEvents: 'none',
        zIndex: 9999,
        fontWeight: 600,
        letterSpacing: '0.5px'
      }}>
        © 2026 Ansh (AnsHh9094)
      </div>
    </>
  );
}
