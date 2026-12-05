import type { Question } from './db';

/**
 * All AI calls go through our own `/api/generate` endpoint (see `server/generate.ts`),
 * so no API key is ever shipped to the browser.
 */
type GeminiModel = 'gemini-flash-latest' | 'gemini-pro-latest';

async function generateText(prompt: string, temperature = 0.2, model: GeminiModel = 'gemini-flash-latest'): Promise<string> {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, temperature, model }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `فشل الاتصال بالخادم (${response.status})`);
  }
  return data.text as string;
}

/** Gemini sometimes wraps JSON in markdown fences; strip them before parsing. */
export function parseJsonResponse<T>(text: string): T {
  return JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim()) as T;
}

// Schema to enforce JSON structure from Gemini
export const questionSchemaDescription = `
[
  {
    "text": "نص السؤال",
    "options": ["خيار 1", "خيار 2", "خيار 3", "خيار 4"],
    "correctAnswer": "الإجابة الصحيحة مطابقة تماماً لأحد الخيارات",
    "rationale": "شرح مبسط ومباشر يوضح لماذا هذه الإجابة هي الصحيحة، لردم الفجوة فوراً إذا أخطأ المستخدم",
    "reference": { "pageNumber": "رقم الصفحة الدقيق بناءً على مؤشرات [الصفحة X] الموجودة في النص، ضع الرقم فقط" }
  }
]
`;

export async function generateQuizFromText(chunkedText: string, materialId: string): Promise<Question[]> {
  
  const prompt = `
أنت معلم أكاديمي خبير. مهمتك هي توليد أسئلة اختيار من متعدد (MCQ) باللغة العربية بناءً على النص التالي.
تأكد من الآتي:
1. يجب أن تغطي الأسئلة **جميع الأفكار والمفاهيم والتفاصيل الرئيسية** المذكورة في النص بشكل شامل جداً. لا تترك أي فجوة معرفية أو تهمل أي جزء من النص، قم بصياغة أسئلة تغطي النص من بدايته لنهايته.
2. الأسئلة يجب أن تكون دقيقة، واضحة، ولا تقبل القسمة على إجابتين.
3. توفير 4 خيارات لكل سؤال.
4. الإجابة الصحيحة يجب أن تكون متطابقة حرفياً مع أحد الخيارات الأربعة.
5. **مهم جداً للمراجع**: النص المرجعي أدناه يحتوي على أرقام صفحات محقونة بصيغة \`[الصفحة X]\`. يجب عليك استخراج رقم الصفحة الدقيق الذي اعتمدت عليه لصياغة السؤال ووضعه في حقل \`reference.pageNumber\` كقم (مثلاً 5).
6. يجب أن يكون الرد بصيغة JSON فقط، بدون أي نصوص إضافية أو علامات Markdown مثل \`\`\`json.
الهيكل المطلوب:
${questionSchemaDescription}

النص المرجعي:
${chunkedText}
  `;

  try {
    const parsedData = parseJsonResponse<any[]>(await generateText(prompt, 0.2));
    
    // Map parsed AI output to the IndexedDB Question interface
    return parsedData.map((item: any) => ({
      id: crypto.randomUUID(),
      materialId: materialId,
      text: item.text,
      options: item.options,
      correctAnswer: item.correctAnswer,
      rationale: item.rationale,
      reference: item.reference || undefined,
    }));
  } catch (error: any) {
    console.error("AI Generation or Parsing Error:", error);
    throw new Error(`فشلت عملية توليد الأسئلة: ${error.message || error}`);
  }
}

export interface RemediationResult {
  explanation: string;
  subQuestion: {
    text: string;
    options: string[];
    correctAnswer: string;
  };
}

export const remediationSchemaDescription = `
{
  "explanation": "شرح فوري ومبسط",
  "subQuestion": {
    "text": "سؤال فرعي تشخيصي أبسط",
    "options": ["خيار 1", "خيار 2", "خيار 3", "خيار 4"],
    "correctAnswer": "الإجابة الصحيحة"
  }
}
`;

export async function remediateKnowledgeGap(
  questionText: string, 
  wrongAnswer: string, 
  correctAnswer: string
): Promise<RemediationResult> {

  const prompt = `
الطالب اختار إجابة خاطئة لسؤال أكاديمي.
السؤال: ${questionText}
الإجابة الخاطئة التي اختارها: ${wrongAnswer}
الإجابة الصحيحة: ${correctAnswer}

المطلوب:
1. قدم شرحاً فورياً ومبسطاً (بفقرة قصيرة) يوضح لماذا الإجابة صحيحة ولماذا اختياره كان خاطئاً لسد الفجوة المعرفية.
2. قم بتوليد سؤال فرعي تشخيصي أبسط لردم الفجوة فوراً والتحقق من استيعابه.
3. الرد يجب أن يكون بصيغة JSON فقط متوافق مع هذا الهيكل:
${remediationSchemaDescription}
  `;

  try {
    return parseJsonResponse<RemediationResult>(await generateText(prompt, 0.3));
  } catch (error: any) {
    console.error("Remediation Error:", error);
    throw new Error(`حدث خطأ أثناء معالجة الفجوة: ${error.message || error}`);
  }
}

export async function generateMaterialMetadata(textChunk: string): Promise<{title: string, topic: string}> {
  const prompt = `
أنت مساعد ذكي لتنظيم المواد الدراسية. بناءً على هذا المقتطف من مادة دراسية، اقترح:
1. عنواناً مناسباً ومختصراً للمادة (title).
2. اسم موضوع/مجلد عام لتصنيفها تحته (topic)، مثل "الفيزياء"، "التاريخ"، "البرمجة"، إلخ.
يجب أن يكون الرد بصيغة JSON فقط بهذا الهيكل:
{
  "title": "عنوان مقترح",
  "topic": "الموضوع العام"
}

المقتطف:
${textChunk.substring(0, 1000)}
  `;

  try {
    return parseJsonResponse<{ title: string; topic: string }>(await generateText(prompt, 0.3));
  } catch (error: any) {
    console.error("Metadata Generation Error:", error);
    return { title: "مادة دراسية جديدة", topic: "عام" };
  }
}

