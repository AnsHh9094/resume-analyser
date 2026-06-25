import { useRef, useCallback, useState, useEffect } from 'react';

interface AnalyzeControlProps {
  readonly resumeFileName: string;
  readonly jobDescription: string;
  readonly onResumeChange: (text: string, name: string, file: File | null) => void;
  readonly onJobDescriptionChange: (text: string) => void;
  readonly onAnalyze: () => void;
}

export function AnalyzeControl({
  resumeFileName,
  jobDescription,
  onResumeChange,
  onJobDescriptionChange,
  onAnalyze,
}: AnalyzeControlProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileOver, setFileOver] = useState(false);
  const [showFileDetails, setShowFileDetails] = useState(!!resumeFileName);
  const [typedText, setTypedText] = useState('');

  const statusMessage = 'Awaiting document input. Neural models loaded. Ready for semantic extraction and ATS formatting analysis...';

  useEffect(() => {
    let index = 0;
    setTypedText('');
    const interval = setInterval(() => {
      setTypedText((prev) => prev + statusMessage.charAt(index));
      index++;
      if (index >= statusMessage.length) {
        clearInterval(interval);
      }
    }, 30);
    return () => clearInterval(interval);
  }, []);

  // Update showFileDetails state if resumeFileName changes externally
  useEffect(() => {
    setShowFileDetails(!!resumeFileName);
  }, [resumeFileName]);

  const handleFile = useCallback(
    (file: File) => {
      const sizeMb = file.size / (1024 * 1024);
      if (sizeMb > 5) {
        alert('File size exceeds 5MB limit. Please upload a smaller resume.');
        return;
      }

      const extension = file.name.split('.').pop()?.toLowerCase();
      const reader = new FileReader();

      if (extension === 'pdf') {
        reader.onload = function () {
          const typedarray = new Uint8Array(this.result as ArrayBuffer);
          pdfjsLib.getDocument({ data: typedarray }).promise.then((pdf) => {
            const promises: Promise<string>[] = [];
            for (let j = 1; j <= pdf.numPages; j++) {
              promises.push(
                pdf.getPage(j).then((page) =>
                  page.getTextContent().then((tc) => tc.items.map((item: { str: string }) => item.str).join(' '))
                )
              );
            }
            Promise.all(promises)
              .then((texts) => {
                onResumeChange(texts.join('\n'), file.name, file);
                setShowFileDetails(true);
              })
              .catch((err) => {
                console.error('PDF text extraction error:', err);
                alert('Could not extract text from PDF file.');
              });
          });
        };
        reader.readAsArrayBuffer(file);
      } else if (extension === 'docx') {
        reader.onload = function () {
          const arrayBuffer = this.result as ArrayBuffer;
          mammoth.extractRawText({ arrayBuffer }).then((result) => {
            onResumeChange(result.value, file.name, file);
            setShowFileDetails(true);
          });
        };
        reader.readAsArrayBuffer(file);
      } else {
        reader.onload = function () {
          onResumeChange(this.result as string, file.name, file);
          setShowFileDetails(true);
        };
        reader.readAsText(file);
      }
    },
    [onResumeChange]
  );

  const clearFile = useCallback(() => {
    onResumeChange('', '', null);
    setShowFileDetails(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [onResumeChange]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setFileOver(false);
      if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
    },
    [handleFile]
  );

  return (
    <div className="flex-col w-full" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Hero Header matching cinematic_flow.html */}
      <div className="mb-2">
        <h1 className="logo-title" style={{ fontSize: '32px', marginBottom: '8px', fontFamily: 'var(--font-headline)', color: 'var(--text-primary)' }}>Resume Intelligence</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
          Upload your document. Our neural engine will parse structure, quantify impact, and map semantic relevance against target ATS profiles.
        </p>
      </div>

      {/* Central Upload Card */}
      <div
        className={`upload-zone ${fileOver ? 'dragover' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setFileOver(true);
        }}
        onDragLeave={() => setFileOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files?.length) handleFile(e.target.files[0]);
          }}
        />
        {showFileDetails ? (
          <div className="file-details-cinematic" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'rgba(78, 222, 163, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(78, 222, 163, 0.2)' }}>
              <span className="material-symbols-outlined text-primary text-3xl">task_alt</span>
            </div>
            <p className="upload-text" style={{ color: 'var(--primary)', fontWeight: 700, margin: 0 }}>Resume Uploaded Successfully</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', backgroundColor: 'var(--surface-container-high)', borderRadius: 'var(--radius-default)', border: '1px solid var(--border-ghost)' }}>
              <span className="material-symbols-outlined text-primary" style={{ fontSize: '18px' }}>description</span>
              <span className="file-name" style={{ fontSize: '13px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{resumeFileName}</span>
              <button
                type="button"
                className="remove-file-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  clearFile();
                }}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '2px', borderRadius: '50%' }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(78, 222, 163, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(78, 222, 163, 0.2)', boxShadow: '0 0 30px rgba(78, 222, 163, 0.1)' }}>
              <span className="material-symbols-outlined text-4xl text-primary" style={{ fontSize: '36px' }}>cloud_upload</span>
            </div>
            <h2 className="empty-title" style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', marginTop: '16px' }}>Initialize Analysis</h2>
            <p className="upload-subtext" style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '380px', textAlign: 'center', lineHeight: 1.5 }}>Drag & drop PDF, DOCX, or TXT. Secure processing. No data retention.</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn btn-primary" type="button" style={{ padding: '8px 16px', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Browse Files
              </button>
              <button className="btn btn-secondary" type="button" style={{ padding: '8px 16px', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }} onClick={(e) => e.stopPropagation()}>
                Paste URL
              </button>
            </div>
          </>
        )}
      </div>

      {/* Target Job Profile Input card */}
      <div className="glass-panel" style={{ padding: '20px', border: '1px solid var(--border-ghost)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label className="input-label" htmlFor="jd-textarea" style={{ fontSize: '12px', letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: 0 }}>
            Target Alignment Profile
          </label>
          <span className="material-symbols-outlined text-secondary" style={{ fontSize: '18px' }}>target</span>
        </div>
        <textarea
          id="jd-textarea"
          className="jd-textarea"
          placeholder="Paste the target job description here to align the analysis engine..."
          value={jobDescription}
          onChange={(e) => onJobDescriptionChange(e.target.value)}
          style={{ minHeight: '120px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-ghost)', borderRadius: 'var(--radius-default)', padding: '12px', color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontSize: '13px', resize: 'none', width: '100%', margin: 0 }}
        />
      </div>

      {/* Analyze Button */}
      <button 
        className="btn btn-primary w-full group relative overflow-hidden emerald-bloom" 
        onClick={onAnalyze}
        style={{ padding: '16px', borderRadius: '12px', fontSize: '14px', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700, display: 'flex', justifyContent: 'center', alignItems: 'center' }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
          <span>Initialize Analysis</span>
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
        </span>
      </button>

      {/* System Status typing console */}
      <div className="glass-panel" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', backgroundColor: 'var(--secondary)' }} />
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
          <span className="material-symbols-outlined text-secondary animate-pulse" style={{ fontVariationSettings: "'FILL' 1", marginTop: '2px' }}>neurology</span>
          <div>
            <h4 style={{ fontFamily: 'var(--font-headline)', fontSize: '11px', fontWeight: 700, color: 'var(--secondary)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '8px', marginTop: 0 }}>System Status</h4>
            <p className="typing-cursor" style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6, margin: 0 }}>
              {typedText}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

declare const pdfjsLib: {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (params: { data: Uint8Array }) => { promise: Promise<PDFDocumentProxy> };
};

interface PDFDocumentProxy {
  numPages: number;
  getPage: (num: number) => Promise<{
    getTextContent: () => Promise<{ items: { str: string }[] }>;
  }>;
}

declare const mammoth: {
  extractRawText: (params: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
};
