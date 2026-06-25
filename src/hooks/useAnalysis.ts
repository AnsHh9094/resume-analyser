import { useState, useCallback, useRef, useEffect } from 'react';
import type { AnalysisResult, ViewState, TabName } from '../types';
import { mockAnalysisResult } from '../data/mockData';

function normalizeAnalysisResult(data: any): AnalysisResult {
  if (!data) return mockAnalysisResult;

  const matchScore = typeof data.matchScore === 'number' ? data.matchScore : (typeof data.match_score === 'number' ? data.match_score : 50);
  const summary = data.summary || data.match_summary || '';
  
  // Normalize metrics
  const rawMetrics = data.metrics || data.sub_metrics || {};
  const metrics = {
    impact: typeof rawMetrics.impact === 'number' ? rawMetrics.impact : (typeof rawMetrics.impact_score === 'number' ? rawMetrics.impact_score : 50),
    ats: typeof rawMetrics.ats === 'number' ? rawMetrics.ats : (typeof rawMetrics.ats_score === 'number' ? rawMetrics.ats_score : 50),
    tone: typeof rawMetrics.tone === 'number' ? rawMetrics.tone : (typeof rawMetrics.tone_score === 'number' ? rawMetrics.tone_score : 50)
  };

  // Normalize arrays of strings
  const strengths = Array.isArray(data.strengths) ? data.strengths : [];
  const weaknesses = Array.isArray(data.weaknesses) ? data.weaknesses : [];
  const missingKeywords = Array.isArray(data.missingKeywords) ? data.missingKeywords : (Array.isArray(data.missing_keywords) ? data.missing_keywords : []);
  const matchedKeywords = Array.isArray(data.matchedKeywords) ? data.matchedKeywords : (Array.isArray(data.matched_keywords) ? data.matched_keywords : []);
  
  // Normalize bullets
  const rawBullets = Array.isArray(data.bullets) ? data.bullets : (Array.isArray(data.optimized_bullets) ? data.optimized_bullets : []);
  const bullets = rawBullets.map((b: any) => ({
    original: b.original || b.originalText || b.original_bullet || b.orig || '',
    improved: b.improved || b.improvedText || b.improved_bullet || b.imp || '',
    explanation: b.explanation || b.explanationText || b.explanation_text || b.exp || ''
  }));

  // Normalize interview questions
  const interviewQuestions = Array.isArray(data.interviewQuestions) ? data.interviewQuestions : (Array.isArray(data.interview_questions) ? data.interview_questions : []);

  // Normalize elevator pitch
  const elevatorPitch = data.elevatorPitch || data.elevator_pitch || data.pitch || '';

  // Normalize skills gap
  const rawSkillsGap = Array.isArray(data.skillsGap) ? data.skillsGap : (Array.isArray(data.skills_gap) ? data.skills_gap : []);
  const skillsGap = rawSkillsGap.map((s: any) => ({
    name: s.name || s.skillName || s.skill || '',
    score: typeof s.score === 'number' ? s.score : (typeof s.alignmentScore === 'number' ? s.alignmentScore : 50)
  }));

  return {
    matchScore,
    summary,
    metrics,
    strengths,
    weaknesses,
    missingKeywords,
    matchedKeywords,
    bullets,
    interviewQuestions,
    elevatorPitch,
    skillsGap
  };
}

export function useAnalysis() {
  const [viewState, setViewState] = useState<ViewState>('empty');
  const [currentTab, setCurrentTab] = useState<TabName>('score');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [activeStage, setActiveStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [hasBackendKey, setHasBackendKey] = useState(false);
  const stageIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Check backend server config status on mount
  useEffect(() => {
    fetch('/api/config')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error();
      })
      .then((data) => {
        setHasBackendKey(!!data.hasApiKey);
      })
      .catch(() => {
        setHasBackendKey(false);
      });
  }, []);

  const startStageProgress = useCallback(() => {
    setActiveStage(0);
    let stage = 0;
    stageIntervalRef.current = setInterval(() => {
      if (stage < 4) {
        stage++;
        setActiveStage(stage);
      }
    }, 1000);
  }, []);

  const clearStageProgress = useCallback(() => {
    if (stageIntervalRef.current) {
      clearInterval(stageIntervalRef.current);
      stageIntervalRef.current = null;
    }
  }, []);

  const triggerAnalysis = useCallback(
    async (forceDemo = false, resumeFile: File | null = null) => {
      setViewState('loading');
      setError(null);
      startStageProgress();

      const finish = (data: AnalysisResult) => {
        clearStageProgress();
        setActiveStage(5);
        setResult(normalizeAnalysisResult(data));

        setTimeout(() => {
          setViewState('results');
          setCurrentTab('score');
        }, 500);
      };

      if (forceDemo) {
        await new Promise((r) => setTimeout(r, 4500));
        finish(mockAnalysisResult);
        return;
      }

      try {
        const formData = new FormData();
        if (resumeFile) {
          formData.append('resume', resumeFile);
        } else if (resumeText) {
          // Send as a text file blob for the backend's multer middleware
          const textBlob = new Blob([resumeText], { type: 'text/plain' });
          formData.append('resume', textBlob, 'resume.txt');
        } else {
          // No resume content, fall back to demo
          await new Promise((r) => setTimeout(r, 4500));
          finish(mockAnalysisResult);
          return;
        }
        formData.append('jobDescription', jobDescription);

        const response = await fetch('/api/analyze', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
          throw new Error(errData.error || `HTTP ${response.status} failure`);
        }

        const data = await response.json();
        finish(data);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(`Analysis failed: ${message}`);
        clearStageProgress();
        setViewState('empty');
      }
    },
    [resumeText, jobDescription, startStageProgress, clearStageProgress]
  );

  const inferJobDescription = useCallback(
    async (text: string): Promise<{ jobTitle: string; jobDescription: string }> => {
      if (!text.trim()) {
        throw new Error('Resume text is empty.');
      }

      try {
        const response = await fetch('/api/infer-job', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: text }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
          throw new Error(errData.error || `HTTP ${response.status} failure`);
        }

        return await response.json();
      } catch (err: unknown) {
        console.warn('Backend inference failed, using mock fallback...', err);
        // Mock fallback if backend is unavailable
        return {
          jobTitle: 'Senior React Developer',
          jobDescription: `Position: Senior React Developer\nRequirements:\n- 5+ years of software engineering building responsive web apps\n- Deep familiarity with React, JavaScript, and type-safe systems (TypeScript)\n- Experience designing Redux state models or context boundaries\n- Familiarity with CI/CD deployment pipelines, AWS hosting, and Docker containers\n- Proven track record of performance tuning and web optimizations`,
        };
      }
    },
    []
  );

  const [optimizedHtml, setOptimizedHtml] = useState<string | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);

  const optimizeResume = useCallback(
    async (
      resume: string,
      jd: string,
      analysisRes: AnalysisResult,
      socialLinks?: { linkedin?: string; portfolio?: string; github?: string; other?: string },
      githubProjects?: Array<{ name: string; description: string; html_url: string; language: string; stars?: number }>
    ): Promise<string> => {
      setIsOptimizing(true);
      setError(null);

      try {
        const response = await fetch('/api/optimize-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText: resume,
            jobDescription: jd,
            analysisResult: analysisRes,
            socialLinks,
            githubProjects,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
          throw new Error(errData.error || `HTTP ${response.status} failure`);
        }

        const data = await response.json();
        setOptimizedHtml(data.optimizedHtml);
        setIsOptimizing(false);
        return data.optimizedHtml;
      } catch (err: unknown) {
        console.warn('Backend optimize failed, using mock fallback...', err);

        // Mock HTML fallback
        const mockSocials = [];
        if (socialLinks?.linkedin) mockSocials.push(`<a href="${socialLinks.linkedin}" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 500;">LinkedIn</a>`);
        if (socialLinks?.portfolio) mockSocials.push(`<a href="${socialLinks.portfolio}" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 500;">Portfolio</a>`);
        if (socialLinks?.github) mockSocials.push(`<a href="${socialLinks.github}" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 500;">GitHub</a>`);
        if (socialLinks?.other) mockSocials.push(`<a href="${socialLinks.other}" target="_blank" style="color: #0284c7; text-decoration: none; font-weight: 500;">Social</a>`);
        const socialsHtml = mockSocials.length > 0 ? mockSocials.join(' | ') : 'Email: candidate@example.com | Phone: (555) 019-2834';

        const projectsHtml = (githubProjects && githubProjects.length > 0)
          ? `
            <h2>Technical Projects (GitHub Synced)</h2>
            <ul style="list-style-type: none; padding-left: 0;">
              ${githubProjects.map(p => `
                <li style="margin-bottom: 12px;">
                  <strong><a href="${p.html_url}" target="_blank" style="color: #0f172a; text-decoration: none; border-bottom: 1px dashed #64748b;">${p.name}</a></strong> 
                  <span style="font-size: 11px; background: #e2e8f0; color: #475569; padding: 2px 6px; border-radius: 4px; margin-left: 8px;">${p.language || 'HTML/CSS'}</span>
                  ${p.stars ? `<span style="font-size: 11px; color: #b45309; margin-left: 8px;">★ ${p.stars}</span>` : ''}
                  <p style="margin: 4px 0 0 0; color: #475569; font-size: 13px;">${p.description || 'Synced repository showcasing engineering implementations.'}</p>
                </li>
              `).join('')}
            </ul>
          `
          : '';

        const mockHtml = `
          <html>
            <head>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 30px; line-height: 1.5; max-width: 800px; margin: 0 auto; }
                h1 { color: #0f172a; border-bottom: 2px solid #0284c7; padding-bottom: 5px; margin-bottom: 5px; font-size: 24px; }
                h2 { color: #0284c7; font-size: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; margin-top: 20px; text-transform: uppercase; letter-spacing: 0.5px; }
                .contact-info { font-size: 13px; color: #475569; margin-bottom: 15px; }
                .skills { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }
                .skill-badge { background: #f1f5f9; color: #334155; padding: 4px 8px; border-radius: 4px; font-size: 12px; border: 1px solid #e2e8f0; }
                ul { padding-left: 20px; }
                li { margin-bottom: 8px; }
                p { margin: 8px 0; }
              </style>
            </head>
            <body>
              <h1>ATS Optimized Resume (Demo Mode)</h1>
              <div class="contact-info">
                ${socialsHtml}
              </div>
              
              <h2>Professional Summary</h2>
              <p>Highly qualified professional matching target job description conceptual markers. Integrated key matching skills like ${analysisRes.matchedKeywords.slice(0, 3).join(', ')}.</p>
              
              <h2>Core Expertise</h2>
              <div class="skills">
                ${(analysisRes.matchedKeywords || []).map(k => `<span class="skill-badge">${k}</span>`).join('')}
                ${(analysisRes.missingKeywords || []).map(k => `<span class="skill-badge">${k}</span>`).join('')}
              </div>

              <h2>Professional Experience</h2>
              <ul>
                ${(analysisRes.bullets || []).map(b => `<li>${b.improved}</li>`).join('')}
              </ul>

              ${projectsHtml}
            </body>
          </html>
        `;
        setOptimizedHtml(mockHtml);
        setIsOptimizing(false);
        return mockHtml;
      }
    },
    []
  );

  const reset = useCallback(() => {
    setResumeText('');
    setResumeFileName('');
    setJobDescription('');
    setResult(null);
    setOptimizedHtml(null);
    setError(null);
    setViewState('empty');
    clearStageProgress();
  }, [clearStageProgress]);

  const dismissError = useCallback(() => setError(null), []);

  return {
    viewState,
    setViewState,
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
    clearStageProgress,
    error,
    dismissError,
    hasBackendKey,
    inferJobDescription,
    optimizedHtml,
    isOptimizing,
    optimizeResume,
  };
}
