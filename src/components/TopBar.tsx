interface TopBarProps {
  readonly hasApiKey: boolean;
}

export function TopBar({ hasApiKey }: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <h2 className="header-title">Xevos</h2>
        <div className="status-badge" id="api-status-badge">
          <span className={`status-indicator ${hasApiKey ? 'success' : 'warning'}`} />
          <span className="status-text">{hasApiKey ? 'Engine Calibrated' : 'Demo Mode'}</span>
        </div>
      </div>
    </header>
  );
}

