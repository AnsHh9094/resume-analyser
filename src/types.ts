export interface AnalysisMetrics {
  readonly impact: number;
  readonly ats: number;
  readonly tone: number;
}

export interface BulletEnhancement {
  readonly original: string;
  readonly improved: string;
  readonly explanation: string;
}

export interface SkillGap {
  readonly name: string;
  readonly score: number;
}

export interface AnalysisResult {
  readonly matchScore: number;
  readonly summary: string;
  readonly metrics: AnalysisMetrics;
  readonly strengths: readonly string[];
  readonly weaknesses: readonly string[];
  readonly missingKeywords: readonly string[];
  readonly matchedKeywords: readonly string[];
  readonly bullets: readonly BulletEnhancement[];
  readonly interviewQuestions: readonly string[];
  readonly elevatorPitch: string;
  readonly skillsGap?: readonly SkillGap[];
}

export interface SiriWaveConfig {
  readonly amplitude: number;
  readonly speed: number;
  readonly color: string;
  readonly frequency: number;
}

export type ViewState = 'empty' | 'loading' | 'results';
export type TabName = 'score' | 'keywords' | 'bullets' | 'prep';
export type PageName = 'dashboard' | 'analysis' | 'matcher' | 'optimizer';
