import type { AnalysisResult } from "../types";
type AnalysisRequestBody = {
  resumeText: string;
  jobDescription: string;
  analysisResult?: AnalysisResult;
  socialLinks?: { linkedin?: string; portfolio?: string; github?: string; other?: string };
  githubProjects?: Array<{ name: string; description: string; html_url: string; language: string; stars?: number }>;
};

// Client-side timeout so a hung request never leaves the UI spinning forever.
// The demo-mode fallback in useAnalysis kicks in when this rejects.
const REQUEST_TIMEOUT_MS = 90_000;

async function requestJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }

  return payload as T;
}

export async function testApiKey(): Promise<boolean> {
  try {
    const response = await fetch('/api/config', { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return false;
    const data = await response.json();
    return !!data.hasApiKey;
  } catch {
    return false;
  }
}

export async function analyzeResume(
  resumeText: string,
  jobDescription: string
): Promise<AnalysisResult> {
  return requestJson<AnalysisResult>('/api/analyze', { resumeText, jobDescription });
}

export async function inferJobDescription(
  resumeText: string
): Promise<{ jobTitle: string; jobDescription: string }> {
  return requestJson<{ jobTitle: string; jobDescription: string }>('/api/infer-job', { resumeText });
}

export async function optimizeResume(
  resumeText: string,
  jobDescription: string,
  analysisResult: AnalysisResult,
  socialLinks: AnalysisRequestBody['socialLinks'],
  githubProjects: AnalysisRequestBody['githubProjects']
): Promise<string> {
  const response = await requestJson<{ optimizedHtml: string }>('/api/optimize-resume', {
    resumeText,
    jobDescription,
    analysisResult,
    socialLinks,
    githubProjects,
  });

  return response.optimizedHtml;
}
