import { initiateRazorpayPayment } from '../utils/payment';

interface TopBarProps {
  readonly hasApiKey: boolean;
}

export function TopBar({ hasApiKey }: TopBarProps) {
  const handlePayment = async () => {
    await initiateRazorpayPayment();
  };

  const isPro = localStorage.getItem('xevos_pro_status') === 'active';

  return (
    <header className="top-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div className="top-bar-left">
        <h2 className="header-title">Xevos</h2>
        <div className="status-badge" id="api-status-badge">
          <span className={`status-indicator ${hasApiKey ? 'success' : 'warning'}`} />
          <span className="status-text">{hasApiKey ? 'Engine Calibrated' : 'Demo Mode'}</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {!isPro ? (
          <button 
            onClick={handlePayment}
            style={{ 
              background: 'linear-gradient(to right, #4f46e5, #ec4899)', 
              color: 'white', 
              border: 'none', 
              padding: '6px 12px', 
              borderRadius: '6px', 
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px'
            }}
          >
            Upgrade to Pro - ₹70
          </button>
        ) : (
          <span style={{ color: '#10b981', fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>verified</span> Pro
          </span>
        )}
      </div>
    </header>
  );
}

