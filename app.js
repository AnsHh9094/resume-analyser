/* ==========================================
   Copyright (c) 2026 Ansh (AnsHh9094). All rights reserved.
   This code is the exclusive property of Ansh.
   Unauthorized copying, modification, or distribution is strictly prohibited.
   ========================================== */
/* ==========================================
   REFRACTIVE MONOLITH - APP LOGIC & ENGINE
   ========================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ------------------------------------------
    // STATE & CONFIG
    // ------------------------------------------
    const state = {
        apiKey: '',  // API key managed by backend
        resumeText: '',
        resumeFileName: '',
        jobDescription: '',
        analysisResult: null,
        currentTab: 'score',
        isAnalyzing: false,
        loadingInterval: null
    };

    // ------------------------------------------
    // UI ELEMENTS
    // ------------------------------------------
    const elements = {
        // App Bar & Status
        apiStatusBadge: document.getElementById('api-status-badge'),
        btnSettings: document.getElementById('btn-settings'),
        btnDemoToggle: document.getElementById('btn-demo-toggle'),
        btnReset: document.getElementById('btn-reset'),
        
        // Control Panel (Left)
        uploadZone: document.getElementById('upload-zone'),
        fileInput: document.getElementById('file-input'),
        fileDetails: document.getElementById('file-details'),
        fileName: document.getElementById('file-name'),
        btnRemoveFile: document.getElementById('btn-remove-file'),
        jdTextarea: document.getElementById('jd-textarea'),
        btnAnalyze: document.getElementById('btn-analyze'),
        
        // States Displays (Right)
        stateEmpty: document.getElementById('state-empty'),
        stateLoading: document.getElementById('state-loading'),
        stateResults: document.getElementById('state-results'),
        siriCanvas: document.getElementById('siri-canvas'),
        
        // Tab Nav
        tabButtons: document.querySelectorAll('.tab-btn'),
        tabPanels: document.querySelectorAll('.tab-panel'),
        
        // Score Panel
        matchScoreProgress: document.getElementById('match-score-progress'),
        matchScoreText: document.getElementById('match-score-text'),
        scoreSummaryText: document.getElementById('score-summary-text'),
        valImpact: document.getElementById('val-impact'),
        valAts: document.getElementById('val-ats'),
        valTone: document.getElementById('val-tone'),
        barImpact: document.getElementById('bar-impact'),
        barAts: document.getElementById('bar-ats'),
        barTone: document.getElementById('bar-tone'),
        listStrengths: document.getElementById('list-strengths'),
        listWeaknesses: document.getElementById('list-weaknesses'),
        
        // Keywords Panel
        badgesMissing: document.getElementById('badges-missing'),
        badgesMatched: document.getElementById('badges-matched'),
        keywordRecommendation: document.getElementById('keyword-recommendation'),
        
        // Bullet Points Panel
        bulletsList: document.getElementById('bullets-list'),
        
        // Prep Panel
        prepQuestions: document.getElementById('prep-questions'),
        prepPitch: document.getElementById('prep-pitch'),
        btnCopyPitch: document.getElementById('btn-copy-pitch'),
        
        // Modal
        settingsModal: document.getElementById('settings-modal'),
        apiKeyInput: document.getElementById('api-key-input'),
        btnModalClose: document.getElementById('btn-modal-close'),
        btnModalCancel: document.getElementById('btn-modal-cancel'),
        btnModalSave: document.getElementById('btn-modal-save')
    };

    // Check backend server config status on load
    fetch('/api/config')
        .then(res => res.json())
        .then(data => {
            if (data.hasApiKey) {
                state.apiKey = 'configured';
            }
            updateApiStatus();
        })
        .catch(() => {
            updateApiStatus();
        });


    // ------------------------------------------
    // SIRI WAVE LOADER ENGINE (PINTEREST STYLE)
    // ------------------------------------------
    class SiriWave {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.run = false;
            this.phase = 0;
            
            // Refractive theme wave layers
            this.waves = [
                { amplitude: 1.0, speed: 0.08, color: 'rgba(0, 229, 255, 0.45)', frequency: 6 },  /* Neon Cyan */
                { amplitude: 0.6, speed: 0.05, color: 'rgba(124, 77, 255, 0.35)', frequency: 5 },  /* Deep Violet */
                { amplitude: 0.3, speed: 0.11, color: 'rgba(255, 255, 255, 0.25)', frequency: 8 },  /* Translucent White */
                { amplitude: 0.8, speed: 0.04, color: 'rgba(0, 159, 176, 0.2)', frequency: 4 },    /* Soft Cyan */
                { amplitude: 0.4, speed: 0.07, color: 'rgba(168, 171, 177, 0.15)', frequency: 7 }   /* Light Grey */
            ];
            
            this.resize();
            window.addEventListener('resize', () => this.resize());
        }
        
        resize() {
            const rect = this.canvas.getBoundingClientRect();
            const dpr = window.devicePixelRatio || 1;
            this.canvas.width = rect.width * dpr;
            this.canvas.height = rect.height * dpr;
            this.ctx.scale(dpr, dpr);
            this.width = rect.width;
            this.height = rect.height;
        }
        
        draw() {
            if (!this.run) return;
            
            this.ctx.clearRect(0, 0, this.width, this.height);
            this.ctx.globalCompositeOperation = 'screen';
            
            this.waves.forEach((w) => {
                this.ctx.beginPath();
                this.ctx.strokeStyle = w.color;
                this.ctx.lineWidth = 1.5;
                
                w.phase = (w.phase || 0) + w.speed;
                
                for (let x = 0; x < this.width; x++) {
                    const normX = (x / this.width) * 2 - 1; // normalized x coordinates from -1 to 1
                    
                    // Envelope function to pinch boundaries so waves fade out cleanly at the ends
                    const envelope = Math.pow(1 - Math.pow(normX, 2), 2);
                    
                    // Sine calculation
                    const y = this.height / 2 + 
                              Math.sin(normX * w.frequency + w.phase) * 
                              (this.height / 3.5) * 
                              w.amplitude * 
                              envelope;
                    
                    if (x === 0) {
                        this.ctx.moveTo(x, y);
                    } else {
                        this.ctx.lineTo(x, y);
                    }
                }
                this.ctx.stroke();
            });
            
            requestAnimationFrame(() => this.draw());
        }
        
        start() {
            this.run = true;
            this.draw();
        }
        
        stop() {
            this.run = false;
        }
    }

    const siriLoader = new SiriWave(elements.siriCanvas);

    // ------------------------------------------
    // NVIDIA NIM API CLIENT (via backend)
    // ------------------------------------------
    async function runLiveAnalysis(onSuccess) {
        try {
            // Route all API calls through the backend server for security
            const formData = new FormData();
            const textBlob = new Blob([state.resumeText], { type: 'text/plain' });
            formData.append('resume', textBlob, 'resume.txt');
            formData.append('jobDescription', state.jobDescription);

            const response = await fetch('/api/analyze', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'HTTP failure');
            }

            const resultObj = await response.json();
            onSuccess(resultObj);
        } catch (err) {
            console.error('Analysis API call failed:', err);
            alert(`Analysis failed: ${err.message}. Please check the backend server is running.`);
            clearInterval(state.loadingInterval);
            showState('empty');
        }
    }

    // ------------------------------------------
    // ANALYSIS STAGES TIMELINE MANAGEMENT
    // ------------------------------------------
    function setStageStatus(stageIndex, status) {
        const stageEl = document.getElementById(`stage-${stageIndex}`);
        if (!stageEl) return;

        const iconEl = stageEl.querySelector('.stage-icon');
        if (status === 'completed') {
            stageEl.className = 'stage-item completed';
            if (iconEl) iconEl.textContent = 'check_circle';
        } else if (status === 'active') {
            stageEl.className = 'stage-item active';
            if (iconEl) iconEl.textContent = 'sync';
        } else {
            stageEl.className = 'stage-item';
            if (iconEl) iconEl.textContent = 'pending';
        }
    }

    function resetStages() {
        for (let i = 0; i < 5; i++) {
            setStageStatus(i, i === 0 ? 'active' : 'pending');
        }
    }

    // ------------------------------------------
    // FILE READING & PARSING (PDF, DOCX, TXT)
    // ------------------------------------------

    // Drag & Drop event handlers
    elements.uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.uploadZone.classList.add('dragover');
    });

    elements.uploadZone.addEventListener('dragleave', () => {
        elements.uploadZone.classList.remove('dragover');
    });

    elements.uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.uploadZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });

    elements.uploadZone.addEventListener('click', () => {
        elements.fileInput.click();
    });

    elements.fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileUpload(e.target.files[0]);
        }
    });

    elements.btnRemoveFile.addEventListener('click', (e) => {
        e.stopPropagation(); // Avoid triggering parent click
        clearFile();
    });

    function handleFileUpload(file) {
        if (!file) return;
        
        const sizeMb = file.size / (1024 * 1024);
        if (sizeMb > 5) {
            alert("File size exceeds 5MB limit. Please upload a smaller resume.");
            return;
        }

        state.resumeFileName = file.name;
        elements.fileName.textContent = file.name;
        
        // Show file details overlay
        elements.fileDetails.style.display = 'flex';
        
        const fileReader = new FileReader();
        const extension = file.name.split('.').pop().toLowerCase();

        if (extension === 'pdf') {
            fileReader.onload = function() {
                const typedarray = new Uint8Array(this.result);
                parsePdf(typedarray);
            };
            fileReader.readAsArrayBuffer(file);
        } else if (extension === 'docx') {
            fileReader.onload = function() {
                const arrayBuffer = this.result;
                parseDocx(arrayBuffer);
            };
            fileReader.readAsArrayBuffer(file);
        } else {
            fileReader.onload = function() {
                state.resumeText = this.result;
            };
            fileReader.readAsText(file);
        }
    }

    function clearFile() {
        state.resumeText = '';
        state.resumeFileName = '';
        elements.fileInput.value = '';
        elements.fileDetails.style.display = 'none';
    }

    // Client-side PDF Text Parsing using PDF.js
    function parsePdf(typedarray) {
        pdfjsLib.getDocument({data: typedarray}).promise.then(pdf => {
            const maxPages = pdf.numPages;
            let countPromises = [];
            
            for (let j = 1; j <= maxPages; j++) {
                const pagePromise = pdf.getPage(j).then(page => {
                    return page.getTextContent().then(textContent => {
                        return textContent.items.map(item => item.str).join(' ');
                    });
                });
                countPromises.push(pagePromise);
            }
            
            Promise.all(countPromises).then(texts => {
                state.resumeText = texts.join('\n');
            }).catch(err => {
                console.error("PDF text extraction error:", err);
                alert("Could not extract text from PDF file. Trying raw reading.");
            });
        }).catch(err => {
            console.error("PDF loading error:", err);
            alert("Failed to parse PDF file.");
        });
    }

    // Client-side Word Docx text parsing using Mammoth
    function parseDocx(arrayBuffer) {
        mammoth.extractRawText({arrayBuffer: arrayBuffer})
            .then(result => {
                state.resumeText = result.value;
                if (result.messages && result.messages.length > 0) {
                    console.log("Mammoth warnings:", result.messages);
                }
            })
            .catch(err => {
                console.error("Mammoth DOCX extraction error:", err);
                alert("Failed to extract text from Word document.");
            });
    }

    // ------------------------------------------
    // INTERACTIVE TABS & NAVIGATION STATE
    // ------------------------------------------
    elements.tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            switchTab(tabName);
        });
    });

    function switchTab(tabName) {
        state.currentTab = tabName;
        
        // Update tabs active state
        elements.tabButtons.forEach(b => {
            if (b.getAttribute('data-tab') === tabName) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });

        // Update active panels
        elements.tabPanels.forEach(p => {
            if (p.getAttribute('id') === `panel-${tabName}`) {
                p.classList.add('active');
            } else {
                p.classList.remove('active');
            }
        });
    }

    // ------------------------------------------
    // DISPLAY STATE ROUTING
    // ------------------------------------------
    function showState(view) {
        // Stop loader if not in loading view
        if (view !== 'loading') {
            siriLoader.stop();
            if (state.loadingInterval) {
                clearInterval(state.loadingInterval);
                state.loadingInterval = null;
            }
        }

        elements.stateEmpty.style.display = 'none';
        elements.stateLoading.style.display = 'none';
        elements.stateResults.style.display = 'none';

        if (view === 'empty') {
            elements.stateEmpty.style.display = 'flex';
        } else if (view === 'loading') {
            elements.stateLoading.style.display = 'flex';
            siriLoader.start();
            resetStages();
        } else if (view === 'results') {
            elements.stateResults.style.display = 'flex';
            switchTab('score');
        }
    }

    // ------------------------------------------
    // RESULTS DRAWING & UI RENDERING
    // ------------------------------------------
    function renderResults() {
        const res = state.analysisResult;
        if (!res) return;

        // 1. Score Overview Tab
        // Render conic radial circle matching score
        elements.matchScoreProgress.style.background = `conic-gradient(var(--primary) ${res.matchScore * 3.6}deg, var(--surface-container-high) 0deg)`;
        elements.matchScoreText.innerHTML = `${res.matchScore}<span class="score-percent">%</span>`;
        elements.scoreSummaryText.textContent = res.summary || "Analysis completed.";

        // Metrics subbars
        const impactVal = res.metrics?.impact || 50;
        const atsVal = res.metrics?.ats || 50;
        const toneVal = res.metrics?.tone || 50;

        elements.valImpact.textContent = `${impactVal}/100`;
        elements.valAts.textContent = `${atsVal}/100`;
        elements.valTone.textContent = `${toneVal}/100`;

        elements.barImpact.style.width = `${impactVal}%`;
        elements.barAts.style.width = `${atsVal}%`;
        elements.barTone.style.width = `${toneVal}%`;

        // Strengths List
        elements.listStrengths.innerHTML = '';
        (res.strengths || []).forEach(str => {
            const li = document.createElement('li');
            li.innerHTML = `<span class="material-symbols-outlined text-primary">bolt</span><span>${str}</span>`;
            elements.listStrengths.appendChild(li);
        });

        // Weaknesses List
        elements.listWeaknesses.innerHTML = '';
        (res.weaknesses || []).forEach(weak => {
            const li = document.createElement('li');
            li.innerHTML = `<span class="material-symbols-outlined text-error">arrow_right</span><span>${weak}</span>`;
            elements.listWeaknesses.appendChild(li);
        });

        // 2. Keyword Lab Tab
        elements.badgesMissing.innerHTML = '';
        (res.missingKeywords || []).forEach(word => {
            const chip = document.createElement('span');
            chip.className = 'keyword-badge badge-missing';
            chip.textContent = word;
            elements.badgesMissing.appendChild(chip);
        });

        elements.badgesMatched.innerHTML = '';
        (res.matchedKeywords || []).forEach(word => {
            const chip = document.createElement('span');
            chip.className = 'keyword-badge badge-matched';
            chip.textContent = word;
            elements.badgesMatched.appendChild(chip);
        });

        // Toggle suggestion context
        if (res.missingKeywords && res.missingKeywords.length > 0) {
            elements.keywordRecommendation.textContent = `Prioritize integrating high-value missing keywords like "${res.missingKeywords.slice(0, 3).join(', ')}" into your recent projects or Skills catalog to satisfy the matching threshold of standard parser algorithms.`;
        } else {
            elements.keywordRecommendation.textContent = "Outstanding keyword calibration! Your profile matches all key conceptual markers found within the target description.";
        }

        // 3. Bullets Enhancer Tab
        elements.bulletsList.innerHTML = '';
        (res.bullets || []).forEach((bullet, index) => {
            const card = document.createElement('div');
            card.className = 'bullet-comparison-card';
            card.innerHTML = `
                <div class="bullet-block">
                    <span class="bullet-block-label orig">Original Resume Bullet</span>
                    <div class="bullet-content-container">${bullet.original}</div>
                </div>
                <div class="bullet-block">
                    <span class="bullet-block-label imp">Optimized Suggestion</span>
                    <div class="bullet-content-container improved">
                        ${bullet.improved}
                        <button class="copy-btn absolute-right btn-copy-bullet" data-index="${index}" title="Copy optimized bullet">
                            <span class="material-symbols-outlined text-sm">content_copy</span>
                        </button>
                    </div>
                </div>
                ${bullet.explanation ? `<div class="bullet-explanation">${bullet.explanation}</div>` : ''}
            `;
            elements.bulletsList.appendChild(card);
        });

        // Wire copy events for bullets
        const copyBulletBtns = elements.bulletsList.querySelectorAll('.btn-copy-bullet');
        copyBulletBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-index'));
                const textToCopy = res.bullets[idx].improved;
                navigator.clipboard.writeText(textToCopy).then(() => {
                    const icon = btn.querySelector('.material-symbols-outlined');
                    icon.textContent = 'check';
                    setTimeout(() => icon.textContent = 'content_copy', 2000);
                });
            });
        });

        // 4. Interview Prep Tab
        elements.prepQuestions.innerHTML = '';
        (res.interviewQuestions || []).forEach(q => {
            const li = document.createElement('li');
            li.textContent = q;
            elements.prepQuestions.appendChild(li);
        });

        elements.prepPitch.textContent = res.elevatorPitch || "Your elevator pitch is being generated...";
    }

    // Elevator Pitch Copy Trigger
    elements.btnCopyPitch.addEventListener('click', () => {
        const pitchText = elements.prepPitch.textContent;
        navigator.clipboard.writeText(pitchText).then(() => {
            const icon = elements.btnCopyPitch.querySelector('.material-symbols-outlined');
            icon.textContent = 'check';
            setTimeout(() => icon.textContent = 'content_copy', 2000);
        });
    });

    // ------------------------------------------
    // DEMO / MOCK DATA CONTROLLER
    // ------------------------------------------
    const mockData = {
        matchScore: 82,
        summary: "Excellent technical match showing highly compatible development skills. Structural adjustments are suggested to focus on cloud-based deployment and quantifiable project scale metrics.",
        metrics: {
            impact: 74,
            ats: 88,
            tone: 85
        },
        strengths: [
            "Demonstrated mastery of React development lifecycle and hook structures.",
            "Strong styling competencies including responsive layout frameworks.",
            "Good implementation timeline and team collaboration indicators."
        ],
        weaknesses: [
            "Lacks detailed mentions of TypeScript typing strategies.",
            "Missing quantitative scaling figures (e.g. performance optimizations, load time cuts).",
            "Project deployment frameworks (Docker, AWS) are not described in detail."
        ],
        missingKeywords: [
            "TypeScript",
            "Cloud Architecture",
            "GraphQL API",
            "Docker",
            "AWS Deployment",
            "CI/CD Pipeline"
        ],
        matchedKeywords: [
            "React",
            "JavaScript",
            "Redux Toolkit",
            "Webpack",
            "UI Components",
            "Sass",
            "Git version control",
            "Responsive Web Design"
        ],
        bullets: [
            {
                original: "Built responsive frontend pages for our e-commerce dashboard using React.",
                improved: "Architected 15+ responsive React dashboard pages, reducing overall bundle size by 28% via lazy-loading and dynamic imports.",
                explanation: "Highlights exact scale (15+ pages) and uses specific optimization metrics (28% bundle reduction)."
            },
            {
                original: "Integrated backend endpoints and managed application states.",
                improved: "Designed and implemented robust state machines using Redux Toolkit to sync with REST APIs, decreasing data refresh latency by 40%.",
                explanation: "Mentions specific tools (Redux Toolkit) and demonstrates quantifiable performance improvement (40% latency cut)."
            },
            {
                original: "Collaborated with engineers and designers to release products.",
                improved: "Partnered in a cross-functional agile team of 8 to deliver 4 major platform releases, maintaining a 98.6% sprint commitment compliance.",
                explanation: "Shows collaborative metrics (team of 8, 4 releases) and references corporate framework success (98.6% sprint SLA)."
            }
        ],
        interviewQuestions: [
            "Explain how you resolved state management bottlenecks when integrating complex dashboard datasets in your React project.",
            "Since the job description lists TypeScript as a core requirement, can you describe your strategy for implementing robust type definitions across shared web modules?",
            "Detail a scenario where you migrated or deployed a client-side frontend stack to a cloud hosting service like AWS.",
            "How do you measure and optimize rendering performance bottlenecks in a large-scale React application?",
            "Explain how you managed cross-team communications when dealing with changing UI requirements during a tight sprint release schedule."
        ],
        elevatorPitch: `Hi, I am a Passionate Frontend Engineer specializing in React and modern JavaScript architectures. Over the past few years, I've focused on building high-performance e-commerce and dashboard applications, collaborating in cross-functional teams to ship clean, responsive code.\n\nI specialize in optimizing web performance—having cut bundle sizes by up to 28%—and implementing robust state architectures. I am looking forward to bringing my UI development expertise and engineering practices to the Cloud Platform group to help build scalable, type-safe web interfaces.`
    };

    elements.btnDemoToggle.addEventListener('click', () => {
        elements.jdTextarea.value = `Position: Senior Front End Engineer (React & TypeScript) - Cloud Platform Group
Requirements:
- 5+ years of software engineering building responsive web apps
- Deep familiarity with React, JavaScript, and type-safe systems (TypeScript)
- Experience designing Redux state models or context boundaries
- Familiarity with CI/CD deployment pipelines, AWS hosting, and Docker containers
- Proven track record of performance tuning and web optimizations`;

        state.resumeText = "Senior Web Developer Resume. Core Skills: React, Redux Toolkit, Webpack, JS, CSS, responsive design. Built frontend views for client e-commerce platforms. Integrated endpoints and managed states. Worked closely with engineers and designers to launch projects.";
        state.resumeFileName = "sample_resume.pdf";
        elements.fileName.textContent = "sample_resume.pdf";
        elements.fileDetails.style.display = 'flex';

        triggerAnalysis(true);
    });

    // ------------------------------------------
    // MAIN TRIGGER ACTIONS
    // ------------------------------------------
    elements.btnAnalyze.addEventListener('click', () => {
        if (!state.resumeText) {
            alert("Please upload a resume file (PDF, DOCX, or TXT) first.");
            return;
        }
        
        state.jobDescription = elements.jdTextarea.value.trim();
        if (!state.jobDescription) {
            alert("Please paste the target job description to match your resume against.");
            return;
        }

        triggerAnalysis(false);
    });

    function triggerAnalysis(forceDemo = false) {
        showState('loading');
        
        // If forceDemo, use demo mode; otherwise try backend API
        const useDemo = forceDemo;
        
        // Start stage animation progress
        let activeStage = 0;
        state.loadingInterval = setInterval(() => {
            if (activeStage < 4) {
                setStageStatus(activeStage, 'completed');
                activeStage++;
                setStageStatus(activeStage, 'active');
            }
        }, 1000); // Progress stage every 1.0s

        const finishAnalysis = (resultData) => {
            clearInterval(state.loadingInterval);
            // Complete remaining stages in UI
            for (let i = activeStage; i < 5; i++) {
                setStageStatus(i, 'completed');
            }
            state.analysisResult = resultData;
            renderResults();
            
            // Wait 500ms so user sees final green checkmarks complete
            setTimeout(() => {
                showState('results');
            }, 500);
        };

        if (useDemo) {
            // Simulated delay for Demo Mode
            setTimeout(() => {
                finishAnalysis(mockData);
            }, 4500);
        } else {
            // Live API request
            runLiveAnalysis(finishAnalysis);
        }
    }

    elements.btnReset.addEventListener('click', () => {
        clearFile();
        elements.jdTextarea.value = '';
        state.analysisResult = null;
        showState('empty');
    });

    // ------------------------------------------
    // API CONFIGURATION MODAL HANDLERS
    // ------------------------------------------
    elements.btnSettings.addEventListener('click', () => {
        elements.settingsModal.style.display = 'flex';
    });

    elements.btnModalClose.addEventListener('click', closeModal);
    elements.btnModalCancel.addEventListener('click', closeModal);
    
    elements.btnModalSave.addEventListener('click', () => {
        // API key is now managed by the backend server
        // Settings modal kept for future configuration options
        const key = elements.apiKeyInput.value.trim();
        // API key is managed server-side via NVIDIA_API_KEY env var
        updateApiStatus();
        closeModal();
    });

    function closeModal() {
        elements.settingsModal.style.display = 'none';
    }

    function updateApiStatus() {
        if (state.apiKey) {
            elements.apiStatusBadge.querySelector('.status-indicator').className = 'status-indicator success';
            elements.apiStatusBadge.querySelector('.status-text').textContent = 'Engine Calibrated';
        } else {
            elements.apiStatusBadge.querySelector('.status-indicator').className = 'status-indicator warning';
            elements.apiStatusBadge.querySelector('.status-text').textContent = 'Demo Mode';
        }
    }
});
