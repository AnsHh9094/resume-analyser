import type { PageName } from '../types';

interface SidebarProps {
  readonly currentPage: PageName;
  readonly onNavigate: (page: PageName) => void;
  readonly onReset: () => void;
}

const navItems: { readonly page: PageName; readonly icon: string; readonly label: string }[] = [
  { page: 'dashboard', icon: 'dashboard', label: 'Dashboard' },
  { page: 'analysis', icon: 'analytics', label: 'Resume Analysis' },
  { page: 'matcher', icon: 'target', label: 'Job Matcher' },
  { page: 'optimizer', icon: 'tune', label: 'ATS Optimizer' },
];

export function Sidebar({ currentPage, onNavigate, onReset }: SidebarProps) {
  return (
    <nav className="sidebar">
      {/* Brand Header */}
      <div className="sidebar-header">
        <div className="flex-row items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <div className="logo-icon-container" style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(78, 222, 163, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(78, 222, 163, 0.2)' }}>
            <span className="material-symbols-outlined text-primary" style={{ fontSize: '18px', fontVariationSettings: "'FILL' 1" }}>graphic_eq</span>
          </div>
          <h1 className="logo-title" style={{ margin: 0, lineHeight: 1 }}>Xevos</h1>
        </div>

      </div>

      {/* Main Pages Navigation */}
      <ul className="nav-links">
        {navItems.map((item) => (
          <li key={item.page} className={currentPage === item.page ? 'active' : ''}>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.page);
              }}
            >
              <span className="material-symbols-outlined" style={{ fontVariationSettings: currentPage === item.page ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ul>

      {/* Sidebar Footer Actions */}
      <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
        <button className="btn btn-primary w-full" style={{ fontSize: '12px', padding: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }} onClick={() => {
          onNavigate('analysis');
          onReset();
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '16px', marginRight: '6px' }}>refresh</span>
          New Analysis
        </button>
      </div>
    </nav>
  );
}

