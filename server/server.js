/* ==========================================
   Copyright (c) 2026 Ansh (AnsHh9094). All rights reserved.
   This code is the exclusive property of Ansh.
   Unauthorized copying, modification, or distribution is strictly prohibited.
   ========================================== */
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import dotenv from 'dotenv';
import Razorpay from 'razorpay';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// In-memory file storage for multer
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Razorpay configuration (env-only; never hardcode credentials)
const razorpay = (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    })
  : null;

// NVIDIA NIM API configuration
const NIM_API_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NIM_MODELS = ['meta/llama-3.1-70b-instruct', 'meta/llama-3.1-8b-instruct'];

/**
 * Reusable helper to call NVIDIA NIM API with retry logic and model failover.
 * Uses OpenAI-compatible chat completions format.
 * @param {Array} messages - Array of {role, content} message objects
 * @param {string} key - NVIDIA API key (nvapi-...)
 * @param {Array} models - Array of model names to try in order
 * @param {number} maxTokens - Maximum tokens to generate
 * @returns {string} The text content of the LLM response
 */
async function callNimApi(messages, key, models = NIM_MODELS, maxTokens = 4096) {
  let lastError = null;
  let successData = null;

  for (const model of models) {
    let retries = 2;
    while (retries >= 0 && !successData) {
      try {
        console.log(`[Backend] Attempting with model: ${model} (${retries} retries left)...`);
        const controller = new AbortController();

        const timeoutId = setTimeout(() => controller.abort(), 25000); // 25s timeout

        const response = await fetch(NIM_API_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key}`
          },
          body: JSON.stringify({
            model: model,
            messages: messages,
            temperature: 0.2,
            top_p: 0.7,
            max_tokens: maxTokens
          }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);


        if (response.ok) {
          successData = await response.json();
          break;
        }

        const errData = await response.json().catch(() => ({}));
        const errMsg = errData.error?.message || `HTTP ${response.status}`;
        lastError = new Error(errMsg);
        console.warn(`[Backend] Model ${model} failed: ${errMsg} (Status ${response.status})`);

        const isTransient = response.status === 429 || response.status === 503 || response.status >= 500;
        if (!isTransient) throw lastError;

        if (retries > 0) {
          const delay = (3 - retries) * 1500;
          console.log(`[Backend] Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      } catch (err) {
        lastError = err;
        if (err.message && (err.message.includes('API key') || err.message.includes('invalid') || err.message.includes('Unauthorized'))) {
          throw err;
        }
      }
      retries--;
    }
    if (successData) break;
    console.log(`[Backend] Failing over to next model...`);
  }

  if (!successData) {
    throw lastError || new Error('All API attempts failed.');
  }

  // Extract response text from OpenAI-compatible format
  const textResponse = successData.choices[0].message.content;
  return textResponse;
}

function normalizeAnalysisResult(data) {
  if (!data) return {};

  const matchScore = typeof data.matchScore === 'number' ? data.matchScore : (typeof data.match_score === 'number' ? data.match_score : 50);
  const summary = data.summary || data.match_summary || '';
  
  // Normalize metrics
  const rawMetrics = data.metrics || data.sub_metrics || {};
  const metrics = {
    impact: typeof rawMetrics.impact === 'number' ? rawMetrics.impact : (typeof rawMetrics.impact_score === 'number' ? rawMetrics.impact_score : 50),
    ats: typeof rawMetrics.ats === 'number' ? rawMetrics.ats : (typeof rawMetrics.ats_score === 'number' ? rawMetrics.ats_score : 50),
    tone: typeof rawMetrics.tone === 'number' ? rawMetrics.tone : (typeof rawMetrics.tone_score === 'number' ? rawMetrics.tone_score : 50)
  };

  // Normalize arrays of strings
  const strengths = Array.isArray(data.strengths) ? data.strengths : [];
  const weaknesses = Array.isArray(data.weaknesses) ? data.weaknesses : [];
  const missingKeywords = Array.isArray(data.missingKeywords) ? data.missingKeywords : (Array.isArray(data.missing_keywords) ? data.missing_keywords : []);
  const matchedKeywords = Array.isArray(data.matchedKeywords) ? data.matchedKeywords : (Array.isArray(data.matched_keywords) ? data.matched_keywords : []);
  
  // Normalize bullets
  const rawBullets = Array.isArray(data.bullets) ? data.bullets : (Array.isArray(data.optimized_bullets) ? data.optimized_bullets : []);
  const bullets = rawBullets.map((b) => ({
    original: b.original || b.originalText || b.original_bullet || b.orig || '',
    improved: b.improved || b.improvedText || b.improved_bullet || b.imp || '',
    explanation: b.explanation || b.explanationText || b.explanation_text || b.exp || ''
  }));

  // Normalize interview questions
  const interviewQuestions = Array.isArray(data.interviewQuestions) ? data.interviewQuestions : (Array.isArray(data.interview_questions) ? data.interview_questions : []);

  // Normalize elevator pitch
  const elevatorPitch = data.elevatorPitch || data.elevator_pitch || data.pitch || '';

  // Normalize skills gap
  const rawSkillsGap = Array.isArray(data.skillsGap) ? data.skillsGap : (Array.isArray(data.skills_gap) ? data.skills_gap : []);
  const skillsGap = rawSkillsGap.map((s) => ({
    name: s.name || s.skillName || s.skill || '',
    score: typeof s.score === 'number' ? s.score : (typeof s.alignmentScore === 'number' ? s.alignmentScore : 50)
  }));

  return {
    matchScore,
    summary,
    metrics,
    strengths,
    weaknesses,
    missingKeywords,
    matchedKeywords,
    bullets,
    interviewQuestions,
    elevatorPitch,
    skillsGap
  };
}

// System prompt instructing the LLM to return JSON
function buildSystemPrompt() {
  return `You are an expert ATS (Applicant Tracking System) optimizer and professional resume writer.
Analyze the provided resume text against the target job description. Focus on:
1. Scoring the overall match rate (0 to 100). Calculate this score strictly, objectively, and critically based on how well the candidate's actual skills, experience years, and qualifications match the core requirements of the job description. Do NOT default to high scores. Be extremely critical:
   - 90-100: Exceptional candidate meeting 100% of all required AND preferred criteria, with clear years of experience in the exact technologies/domains.
   - 75-89: Good candidate matching all core requirements, but might have minor gaps in secondary/preferred skills.
   - 55-74: Fair candidate who has some relevant experience but lacks multiple core requirements or has fewer years of experience than specified.
   - 30-54: Poor match with major gaps in critical technical skills, experience levels, or domain knowledge.
   - 0-29: Unrelated background or severe mismatch.
   If key languages, frameworks, or experience years are missing, deduct points heavily. E.g., if the JD requires 5 years of React experience and the resume shows only 2 years, this is a significant gap and the score MUST reflect that (e.g. max 60).
2. Breaking down sub-metrics: Impact/Results, formatting & ATS keywords, and tone/style.
3. Identifying high-priority keywords from the Job Description that are missing vs. those already present in the resume.
4. Enhancing bullet points by providing optimized rewrites with action verbs, quantifiable metrics, and clear impact (include original, optimized, and short explanations).
5. Generating top 5 interview questions specific to the gaps found.
6. Drafting a copyable 30-second elevator pitch customized to this fit.
7. Identifying 5 key skills required for the job and rating the candidate's alignment score (0 to 100) based on the resume.

You MUST respond with a single, raw JSON object. Do not include markdown code block wrappings (e.g. do NOT include \`\`\`json). The output must match this exact schema:
{
  "matchScore": number,
  "summary": "string describing the match rating overview",
  "metrics": { "impact": number, "ats": number, "tone": number },
  "strengths": ["string1", "string2", "string3"],
  "weaknesses": ["string1", "string2", "string3"],
  "missingKeywords": ["keyword1", "keyword2", "keyword3"],
  "matchedKeywords": ["keyword1", "keyword2", "keyword3"],
  "bullets": [{ "original": "text", "improved": "text", "explanation": "text" }],
  "interviewQuestions": ["question1", "question2", "question3", "question4", "question5"],
  "elevatorPitch": "synthesized elevator pitch text",
  "skillsGap": [{ "name": "Skill Name", "score": number }]
}`;
}

// Check configuration status
app.get('/api/config', (req, res) => {
  res.json({
    hasApiKey: !!process.env.NVIDIA_API_KEY
  });
});

// Test API key validity
app.post('/api/test-key', async (req, res) => {
  const key = req.body.key || process.env.NVIDIA_API_KEY;
  if (!key) {
    return res.status(400).json({ error: 'No API key provided or configured' });
  }

  try {
    const messages = [{ role: 'user', content: 'Respond with the word "OK" if you receive this.' }];
    await callNimApi(messages, key);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Razorpay create order endpoint for ₹70 Lifetime Access
app.post('/api/create-order', async (req, res) => {
  if (!razorpay) {
    return res.status(503).json({ error: 'Payments are not available right now.' });
  }
  try {
    const options = {
      amount: 7000, // amount in the smallest currency unit (paise for INR) -> 70 * 100 = 7000
      currency: "INR",
      receipt: "receipt_order_" + Date.now(),
    };
    
    const order = await razorpay.orders.create(options);
    if (!order) return res.status(500).send("Some error occured");
    
    res.json(order);
  } catch (error) {
    console.error('Razorpay Error:', error);
    res.status(500).json({ error: error.message || 'Failed to create order' });
  }
});

// Infer target job description from resume
app.post('/api/infer-job', async (req, res) => {
  try {
    const { resumeText } = req.body;
    const key = process.env.NVIDIA_API_KEY;

    if (!key) {
      return res.status(400).json({ error: 'API key is missing.' });
    }

    if (!resumeText) {
      return res.status(400).json({ error: 'Resume text is required.' });
    }

    const prompt = `Analyze the following resume text and infer the candidate's primary target job title or field post (e.g. "Senior React Developer", "Data Scientist", "Sales Manager").
Based on this inferred title, generate a realistic, standard 5-line job description and requirements list for that role.
You MUST respond with a single, raw JSON object. Do not include markdown code block wrapping. Use this exact schema:
{
  "jobTitle": "inferred job title",
  "jobDescription": "Position: Inferred Title\\nRequirements:\\n- Requirement 1\\n- Requirement 2\\n- Requirement 3\\n- Requirement 4\\n- Requirement 5"
}

=== RESUME TEXT ===
${resumeText}`;

    const messages = [
      { role: 'system', content: 'You are a career expert. You MUST respond with a single, raw JSON object. Do not include markdown code block wrapping.' },
      { role: 'user', content: prompt }
    ];

    const textResponse = await callNimApi(messages, key);
    const cleanJsonText = textResponse.replace(/^```json\s*/, '').replace(/```\s*$/, '').trim();
    res.json(JSON.parse(cleanJsonText));

  } catch (error) {
    console.error('Job inference error:', error);
    res.status(500).json({ error: error.message || 'Failed to auto-generate job target.' });
  }
});


// Optimize resume completely to HTML
app.post('/api/optimize-resume', async (req, res) => {
  try {
    const { resumeText, jobDescription, analysisResult, socialLinks, githubProjects } = req.body;
    const key = process.env.NVIDIA_API_KEY;

    if (!key) {
      return res.status(400).json({ error: 'API key is missing.' });
    }

    if (!resumeText || !jobDescription || !analysisResult) {
      return res.status(400).json({ error: 'Resume text, job description, and analysis results are required.' });
    }

    const { missingKeywords = [], matchedKeywords = [], bullets = [], strengths = [], weaknesses = [] } = analysisResult;

    const prompt = `You are a professional resume writer and ATS (Applicant Tracking System) optimization expert.
Rewrite the candidate's resume to make it 100% ATS-optimized and custom-tailored for the target job description.

Guidelines:
1. Integrate the matched and missing keywords naturally.
2. Replace original bullet points with the improved, high-impact bullet points from the analysis.
3. Address the strengths and weaknesses identified (e.g. if a weakness is "missing AWS cloud experience", add a realistic section or bullet emphasizing any related experience or study).
4. Organize standard resume sections: Contact Info (Header), Professional Summary, Technical Skills (categorized, highlighting target keywords), Professional Experience (with the optimized bullet points), Projects (showing the synced GitHub projects), Education, and Certifications.
5. You MUST return a professionally formatted, single-column HTML resume inside a <style> tag containing all custom embedded CSS styles.
6. The design must be extremely clean, modern, and print-ready:
   - Use professional fonts (e.g., system-ui, Arial, Georgia).
   - Use HSL tailored colors or subtle slate accents (e.g., #0f172a for text-primary, #64748b for text-muted, #0284c7 for section lines).
   - Sections must have thin borders or divider lines to structure them.
   - Use proper print margins (e.g., 0.5in to 0.75in) and standard line heights (e.g., 1.4 to 1.5).
   - Add a class .pdf-page or wrap content inside a clean container so it looks beautiful on letter/A4 paper when compiled by html2pdf.
7. You MUST inject the provided social links as actual, clickable HTML <a> tags in the header / contact information section. Use target="_blank" so they open in a new window. Do NOT use blank, dead placeholders or plain text if a link is provided.
8. If GitHub projects are provided, you MUST sync them into a "Projects" or "Technical Projects" section. Each project should list the project name, description, primary language, stars if any, and a clickable link (using <a> with target="_blank") back to its repository.
9. You MUST return the complete, raw HTML string with embedded style tags. Do NOT wrap it in a JSON object. Just return the raw HTML code directly.

=== ORIGINAL RESUME ===
${resumeText}

=== TARGET JOB DESCRIPTION ===
${jobDescription}

=== MATCING HIGHLIGHTS ===
- Matched Keywords: ${matchedKeywords.join(', ')}
- Missing Keywords to Integrate: ${missingKeywords.join(', ')}
- Strengths to Emphasize: ${strengths.join('; ')}
- Weaknesses to Address: ${weaknesses.join('; ')}
- Bullet point upgrades to integrate:
${bullets.map((b) => `- Original: "${b.original}"\n  Upgrade to: "${b.improved}"`).join('\n')}

=== CUSTOM SOCIAL LINKS TO INJECT (Header) ===
${socialLinks ? JSON.stringify(socialLinks, null, 2) : 'None provided'}

=== SELECTED GITHUB PROJECTS TO SYNC ===
${githubProjects && githubProjects.length > 0 ? JSON.stringify(githubProjects, null, 2) : 'None provided'}
`;

    const messages = [
      { role: 'system', content: 'You are a professional resume writer and ATS optimization expert. You MUST respond with only the raw HTML code. Do not wrap in markdown blocks or JSON.' },
      { role: 'user', content: prompt }
    ];

    // Use higher max_tokens for full HTML resume output
    const textResponse = await callNimApi(messages, key, NIM_MODELS, 8192);
    const cleanHtml = textResponse.replace(/^```html\s*/i, '').replace(/```\s*$/, '').trim();
    res.json({ optimizedHtml: cleanHtml });


  } catch (error) {
    console.error('Resume optimization error:', error);
    res.status(500).json({ error: error.message || 'Failed to optimize resume.' });
  }
});


// Main resume parsing + analysis route
app.post('/api/analyze', upload.single('resume'), async (req, res) => {
  try {
    const { jobDescription } = req.body;
    const key = process.env.NVIDIA_API_KEY;

    if (!key) {
      return res.status(400).json({ error: 'API key is missing. Please configure NVIDIA_API_KEY in server .env.' });
    }

    if (!jobDescription) {
      return res.status(400).json({ error: 'Job description is required.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Resume file is required.' });
    }

    let resumeText = '';
    const filename = req.file.originalname.toLowerCase();

    // Parse file based on extension
    if (filename.endsWith('.pdf')) {
      try {
        const pdfData = await pdfParse(req.file.buffer);
        resumeText = pdfData.text;
      } catch (err) {
        console.error('PDF parsing error:', err);
        return res.status(400).json({ error: 'Failed to parse PDF file. Ensure it is not password protected or corrupted.' });
      }
    } else if (filename.endsWith('.docx')) {
      try {
        const docxData = await mammoth.extractRawText({ buffer: req.file.buffer });
        resumeText = docxData.value;
      } catch (err) {
        console.error('DOCX parsing error:', err);
        return res.status(400).json({ error: 'Failed to parse Word document.' });
      }
    } else {
      // Fallback: Read as UTF-8 text
      resumeText = req.file.buffer.toString('utf8');
    }

    if (!resumeText.trim()) {
      return res.status(400).json({ error: 'Extracted resume text is empty.' });
    }

    // Call NVIDIA NIM API with system prompt and user content
    const systemPrompt = buildSystemPrompt();

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `=== RESUME TEXT ===\n${resumeText}\n\n=== JOB DESCRIPTION ===\n${jobDescription}` }
    ];

    const textResponse = await callNimApi(messages, key);
    const cleanJsonText = textResponse
      .replace(/^```json\s*/, '')
      .replace(/```\s*$/, '')
      .trim();

    const result = JSON.parse(cleanJsonText);
    res.json(normalizeAnalysisResult(result));

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: error.message || 'An unexpected error occurred during analysis.' });
  }
});

app.listen(PORT, () => {
  console.log(`Xevos backend running on http://localhost:${PORT}`);
});
