import { useState, useEffect } from 'react';

interface SettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSave: (key: string) => void;
}

export function SettingsModal({ isOpen, onClose, onSave }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    if (isOpen) {
      const storedKey = localStorage.getItem('gemini_api_key') || '';
      setApiKey(storedKey);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(apiKey.trim());
    onClose();
  };

  return (
    <div className="modal-overlay" style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div className="modal-content" style={{
        backgroundColor: '#111827', padding: '24px', borderRadius: '8px',
        width: '90%', maxWidth: '400px', border: '1px solid #374151'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '16px', color: '#f3f4f6' }}>Configure Gemini API</h2>
        <p style={{ fontSize: '14px', color: '#9ca3af', marginBottom: '16px' }}>
          Enter your Google Gemini API key. It will be stored locally in your browser and used for all analysis tasks.
        </p>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="AIza..."
          style={{
            width: '100%', padding: '10px', borderRadius: '4px',
            border: '1px solid #4b5563', backgroundColor: '#1f2937',
            color: '#f9fafb', marginBottom: '20px', boxSizing: 'border-box'
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button onClick={onClose} style={{
            padding: '8px 16px', borderRadius: '4px', border: '1px solid #4b5563',
            backgroundColor: 'transparent', color: '#d1d5db', cursor: 'pointer'
          }}>Cancel</button>
          <button onClick={handleSave} style={{
            padding: '8px 16px', borderRadius: '4px', border: 'none',
            backgroundColor: '#0284c7', color: 'white', cursor: 'pointer'
          }}>Save Key</button>
        </div>
      </div>
    </div>
  );
}
