import { useState, useCallback } from 'react';
import type { AnalysisResult } from '../types';

interface InterviewPrepProps {
  readonly result: AnalysisResult;
}

export function InterviewPrep({ result }: InterviewPrepProps) {
  const [pitchCopied, setPitchCopied] = useState(false);

  const handleCopyPitch = useCallback(async () => {
    await navigator.clipboard.writeText(result?.elevatorPitch || '');
    setPitchCopied(true);
    setTimeout(() => setPitchCopied(false), 2000);
  }, [result?.elevatorPitch]);

  return (
    <div className="tab-panel active glass-panel glass-panel-elevated" id="panel-prep">
      <div className="score-overview-grid">
        <div className="prep-card flex-col flex-2">
          <h4 className="prep-card-title flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">forum</span>
            Top 5 Interview Questions
          </h4>
          <p className="prep-card-subtitle">
            Tailored behavioral questions generated from resume gaps compared to requirements.
          </p>
          <ol className="prep-questions-list">
            {(result?.interviewQuestions || []).map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
        </div>

        <div className="prep-card flex-col flex-1">
          <h4 className="prep-card-title flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">record_voice_over</span>
              30-Sec Pitch
            </span>
            <button className="copy-btn mini" onClick={handleCopyPitch} title="Copy Elevator Pitch">
              <span className="material-symbols-outlined text-sm">
                {pitchCopied ? 'check' : 'content_copy'}
              </span>
            </button>
          </h4>
          <p className="prep-card-subtitle">
            Elevator pitch structured around your highlights.
          </p>
          <div className="pitch-container">
            <p className="pitch-text">{result?.elevatorPitch || ''}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
