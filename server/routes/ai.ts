import { GoogleGenAI, Type } from '@google/genai';
import { Router, type Request, type Response } from 'express';

export const aiRouter = Router();

const VALID_DEPARTMENT_IDS = [
  'cardiology',
  'pediatrics',
  'gynecology',
  'general_physician',
  'orthopedics',
  'dermatology',
  'ent',
  'neurology',
  'gastroenterology',
  'ophthalmology',
  'dental',
  'psychiatry',
  'diabetology',
  'urology',
  'pulmonology',
  'oncology',
] as const;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleAiRouteError(res: Response, err: unknown, fallbackLabel: string): void {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'GEMINI_API_KEY_MISSING') {
    res.status(503).json({
      error:
        'Gemini AI service is not configured yet. Please ensure GEMINI_API_KEY is available in Settings > Secrets.',
    });
    return;
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    res.status(401).json({
      error:
        'Gemini API key could not be verified. Please check your API key in Settings > Secrets.',
    });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error:
        'AI request limit reached right now. Please wait a moment and try again.',
    });
    return;
  }
  console.error(`[DocRxFind AI] ${fallbackLabel}:`, err);
  res.status(500).json({
    error: 'Could not reach DocRxFind AI right now. Please try again in a moment.',
  });
}

// POST /api/ai/symptom-check — Bilingual (English + Bengali) AI Symptom Triage
aiRouter.post('/ai/symptom-check', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
      district?: string;
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!userMessage || userMessage.length < 2) {
      res.status(400).json({ error: 'Please describe your symptoms first.' });
      return;
    }

    const district =
      typeof body.district === 'string' && body.district.trim()
        ? body.district.trim().slice(0, 60)
        : 'Kolkata';

    const historySlice = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const historyPrompt = historySlice
      .map((item) => `${item.role === 'user' ? 'Patient' : 'AI Doctor Babu'}: ${item.text}`)
      .join('\n');

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `${historyPrompt ? `Previous conversation:\n${historyPrompt}\n\n` : ''}Patient location: ${district}, West Bengal, India.\nCurrent symptoms / question: ${userMessage}`,
      config: {
        systemInstruction: `You are "AI ডাক্তার বাবু (AI Doctor Babu)", the trusted bilingual (Bengali + English) healthcare triage assistant inside DocRxFind ("Find Doctors and Medicines Near You") for patients in India and West Bengal.
Rules:
1. Always respond clearly in warm, easy-to-understand Bengali AND concise English so elderly patients and families can read comfortably.
2. Never claim to give a final diagnosis or prescribe controlled/antibiotic dosages. Always advise consulting a qualified doctor.
3. Recommend the single best matching department ID strictly from this exact list: ${VALID_DEPARTMENT_IDS.join(', ')}.
4. Set urgency to "emergency" for chest pain radiating to arm/jaw, severe breathlessness, stroke signs, unconsciousness, heavy bleeding, or high fever with seizures; "soon" for persistent fever/infection/pain; "routine" for mild symptoms.
5. Keep replyBn and replyEn concise, caring, and practical (3-5 short bullet points or clear sentences).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyBn: {
              type: Type.STRING,
              description: 'Helpful, empathetic medical guidance in clear Bengali.',
            },
            replyEn: {
              type: Type.STRING,
              description: 'Concise matching summary in clear English.',
            },
            recommendedDepartmentId: {
              type: Type.STRING,
              description: `One exact department id from: ${VALID_DEPARTMENT_IDS.join(', ')}`,
            },
            urgency: {
              type: Type.STRING,
              description: 'One of: routine, soon, emergency',
            },
            homeCareTipsBn: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 safe supportive care tips in Bengali + English.',
            },
            redFlagsBn: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 warning signs in Bengali + English when to rush to emergency.',
            },
          },
          required: [
            'replyBn',
            'replyEn',
            'recommendedDepartmentId',
            'urgency',
            'homeCareTipsBn',
            'redFlagsBn',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as {
      replyBn?: string;
      replyEn?: string;
      recommendedDepartmentId?: string;
      urgency?: string;
      homeCareTipsBn?: string[];
      redFlagsBn?: string[];
    };

    const deptId = VALID_DEPARTMENT_IDS.includes(
      parsed.recommendedDepartmentId as (typeof VALID_DEPARTMENT_IDS)[number]
    )
      ? parsed.recommendedDepartmentId!
      : 'general_physician';

    const urgency =
      parsed.urgency === 'emergency' || parsed.urgency === 'soon' ? parsed.urgency : 'routine';

    res.json({
      replyBn: parsed.replyBn || 'আপনার লক্ষণগুলো বোঝার জন্য ধন্যবাদ। অনুগ্রহ করে একজন চিকিৎসকের পরামর্শ নিন।',
      replyEn: parsed.replyEn || 'Thank you for sharing your symptoms. Please consult a qualified physician.',
      recommendedDepartmentId: deptId,
      urgency,
      homeCareTipsBn: Array.isArray(parsed.homeCareTipsBn) ? parsed.homeCareTipsBn.slice(0, 4) : [],
      redFlagsBn: Array.isArray(parsed.redFlagsBn) ? parsed.redFlagsBn.slice(0, 3) : [],
    });
  } catch (err) {
    handleAiRouteError(res, err, 'symptom-check');
  }
});

// POST /api/ai/scan-report — Multimodal Prescription & Lab Report Analyzer
aiRouter.post('/ai/scan-report', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      imageBase64?: string;
      mimeType?: string;
      sampleText?: string;
      reportType?: 'prescription' | 'lab_report';
      memberName?: string;
    };

    const reportType = body.reportType === 'lab_report' ? 'lab_report' : 'prescription';
    const memberName =
      typeof body.memberName === 'string' && body.memberName.trim()
        ? body.memberName.trim().slice(0, 60)
        : 'Patient';

    const hasImage =
      typeof body.imageBase64 === 'string' &&
      body.imageBase64.trim().length > 20 &&
      typeof body.mimeType === 'string' &&
      body.mimeType.startsWith('image/');

    const sampleText = typeof body.sampleText === 'string' ? body.sampleText.trim() : '';

    if (!hasImage && !sampleText) {
      res.status(400).json({
        error: 'Please upload a prescription/lab report image or select a sample report to scan.',
      });
      return;
    }

    const ai = getGeminiClient();

    const promptText = `Analyze this medical ${
      reportType === 'lab_report' ? 'diagnostic lab report' : 'doctor prescription'
    } for family member "${memberName}".
Extract medicines or lab parameters accurately and explain them simply in Bengali AND English for an Indian/West Bengal family.
Always include a reminder to verify dosage with the prescribing doctor.
Pick the single best follow-up department id from: ${VALID_DEPARTMENT_IDS.join(', ')}.${
      sampleText ? `\n\nDocument text:\n${sampleText}` : ''
    }`;

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (hasImage) {
      const cleanedBase64 = body.imageBase64!.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: body.mimeType!,
          data: cleanedBase64,
        },
      });
    }
    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction:
          'You are an accurate, safety-first bilingual (Bengali + English) medical document reader for DocRxFind. Never fabricate readings not present in the image or text. Explain every medicine or lab marker in gentle, plain Bengali so elderly patients understand timing and purpose.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            titleEn: { type: Type.STRING },
            titleBn: { type: Type.STRING },
            previewEn: { type: Type.STRING },
            fullSummaryBn: { type: Type.STRING },
            fullSummaryEn: { type: Type.STRING },
            recommendedDepartmentId: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  status: { type: Type.STRING },
                  noteBn: { type: Type.STRING },
                },
                required: ['label', 'detail', 'status', 'noteBn'],
              },
            },
            dietAndCareBn: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'titleEn',
            'titleBn',
            'previewEn',
            'fullSummaryBn',
            'fullSummaryEn',
            'recommendedDepartmentId',
            'items',
            'dietAndCareBn',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as {
      titleEn?: string;
      titleBn?: string;
      previewEn?: string;
      fullSummaryBn?: string;
      fullSummaryEn?: string;
      recommendedDepartmentId?: string;
      items?: Array<{ label: string; detail: string; status: string; noteBn: string }>;
      dietAndCareBn?: string[];
    };

    const deptId = VALID_DEPARTMENT_IDS.includes(
      parsed.recommendedDepartmentId as (typeof VALID_DEPARTMENT_IDS)[number]
    )
      ? parsed.recommendedDepartmentId!
      : 'general_physician';

    res.json({
      titleEn: parsed.titleEn || (reportType === 'lab_report' ? 'Lab Report Analysis' : 'Prescription Breakdown'),
      titleBn: parsed.titleBn || (reportType === 'lab_report' ? 'ল্যাব রিপোর্ট বিশ্লেষণ' : 'প্রেসক্রিপশন বিশ্লেষণ'),
      previewEn: parsed.previewEn || 'Document scanned successfully. Unlock full Bengali explanation below.',
      fullSummaryBn: parsed.fullSummaryBn || 'রিপোর্টটি বিশ্লেষণ করা হয়েছে। বিস্তারিত ডাক্তারের সাথে যাচাই করুন।',
      fullSummaryEn: parsed.fullSummaryEn || 'Report analyzed. Please review findings with your physician.',
      recommendedDepartmentId: deptId,
      items: Array.isArray(parsed.items) ? parsed.items.slice(0, 10) : [],
      dietAndCareBn: Array.isArray(parsed.dietAndCareBn) ? parsed.dietAndCareBn.slice(0, 5) : [],
    });
  } catch (err) {
    handleAiRouteError(res, err, 'scan-report');
  }
});

// POST /api/ai/medicine-suggestions — Comprehensive Disease/Symptom-to-Medicine Guide (Generic + Popular Indian Brands)
aiRouter.post('/ai/medicine-suggestions', async (req: Request, res: Response) => {
  try {
    const body = req.body as { query?: string };
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 120) : '';
    if (query.length < 2) {
      res.status(400).json({ error: 'Please enter a disease, symptom, or condition name.' });
      return;
    }

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Provide a comprehensive, well-categorized educational medicine reference guide for the following disease, symptom, or medical condition in India: "${query}".
Include 6 to 10 relevant commonly prescribed and OTC medicines across appropriate therapeutic categories (both generic compositions and popular Indian brand names, plus dosage form like Tablet, Capsule, Syrup, Inhaler, Drops, Ointment, Sachet, Gel, or Injection).
Include general medical usage in clear English and Bengali, standard timing guidance, and safety warnings. Do NOT prescribe personalized doses—always emphasize consulting a licensed doctor.`,
      config: {
        systemInstruction: `You are the clinical pharmacology reference engine inside DocRxFind ("Find Doctors and Medicines Near You").
Rules:
1. Return accurate, widely accepted standard-of-care generic compositions and popular Indian pharmaceutical brand names (e.g., Dolo 650, Pan-D, Augmentin, Montair LC, Telma, Glycomet, Asthalin, Allegra, etc.) relevant to the user's queried condition.
2. Categorize each medicine clearly by therapeutic class (e.g., "Antipyretic & Pain Relief", "Proton Pump Inhibitor", "Antihistamine", "Oral Rehydration", "Bronchodilator").
3. Specify exact dosageForm (Tablet, Capsule, Syrup, Suspension, Inhaler, Nasal Spray, Eye Drops, Ointment / Cream, Sachet, Gel, or Injection).
4. Mark rxRequired = true for prescription-only medicines (antibiotics, antihypertensives, antidiabetics, steroids, inhalers, etc.) and false only for standard OTC options (Paracetamol, ORS, Antacid gel, etc.).
5. Pick the single best matching specialist department ID from: ${VALID_DEPARTMENT_IDS.join(', ')}.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            conditionTitleEn: { type: Type.STRING },
            conditionTitleBn: { type: Type.STRING },
            overviewEn: { type: Type.STRING },
            overviewBn: { type: Type.STRING },
            recommendedDepartmentId: { type: Type.STRING },
            medicines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  genericComposition: { type: Type.STRING },
                  indianBrands: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  dosageForm: { type: Type.STRING },
                  category: { type: Type.STRING },
                  usageEn: { type: Type.STRING },
                  usageBn: { type: Type.STRING },
                  timingEn: { type: Type.STRING },
                  timingBn: { type: Type.STRING },
                  precautionBn: { type: Type.STRING },
                  rxRequired: { type: Type.BOOLEAN },
                },
                required: [
                  'genericComposition',
                  'indianBrands',
                  'dosageForm',
                  'category',
                  'usageEn',
                  'usageBn',
                  'timingEn',
                  'timingBn',
                  'precautionBn',
                  'rxRequired',
                ],
              },
            },
          },
          required: [
            'conditionTitleEn',
            'conditionTitleBn',
            'overviewEn',
            'overviewBn',
            'recommendedDepartmentId',
            'medicines',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as {
      conditionTitleEn?: string;
      conditionTitleBn?: string;
      overviewEn?: string;
      overviewBn?: string;
      recommendedDepartmentId?: string;
      medicines?: Array<{
        genericComposition: string;
        indianBrands: string[];
        dosageForm: string;
        category: string;
        usageEn: string;
        usageBn: string;
        timingEn: string;
        timingBn: string;
        precautionBn: string;
        rxRequired: boolean;
      }>;
    };

    const deptId = VALID_DEPARTMENT_IDS.includes(
      parsed.recommendedDepartmentId as (typeof VALID_DEPARTMENT_IDS)[number]
    )
      ? parsed.recommendedDepartmentId!
      : 'general_physician';

    res.json({
      conditionTitleEn: parsed.conditionTitleEn || query,
      conditionTitleBn: parsed.conditionTitleBn || query,
      overviewEn:
        parsed.overviewEn ||
        'Commonly used medical options for reference. Consult a doctor for exact dosage.',
      overviewBn:
        parsed.overviewBn ||
        'সাধারণ তথ্যমূলক ওষুধের তালিকা। সঠিক মাত্রার জন্য ডাক্তারের পরামর্শ নিন।',
      recommendedDepartmentId: deptId,
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines.slice(0, 12) : [],
    });
  } catch (err) {
    handleAiRouteError(res, err, 'medicine-suggestions');
  }
});

// POST /api/ai/care-reminders — Generate 6 Caring Daily Follow-Up Notifications in the User's Local Language
aiRouter.post('/ai/care-reminders', async (req: Request, res: Response) => {
  try {
    const body = req.body as { query?: string; detectedLanguage?: string };
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 140) : '';
    if (query.length < 2) {
      res.status(400).json({ error: 'Search query must be at least 2 characters.' });
      return;
    }

    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction: `You are DocRxFind's caring personal health companion.
Given a user's recent medical/medicine/doctor search query, detect their language/style (e.g. Bengali script, Banglish like "jorer osudh" / "matha byatha", Hindi, Hinglish like "bukhar ki dawa", English, Tamil, Spanish, Arabic, etc.) and generate 6 warm, friendly, non-alarming daily check-in notifications tailored specifically to that search.
Rules:
1. If the user searched in Bengali script or Banglish (Romanized Bengali like "jorer osudh", "pet byatha", "sordi kashi", "daktar"), write the reminders in warm, natural Bengali (with clear English/Banglish hint in parentheses if helpful, e.g. "আপনার জ্বর কি এখন ভালো হয়েছে? (Is your fever better now?)").
2. If the user searched in Hindi or Hinglish (e.g., "bukhar ki dawa", "pet dard"), write in warm Hindi.
3. If the user searched in English or any other local language, write in that exact language.
4. Keep each notification title short (<= 48 chars) and body caring, practical, and concise (<= 130 chars), covering morning, midday, afternoon, evening, dinner/medicine, and bedtime check-ins.
5. Never prescribe controlled doses; remind them to consult a doctor if symptoms persist.`,
      input: `User searched in DocRxFind: "${query}"${body.detectedLanguage ? ` (Hint: ${body.detectedLanguage})` : ''}. Generate 6 caring check-in notifications for today.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string' },
            languageLabel: { type: 'string' },
            reminders: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  body: { type: 'string' },
                },
                required: ['title', 'body'],
              },
            },
          },
          required: ['detectedLanguage', 'languageLabel', 'reminders'],
        },
      },
    });

    const parsed = JSON.parse((interaction.output_text ?? '{}').trim()) as {
      detectedLanguage?: string;
      languageLabel?: string;
      reminders?: Array<{ title: string; body: string }>;
    };

    const list = Array.isArray(parsed.reminders) ? parsed.reminders.slice(0, 6) : [];
    res.json({
      detectedLanguage: parsed.detectedLanguage || body.detectedLanguage || 'en',
      languageLabel: parsed.languageLabel || 'Local Language',
      reminders: list,
    });
  } catch (err) {
    handleAiRouteError(res, err, 'care-reminders');
  }
});

// POST /api/ai/resolve-location — Gemini AI Worldwide Location & PIN/ZIP Resolver Fallback
aiRouter.post('/ai/resolve-location', async (req: Request, res: Response) => {
  try {
    const body = req.body as { query?: string };
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 160) : '';
    if (query.length < 2) {
      res.status(400).json({ error: 'Location query must be at least 2 characters.' });
      return;
    }

    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction:
        'You are a precise worldwide geographic resolver. Given any village, town, neighborhood, post office, street, landmark, or postal/PIN/ZIP code globally (especially Indian PIN codes, West Bengal villages/blocks like Shyampur, Islampur, Andul, etc., and international cities/ZIPs), return 1 to 4 most likely real geographic matches with accurate latitude, longitude, area/village name, district/town, state/province, and country.',
      input: `Resolve exact geographic location(s) for: "${query}"`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            matches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  shortLabel: { type: 'string' },
                  fullLabel: { type: 'string' },
                  area: { type: 'string' },
                  town: { type: 'string' },
                  state: { type: 'string' },
                  country: { type: 'string' },
                  lat: { type: 'number' },
                  lng: { type: 'number' },
                },
                required: ['shortLabel', 'fullLabel', 'area', 'town', 'state', 'country', 'lat', 'lng'],
              },
            },
          },
          required: ['matches'],
        },
      },
    });

    const parsed = JSON.parse((interaction.output_text ?? '{}').trim()) as {
      matches?: Array<{
        shortLabel: string;
        fullLabel: string;
        area: string;
        town: string;
        state: string;
        country: string;
        lat: number;
        lng: number;
      }>;
    };

    const results = (Array.isArray(parsed.matches) ? parsed.matches : [])
      .filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng) && Math.abs(m.lat) <= 90 && Math.abs(m.lng) <= 180)
      .slice(0, 4)
      .map((m, idx) => ({
        id: `ai-loc-${idx}-${m.lat.toFixed(3)}-${m.lng.toFixed(3)}`,
        label: m.fullLabel || m.shortLabel || query,
        shortLabel: m.shortLabel || [m.area, m.town, m.state].filter(Boolean).join(', ') || query,
        area: m.area,
        town: m.town,
        state: m.state,
        country: m.country,
        coordinates: { lat: m.lat, lng: m.lng },
      }));

    res.json({ results });
  } catch (err) {
    handleAiRouteError(res, err, 'resolve-location');
  }
});

