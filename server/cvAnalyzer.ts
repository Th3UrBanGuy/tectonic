import zlib from 'node:zlib';

export interface ParsedCvProject {
  title: string;
  summary: string;
  techStack: string[];
  url?: string;
  is_public?: boolean;
}

export interface ParsedCvExperience {
  role: string;
  org: string;
  period?: string;
  summary?: string;
  is_public?: boolean;
}

export interface ParsedCvAchievement {
  title: string;
  issuer?: string;
  date?: string;
  summary?: string;
  is_public?: boolean;
}

export interface ParsedCvProfile {
  bio: string;
  skills: string[];
  institution?: string;
  portfolio_url?: string;
  projects: ParsedCvProject[];
  experience: ParsedCvExperience[];
  achievements: ParsedCvAchievement[];
  analyzedAt: string;
  model: string;
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = /^data:([^;,]+)(?:;[^,]*)?;base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  return { mimeType: match[1].toLowerCase(), base64: match[2] };
}

/**
 * Minimal ZIP reader to extract `word/document.xml` text from a `.docx` buffer
 * without requiring extra npm dependencies (works in Node & Vercel serverless).
 */
function extractDocxText(buffer: Buffer): string {
  try {
    let offset = 0;
    while (offset + 30 <= buffer.length) {
      if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
      const compression = buffer.readUInt16LE(offset + 8);
      const compSize = buffer.readUInt32LE(offset + 18);
      const nameLen = buffer.readUInt16LE(offset + 26);
      const extraLen = buffer.readUInt16LE(offset + 28);
      const nameStart = offset + 30;
      const name = buffer.subarray(nameStart, nameStart + nameLen).toString('utf8');
      const dataStart = nameStart + nameLen + extraLen;
      const dataEnd = dataStart + compSize;
      if (compSize === 0 || dataEnd > buffer.length) break;

      if (name === 'word/document.xml') {
        const raw = buffer.subarray(dataStart, dataEnd);
        const xml =
          compression === 8
            ? zlib.inflateRawSync(raw).toString('utf8')
            : raw.toString('utf8');
        return xml
          .replace(/<w:p[^>]*>/g, '\n')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 30000);
      }
      offset = dataEnd;
    }
  } catch {
    // Fallback below
  }
  return '';
}

export async function analyzeCvWithGemini(
  fileDataUrl: string,
  fileName = 'resume.pdf',
): Promise<ParsedCvProfile> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const parsed = parseDataUrl(fileDataUrl);
  if (!parsed) {
    throw new Error('Invalid file format. Please upload a PDF, DOCX, TXT, or Image CV.');
  }

  const { mimeType, base64 } = parsed;
  const prompt = [
    'You are an engineering talent analyst at Tect0nic.',
    'Read the attached CV / Resume and extract a clean, accurate JSON profile.',
    'Return ONLY valid JSON matching this exact schema:',
    '{',
    '  "bio": "2-3 sentence dynamic professional overview tailored to their work",',
    '  "skills": ["Skill 1", "Skill 2"],',
    '  "institution": "University or college name if present, else empty string",',
    '  "portfolio_url": "GitHub/Portfolio/LinkedIn https URL if present, else empty string",',
    '  "projects": [',
    '    { "title": "Project Name", "summary": "1-2 sentence impact summary", "techStack": ["React", "Node"], "url": "" }',
    '  ],',
    '  "experience": [',
    '    { "role": "Role Title", "org": "Company or Lab", "period": "2024 - 2025", "summary": "Key work done" }',
    '  ],',
    '  "achievements": [',
    '    { "title": "Award or Certificate", "issuer": "Org", "date": "2025", "summary": "Short note" }',
    '  ]',
    '}',
  ].join('\n');

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];

  const isGeminiInlineSupported =
    mimeType === 'application/pdf' ||
    mimeType.startsWith('image/') ||
    mimeType === 'text/plain';

  if (mimeType.includes('wordprocessingml') || fileName.toLowerCase().endsWith('.docx')) {
    const docText = extractDocxText(Buffer.from(base64, 'base64'));
    if (!docText) {
      throw new Error('Could not read text from DOCX file. Please try exporting as PDF.');
    }
    parts.push({ text: `CV Content (${fileName}):\n${docText}` });
  } else if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
    const text = Buffer.from(base64, 'base64').toString('utf8').slice(0, 30000);
    parts.push({ text: `CV Content (${fileName}):\n${text}` });
  } else if (isGeminiInlineSupported) {
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: base64,
      },
    });
  } else {
    throw new Error(`Unsupported file type (${mimeType}). Please upload PDF, DOCX, TXT, PNG, or JPG.`);
  }

  const model = 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey,
  )}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const cleanJson = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const obj = JSON.parse(cleanJson) as Partial<ParsedCvProfile>;

  return {
    bio: typeof obj.bio === 'string' ? obj.bio.trim().slice(0, 1200) : '',
    skills: Array.isArray(obj.skills)
      ? obj.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 24)
      : [],
    institution: typeof obj.institution === 'string' ? obj.institution.trim().slice(0, 160) : '',
    portfolio_url:
      typeof obj.portfolio_url === 'string' && obj.portfolio_url.startsWith('http')
        ? obj.portfolio_url.trim().slice(0, 400)
        : '',
    projects: Array.isArray(obj.projects)
      ? obj.projects.slice(0, 12).map((p) => ({
          title: String(p?.title || 'Project').trim().slice(0, 120),
          summary: String(p?.summary || '').trim().slice(0, 500),
          techStack: Array.isArray(p?.techStack)
            ? p.techStack.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
            : [],
          url: typeof p?.url === 'string' && p.url.startsWith('http') ? p.url.trim() : '',
          is_public: false,
        }))
      : [],
    experience: Array.isArray(obj.experience)
      ? obj.experience.slice(0, 10).map((ex) => ({
          role: String(ex?.role || 'Contributor').trim().slice(0, 120),
          org: String(ex?.org || '').trim().slice(0, 120),
          period: typeof ex?.period === 'string' ? ex.period.trim().slice(0, 60) : '',
          summary: typeof ex?.summary === 'string' ? ex.summary.trim().slice(0, 400) : '',
          is_public: false,
        }))
      : [],
    achievements: Array.isArray(obj.achievements)
      ? obj.achievements.slice(0, 12).map((a) => ({
          title: String(a?.title || 'Achievement').trim().slice(0, 120),
          issuer: typeof a?.issuer === 'string' ? a.issuer.trim().slice(0, 120) : '',
          date: typeof a?.date === 'string' ? a.date.trim().slice(0, 40) : '',
          summary: typeof a?.summary === 'string' ? a.summary.trim().slice(0, 300) : '',
          is_public: false,
        }))
      : [],
    analyzedAt: new Date().toISOString(),
    model,
  };
}
