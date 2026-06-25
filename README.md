# AI Resume Analyzer (Refractive Monolith Style)

A gorgeous, responsive single-page web application that parses resume files and analyzes them against job descriptions using the Google Gemini API. It runs 100% in the client's browser, ensuring privacy for resume data and API keys.

## Features

1. **Local Resume Parsing**: Supporting PDF, DOCX, and TXT resumes directly parsed within the client-side browser using PDF.js and Mammoth.js.
2. **Refractive Monolith Aesthetic**: Deep dark mode, animated background depth blobs, and glassmorphism styling parameters.
3. **Siri Wave Loader**: A gorgeous animated canvas drawing morphing cyan and purple sine waves during analysis.
4. **Interactive Dashboard**:
   - **Score Overview**: Match score percentages, rating metrics, strengths, and weaknesses.
   - **ATS Keywords**: High-priority missing keywords and matched keywords.
   - **Bullet Enhancer**: Action-oriented resume bullet optimization with one-click copy.
   - **Interview Prep**: Customized behavioral questions and a personalized elevator pitch.
5. **Private API Key Management**: Store your Gemini API key securely in your browser's local storage.
6. **Instant Demo Mode**: Test the layout and interface immediately using pre-generated high-quality mock data.

## Getting Started

### Prerequisites

You need [Node.js](https://nodejs.org/) installed to run the local server.

### Launching the App

1. Install dependencies and start the development server:
   ```bash
   npm run dev
   ```
2. The browser will automatically open to `http://localhost:3000`.

### Configure Gemini API Key

1. Click on the settings gear icon in the top right header.
2. Enter your **Gemini API Key** (obtainable from Google AI Studio).
3. The key is saved locally in your browser.

## Contributors

- **Ansh (AnsHh9094)** - Lead Developer and Permanent Contributor.

## Copyright and Ownership

&copy; 2026 **Ansh (AnsHh9094)**. All rights reserved. 
This repository and its source code are the intellectual property of Ansh. Unauthorized copying, modification, distribution, or use of this repository is strictly prohibited.
