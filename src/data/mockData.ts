import type { AnalysisResult } from '../types';

export const demoJobDescription = `Position: Senior Front End Engineer (React & TypeScript) - Cloud Platform Group
Requirements:
- 5+ years of software engineering building responsive web apps
- Deep familiarity with React, JavaScript, and type-safe systems (TypeScript)
- Experience designing Redux state models or context boundaries
- Familiarity with CI/CD deployment pipelines, AWS hosting, and Docker containers
- Proven track record of performance tuning and web optimizations`;

export const demoResumeText =
  "Senior Web Developer Resume. Core Skills: React, Redux Toolkit, Webpack, JS, CSS, responsive design. Built frontend views for client e-commerce platforms. Integrated endpoints and managed states. Worked closely with engineers and designers to launch projects.";

export const mockAnalysisResult: AnalysisResult = {
  matchScore: 82,
  summary:
    "Excellent technical match showing highly compatible development skills. Structural adjustments are suggested to focus on cloud-based deployment and quantifiable project scale metrics.",
  metrics: {
    impact: 74,
    ats: 88,
    tone: 85,
  },
  strengths: [
    "Demonstrated mastery of React development lifecycle and hook structures.",
    "Strong styling competencies including responsive layout frameworks.",
    "Good implementation timeline and team collaboration indicators.",
  ],
  weaknesses: [
    "Lacks detailed mentions of TypeScript typing strategies.",
    "Missing quantitative scaling figures (e.g. performance optimizations, load time cuts).",
    "Project deployment frameworks (Docker, AWS) are not described in detail.",
  ],
  missingKeywords: [
    "TypeScript",
    "Cloud Architecture",
    "GraphQL API",
    "Docker",
    "AWS Deployment",
    "CI/CD Pipeline",
  ],
  matchedKeywords: [
    "React",
    "JavaScript",
    "Redux Toolkit",
    "Webpack",
    "UI Components",
    "Sass",
    "Git version control",
    "Responsive Web Design",
  ],
  bullets: [
    {
      original:
        "Built responsive frontend pages for our e-commerce dashboard using React.",
      improved:
        "Architected 15+ responsive React dashboard pages, reducing overall bundle size by 28% via lazy-loading and dynamic imports.",
      explanation:
        "Highlights exact scale (15+ pages) and uses specific optimization metrics (28% bundle reduction).",
    },
    {
      original:
        "Integrated backend endpoints and managed application states.",
      improved:
        "Designed and implemented robust state machines using Redux Toolkit to sync with REST APIs, decreasing data refresh latency by 40%.",
      explanation:
        "Mentions specific tools (Redux Toolkit) and demonstrates quantifiable performance improvement (40% latency cut).",
    },
    {
      original:
        "Collaborated with engineers and designers to release products.",
      improved:
        "Partnered in a cross-functional agile team of 8 to deliver 4 major platform releases, maintaining a 98.6% sprint commitment compliance.",
      explanation:
        "Shows collaborative metrics (team of 8, 4 releases) and references corporate framework success (98.6% sprint SLA).",
    },
  ],
  interviewQuestions: [
    "Explain how you resolved state management bottlenecks when integrating complex dashboard datasets in your React project.",
    "Since the job description lists TypeScript as a core requirement, can you describe your strategy for implementing robust type definitions across shared web modules?",
    "Detail a scenario where you migrated or deployed a client-side frontend stack to a cloud hosting service like AWS.",
    "How do you measure and optimize rendering performance bottlenecks in a large-scale React application?",
    "Explain how you managed cross-team communications when dealing with changing UI requirements during a tight sprint release schedule.",
  ],
  elevatorPitch:
    "Hi, I am a Passionate Frontend Engineer specializing in React and modern JavaScript architectures. Over the past few years, I've focused on building high-performance e-commerce and dashboard applications, collaborating in cross-functional teams to ship clean, responsive code.\n\nI specialize in optimizing web performance—having cut bundle sizes by up to 28%—and implementing robust state architectures. I am looking forward to bringing my UI development expertise and engineering practices to the Cloud Platform group to help build scalable, type-safe web interfaces.",
  skillsGap: [
    { name: 'React', score: 85 },
    { name: 'TypeScript', score: 92 },
    { name: 'Node.js', score: 40 },
    { name: 'AWS', score: 60 },
    { name: 'GraphQL', score: 15 },
  ],
};
