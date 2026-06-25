import type { AnalysisResult, TabName } from '../types';
import { ScoreOverview } from './ScoreOverview';
import { KeywordsPanel } from './KeywordsPanel';
import { BulletPointsPanel } from './BulletPointsPanel';
import { InterviewPrep } from './InterviewPrep';

interface ResultsViewProps {
  readonly result: AnalysisResult;
  readonly currentTab: TabName;
  readonly onTabChange: (tab: TabName) => void;
  readonly jobDescription?: string;
  readonly resumeText?: string;
  readonly optimizedHtml?: string | null;
  readonly isOptimizing?: boolean;
  readonly onOptimizeResume?: (
    resume: string,
    jd: string,
    analysisRes: AnalysisResult,
    socialLinks?: { linkedin?: string; portfolio?: string; github?: string; other?: string },
    githubProjects?: Array<{ name: string; description: string; html_url: string; language: string; stars?: number }>
  ) => Promise<string>;
}

const tabs: { readonly id: TabName; readonly label: string }[] = [
  { id: 'score', label: 'Score Overview' },
  { id: 'keywords', label: 'ATS Keywords' },
  { id: 'bullets', label: 'Bullet Points' },
  { id: 'prep', label: 'Interview Prep' },
];

export function ResultsView({
  result,
  currentTab,
  onTabChange,
  jobDescription = '',
  resumeText = '',
  optimizedHtml = null,
  isOptimizing = false,
  onOptimizeResume,
}: ResultsViewProps) {
  return (
    <div className="results-container flex-col" id="state-results">
      <div className="tab-nav">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${currentTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {currentTab === 'score' && <ScoreOverview result={result} jobDescription={jobDescription} />}
      {currentTab === 'keywords' && <KeywordsPanel result={result} />}
      {currentTab === 'bullets' && (
        <BulletPointsPanel
          result={result}
          resumeText={resumeText}
          jobDescription={jobDescription}
          optimizedHtml={optimizedHtml}
          isOptimizing={isOptimizing}
          onOptimizeResume={onOptimizeResume}
        />
      )}
      {currentTab === 'prep' && <InterviewPrep result={result} />}
    </div>
  );
}
