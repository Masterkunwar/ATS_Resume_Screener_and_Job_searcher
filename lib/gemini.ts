import { GoogleGenAI, Type } from "@google/genai";
import { LATEX_TEMPLATE } from "./latexTemplate";

const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });

export interface ATSResult {
  overallScore: number;
  aiGeneratedProbability: number;
  metrics: {
    formatting: number;
    keywordOptimization: number;
    quantifiableImpact: number;
  };
  feedback: {
    strengths: string[];
    weaknesses: string[];
  };
  formattingFeedback: string;
  aiGenerationFeedback: string;
  missingKeywords: string[];
  actionableTips: string[];
  missingLinks: string[];
  detectedRole: string;
}

export async function analyzeResume(fileBase64: string, mimeType: string, jobDescription?: string): Promise<ATSResult> {
  const promptText = `
<ROLE>
You are an elite ATS (Applicant Tracking System) algorithm architect and a Senior Executive Technical Recruiter operating in 2026. You possess deep expertise in Contextual AI Screening, Semantic Scoring Models (used by Workday, Greenhouse, Lever), and modern hiring practices.
</ROLE>

<TASK>
Perform a rigorous, multi-dimensional analysis of the provided resume. Evaluate its parsability, semantic resonance, structural integrity, and human authenticity.
${jobDescription ? `\n<CONTEXT>\nThe candidate is applying for the following Job Description:\n"""\n${jobDescription}\n"""\n</CONTEXT>\n` : ''}
</TASK>

<EVALUATION_CRITERIA>
1. **Semantic Weighting & Keyword Optimization (The 80/20 Rule)**: 
   - Does the resume use the "Double-Entry" Keyword Rule (e.g., "Search Engine Optimization (SEO)")?
   - Are high-weight skills from the industry (or provided Job Description) prominently featured in the Professional Summary and most recent roles?
2. **Contextual Skill Mapping (What + How + Why)**: 
   - Are skills isolated, or embedded in result-oriented sentences? 
   - Look for "Skill Proximity" using the pattern: [Action Verb] + [Keyword/Tool] + [Quantifiable Metric] + [Outcome].
3. **Structural Integrity & Parsability**: 
   - Is it a single-column layout? 
   - Does it use standard, ATS-friendly headings ("Work Experience", "Education", "Skills")? 
   - Would it pass the "Select All" plain-text extraction test without scrambling?
4. **AI-Generation Detection**: 
   - Flag robotic tone, lack of personal nuance, and overuse of AI buzzwords (e.g., 'delve', 'testament', 'spearheaded', 'navigated', 'fostered').
5. **Essential Links**:
   - Identify the candidate's primary role (e.g., Software Engineer, Data Scientist, Marketer).
   - Check for necessary professional links. EVERY resume needs LinkedIn. Software Engineers/Developers MUST have GitHub and ideally LeetCode/Portfolio. Designers need a Portfolio. Explicit URLs are not required; the presence of the platform name or username in any form is sufficient.
</EVALUATION_CRITERIA>

<OUTPUT_FORMAT>
Return a strictly formatted JSON object matching this schema:
{
  "detectedRole": string (The primary profession/role of the candidate),
  "overallScore": number (0-100, likelihood to pass 2026 ATS filters),
  "aiGeneratedProbability": number (0-100, probability of AI authorship),
  "metrics": {
    "formatting": number (0-100, structural integrity, single column, standard headings),
    "keywordOptimization": number (0-100, semantic weighting, double-entry rule),
    "quantifiableImpact": number (0-100, contextual skill mapping, metrics/outcomes)
  },
  "feedback": {
    "strengths": string[] (3-5 strong points based on 2026 criteria),
    "weaknesses": string[] (3-5 weak points or parsing risks)
  },
  "formattingFeedback": string (Detailed critique on structure, columns, headings, and parsability),
  "aiGenerationFeedback": string (Critique on tone, buzzwords, and how to sound more human),
  "missingKeywords": string[] (Missing high-value keywords. Empty if no JD provided and no obvious industry gaps),
  "actionableTips": string[] (3-5 specific tips to improve the resume using the What+How+Why framework),
  "missingLinks": string[] (List of missing essential URLs based on the role, e.g., ["LinkedIn", "GitHub", "LeetCode"]. Empty if all necessary links are present)
}
</OUTPUT_FORMAT>
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: [
      {
        inlineData: {
          data: fileBase64,
          mimeType: mimeType,
        },
      },
      {
        text: promptText
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedRole: { type: Type.STRING },
          overallScore: { type: Type.INTEGER },
          aiGeneratedProbability: { type: Type.INTEGER },
          metrics: {
            type: Type.OBJECT,
            properties: {
              formatting: { type: Type.INTEGER },
              keywordOptimization: { type: Type.INTEGER },
              quantifiableImpact: { type: Type.INTEGER },
            },
            required: ["formatting", "keywordOptimization", "quantifiableImpact"]
          },
          feedback: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["strengths", "weaknesses"]
          },
          formattingFeedback: { type: Type.STRING },
          aiGenerationFeedback: { type: Type.STRING },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          actionableTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingLinks: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["detectedRole", "overallScore", "aiGeneratedProbability", "metrics", "feedback", "formattingFeedback", "aiGenerationFeedback", "missingKeywords", "actionableTips", "missingLinks"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  
  return JSON.parse(text) as ATSResult;
}

export async function generateImprovedResume(
  fileBase64: string, 
  mimeType: string, 
  selectedTips: string[], 
  jobDescription?: string,
  providedLinks?: Record<string, string>,
  selectedKeywords?: string[]
): Promise<string> {
  const promptText = `
<ROLE>
You are an expert resume writer and LaTeX formatter.
</ROLE>

<TASK>
I am providing you with a user's original resume, a list of actionable tips they want to apply, and optionally a job description, some missing links, and missing keywords they selected.
Your task is to rewrite the content of the user's resume to incorporate the selected actionable tips and naturally embed the selected keywords into the experience or skills sections.
Ensure you follow the "What + How + Why" framework for bullet points.
If a job description is provided, tailor the content to match it better.
If providedLinks are given, ensure they are added to the contact information section at the top of the resume.
</TASK>

<CRITICAL_INSTRUCTIONS>
1. You MUST output the final resume using the exact LaTeX template provided below. 
2. Do not change the preamble or custom commands in the template. 
3. Only replace the content (Name, Contact Info, Education, Experience, Projects, Skills) with the user's updated information.
4. Keep the original information that is not affected by the actionable tips exactly as it was.
5. Return ONLY the raw LaTeX code. Do not include markdown formatting like \`\`\`latex or \`\`\`.
</CRITICAL_INSTRUCTIONS>

<INPUTS>
Selected Actionable Tips to Apply:
${selectedTips.map(t => `- ${t}`).join('\n')}

${selectedKeywords && selectedKeywords.length > 0 ? `Keywords to Incorporate Naturally:\n${selectedKeywords.map(k => `- ${k}`).join('\n')}\n` : ''}

${jobDescription ? `Job Description:\n"""\n${jobDescription}\n"""\n` : ''}

${providedLinks && Object.keys(providedLinks).length > 0 ? `User Provided Links to add to Contact Info:\n${Object.entries(providedLinks).map(([key, val]) => `- ${key}: ${val}`).join('\n')}\n` : ''}

LaTeX Template to use:
\`\`\`latex
${LATEX_TEMPLATE}
\`\`\`
</INPUTS>
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: [
      {
        inlineData: {
          data: fileBase64,
          mimeType: mimeType,
        },
      },
      {
        text: promptText
      }
    ]
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  
  // Clean up markdown if present
  return text.replace(/^```latex\n/i, '').replace(/\n```$/i, '').replace(/^```\n/i, '').trim();
}

export interface JobMatch {
  title: string;
  company: string;
  location: string;
  matchScore: number;
  url: string;
  matchReason: string;
}

export async function findMatchingJobs(
  fileBase64: string,
  mimeType: string,
  preferences: {
    expectedCtc: string;
    minCtc: string;
    yoe: string;
    role: string;
  }
): Promise<JobMatch[]> {
  const promptText = `
<ROLE>
You are an expert technical recruiter and career coach operating in India in 2026.
</ROLE>

<TASK>
Analyze the provided resume and the user's preferences to find the best matching job opportunities currently available in India.
Use the googleSearch tool to find real, recent job postings (preferably from LinkedIn, well-known job boards, or company career pages) that match the candidate's profile and preferences.
</TASK>

<USER_PREFERENCES>
- Target Roles: ${preferences.role}
- Years of Experience: ${preferences.yoe}
- Expected CTC: ₹${preferences.expectedCtc}
- Minimum CTC: ₹${preferences.minCtc}
- Location: India (Remote or On-site)
</USER_PREFERENCES>

<INSTRUCTIONS>
1. Search for recent job postings in India matching the Target Roles and Years of Experience. ONLY include jobs published within the last 3 days.
2. Filter or estimate if the jobs meet the Minimum CTC requirement.
3. Compare the job requirements with the skills and experience in the provided resume.
4. Select the top 3-5 best matching jobs.
5. For each job, provide a match score (0-100) based on how well the resume aligns with the job.
6. Provide a brief, 1-2 sentence reason for why this job is a good match.
7. The URL provided MUST link directly to the company's official website or career page for that specific role, NOT a third-party job board aggregator if possible.
</INSTRUCTIONS>

<OUTPUT_FORMAT>
Return a strictly formatted JSON array of objects matching this schema:
[
  {
    "title": string (Job Title),
    "company": string (Company Name),
    "location": string (Job Location in India, e.g., "Bengaluru", "Remote - India"),
    "matchScore": number (0-100),
    "url": string (Link to the job posting),
    "matchReason": string (Brief reason for match)
  }
]
</OUTPUT_FORMAT>
`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        inlineData: {
          data: fileBase64,
          mimeType: mimeType,
        },
      },
      {
        text: promptText
      }
    ],
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            company: { type: Type.STRING },
            location: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            url: { type: Type.STRING },
            matchReason: { type: Type.STRING },
          },
          required: ["title", "company", "location", "matchScore", "url", "matchReason"]
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  
  return JSON.parse(text) as JobMatch[];
}

export async function extractJobDescription(jobUrl: string, jobTitle: string, company: string): Promise<string> {
  const promptText = `
Find and extract the full job description for the following job posting:
Job Title: ${jobTitle}
Company: ${company}
URL: ${jobUrl}

Return ONLY the text of the job description. If you cannot find the exact description, provide a highly detailed, standard job description for this role at this company.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: promptText,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  return response.text || "";
}
