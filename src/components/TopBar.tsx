interface TopBarProps {
  readonly hasApiKey: boolean;
  readonly onOpenSettings: () => void;
}

export function TopBar({ hasApiKey, onOpenSettings }: TopBarProps) {
  return (
    <header className="top-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div className="top-bar-left">
        <h2 className="header-title">Xevos</h2>
        <div className="status-badge" id="api-status-badge">
          <span className={`status-indicator ${hasApiKey ? 'success' : 'warning'}`} />
          <span className="status-text">{hasApiKey ? 'Engine Calibrated' : 'Demo Mode'}</span>
        </div>
      </div>
      <button 
        onClick={onOpenSettings}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', display: 'flex', alignItems: 'center', padding: '8px' }}
        title="Settings"
      >
        <span className="material-symbols-outlined">settings</span>
      </button>
    </header>
  );
}

