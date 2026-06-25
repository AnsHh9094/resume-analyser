import type { AnalysisResult } from '../types';

interface KeywordsPanelProps {
  readonly result: AnalysisResult;
}

export function KeywordsPanel({ result }: KeywordsPanelProps) {
  const { missingKeywords = [], matchedKeywords = [] } = result || {};

  const suggestion =
    missingKeywords && missingKeywords.length > 0
      ? `Prioritize integrating high-value missing keywords like "${missingKeywords.slice(0, 3).join(', ')}" into your recent projects or Skills catalog to satisfy the matching threshold of standard parser algorithms.`
      : 'Outstanding keyword calibration! Your profile matches all key conceptual markers found within the target description.';

  return (
    <div className="tab-panel active glass-panel glass-panel-elevated" id="panel-keywords">
      <div className="panel-section-header">
        <h3 className="section-title">ATS Keyword Optimization</h3>
        <p className="section-subtitle">
          Add missing keywords from the job description to improve search visibility.
        </p>
      </div>

      <div className="keywords-columns">
        <div className="keywords-card missing">
          <h4 className="keyword-col-title">
            <span className="material-symbols-outlined icon-missing">cancel</span>
            Missing Keywords
          </h4>
          <div className="keyword-badges" id="badges-missing">
            {missingKeywords.map((kw, i) => (
              <span key={i} className="keyword-badge badge-missing">
                {kw}
              </span>
            ))}
          </div>
        </div>

        <div className="keywords-card matched">
          <h4 className="keyword-col-title">
            <span className="material-symbols-outlined icon-matched">check_circle</span>
            Found Keywords
          </h4>
          <div className="keyword-badges" id="badges-matched">
            {matchedKeywords.map((kw, i) => (
              <span key={i} className="keyword-badge badge-matched">
                {kw}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="suggestion-panel">
        <h4 className="suggestion-title">Optimization Suggestion</h4>
        <p className="suggestion-text">{suggestion}</p>
      </div>
    </div>
  );
}
