import { GoogleGenerativeAI } from "@google/generative-ai";
import type { AnalysisResult } from "../types";

const MODEL_NAME = "gemini-2.5-flash";

function getGenAI(apiKey: string) {
  if (!apiKey) throw new Error("API key is required");
  return new GoogleGenerativeAI(apiKey);
}

export async function testApiKey(apiKey: string): Promise<boolean> {
  try {
    const genAI = getGenAI(apiKey);
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const result = await model.generateContent("Respond with 'OK' if you receive this.");
    return result.response.text().includes("OK");
  } catch (error) {
    console.error("Test API Key failed:", error);
    return false;
  }
}

export async function analyzeResume(
  resumeText: string,
  jobDescription: string,
  apiKey: string
): Promise<AnalysisResult> {
  const genAI = getGenAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json"
    }
  });

  const systemPrompt = `You are an expert ATS (Applicant Tracking System) optimizer and professional resume writer.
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
7. Identifying 5 key skills required for the job and rating the candidate's alignment score (0 to 100) based on the resume.`;

  const prompt = `=== RESUME TEXT ===\n${resumeText}\n\n=== JOB DESCRIPTION ===\n${jobDescription}`;

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    systemInstruction: { role: "system", parts: [{ text: systemPrompt }] }
  });

  const responseText = result.response.text();
  const data = JSON.parse(responseText);
  
  return data as AnalysisResult;
}

export async function inferJobDescription(
  resumeText: string,
  apiKey: string
): Promise<{ jobTitle: string; jobDescription: string }> {
  const genAI = getGenAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json"
    }
  });

  const prompt = `Analyze the following resume text and infer the candidate's primary target job title or field post (e.g. "Senior React Developer", "Data Scientist", "Sales Manager").
Based on this inferred title, generate a realistic, standard 5-line job description and requirements list for that role.

=== RESUME TEXT ===
${resumeText}`;

  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text());
}

export async function optimizeResume(
  resumeText: string,
  jobDescription: string,
  analysisResult: AnalysisResult,
  socialLinks: any,
  githubProjects: any,
  apiKey: string
): Promise<string> {
  const genAI = getGenAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      temperature: 0.2
    }
  });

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
9. You MUST return the complete, raw HTML string with embedded style tags. Do NOT wrap it in a JSON object. Just return the raw HTML code directly without markdown code blocks if possible.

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

  const result = await model.generateContent(prompt);
  let html = result.response.text();
  // Remove markdown block if model still outputs it
  html = html.replace(/^```html\s*/i, '').replace(/```\s*$/, '').trim();
  return html;
}
