<div align="center">

<img src="public/logo_stacked.png" alt="Makeen logo" width="140" />

# Makeen · مَكِين

**An Arabic-first, privacy-friendly AI study companion.**
Turn any PDF or text into quizzes, fix your weak spots, and remember what you learn with spaced repetition.

[![CI](https://github.com/A3mash/Makeen/actions/workflows/ci.yml/badge.svg)](https://github.com/A3mash/Makeen/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-blue?logo=typescript&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8)

[English](#english) · [العربية](#العربية)

<img src="docs/screenshots/dashboard.png" alt="Makeen dashboard" width="860" />

</div>

---

## English

### Why Makeen?

Arabic is spoken by more than 400 million people, yet most AI study tools are English-first: weak right-to-left layout, prompts and UI that assume English, and your notes uploaded to someone else's platform. Makeen is built **RTL-first, in Arabic**, and keeps your study data **on your own device**.

### Features

| | |
|---|---|
| **AI quiz generation** | Upload a PDF, TXT, Markdown, CSV or JSON file, or paste text. Makeen splits it into overlapping chunks and asks Gemini for Arabic multiple-choice questions that cover the whole text. |
| **Page references** | PDF text is tagged with page markers, so every question links back to the page it came from and you can open the original file beside the quiz. |
| **Gap challenge** | Answer wrong and Makeen explains the concept, then asks a simpler diagnostic sub-question. Mastery is tracked per question (Novice → Learning → Mastered). |
| **Spaced repetition** | A simplified **SM-2** scheduler decides when each question comes back, so you review right before you would forget. |
| **Focus timer** | A built-in Pomodoro-style timer (configurable focus time, 5-minute breaks) inside the quiz screen. |
| **Study heatmap** | A GitHub-style activity calendar to keep your streak visible. |
| **Local-first** | Materials, questions, progress and settings live in your browser's IndexedDB. Nothing is stored on a server. |
| **Backup & restore** | Export everything to one JSON file and import it on another device. |
| **Installable PWA** | Add it to your home screen; the app shell and your existing library keep working offline. Generating new questions needs a connection. |

<p align="center">
  <img src="docs/screenshots/materials.png" alt="Upload hub" width="520" />
  <img src="docs/screenshots/dashboard-mobile.png" alt="Mobile dashboard" width="190" />
</p>

### Architecture

```
Browser (React 19 + TypeScript + Vite, PWA)
 ├─ IndexedDB (idb)  ← materials, questions, SRS cards, gaps, activity
 ├─ pdf.js           ← in-browser PDF text extraction with [الصفحة N] markers
 └─ POST /api/generate
        │
        ▼
Serverless gateway (Vercel function · server/generate.ts)
 ├─ keeps GEMINI_API_KEY(S) server-side (never bundled into the client)
 ├─ model allow-list, prompt size limit, per-client rate limit
 └─ rotates to the next key when one hits its quota
        │
        ▼
Google Gemini
```

Key modules:

- `src/services/aiService.ts`: prompts and JSON parsing for quizzes, gap remediation and material metadata.
- `src/utils/srsEngine.ts`: the SM-2 scheduler.
- `src/utils/textSplitter.ts`: overlap-aware chunking that prefers natural break points.
- `src/services/db.ts`: IndexedDB schema and backup/restore.
- `server/generate.ts` + `api/generate.ts`: the Gemini gateway.

### Getting started

Requirements: Node.js 22+ and a free [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/A3mash/Makeen.git
cd Makeen
npm install
cp .env.example .env        # then put your key in GEMINI_API_KEY
npm run dev                 # http://localhost:5173
```

`npm run dev` serves `/api/generate` through a small Vite middleware, so no extra tooling is needed.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with the AI gateway |
| `npm run build` | Typecheck and production build |
| `npm run typecheck` | `tsc -b` |
| `npm run lint` | Oxlint |
| `npm test` | Vitest unit tests (SM-2, chunking, gateway validation) |

### Deploy to Vercel

1. Import the repository in Vercel (the Vite preset is detected automatically).
2. Add the environment variable `GEMINI_API_KEY` (optionally `GEMINI_API_KEYS=key2,key3` for rotation).
3. Deploy. `api/generate.ts` becomes the serverless function; `vercel.json` keeps SPA routing working.

### Privacy and security

- Study data never leaves your device except the text chunks sent to Gemini for question generation.
- API keys exist only in server environment variables. The production bundle contains no key and no Gemini client.
- The gateway only accepts allow-listed models, caps prompt size and rate-limits clients. The limiter is per serverless instance, so treat it as best-effort abuse protection, not a hard quota.

### Roadmap

- [ ] YouTube transcript import (an earlier prototype was removed while the approach is redesigned)
- [ ] PPT/DOCX import and OCR for scanned PDFs and handwritten notes
- [ ] Adaptive difficulty and per-learner forgetting-curve tuning
- [ ] Open evaluation set for Arabic question quality
- [ ] English UI toggle and more locales
- [ ] End-to-end tests (Playwright)

### Contributing

Contributions are very welcome, especially from Arabic-speaking students and educators. See [CONTRIBUTING.md](CONTRIBUTING.md).

### License

[MIT](LICENSE) © Mohammed Salman

---

## العربية

### لماذا مَكِين؟

العربية يتحدثها أكثر من 400 مليون إنسان، ومع ذلك فمعظم أدوات الدراسة بالذكاء الاصطناعي مبنية للإنجليزية أولًا: واجهات ضعيفة من اليمين لليسار، ومحتوى يُرفع إلى منصات لا تملكها. **مَكِين** مبني بالعربية ومن اليمين لليسار من اليوم الأول، ويحفظ بياناتك الدراسية **على جهازك**.

### المميزات

- **توليد أسئلة بالذكاء الاصطناعي:** ارفع ملف PDF أو TXT أو MD أو CSV أو JSON، أو الصق نصًا، فيقسّمه مَكِين إلى مقاطع متداخلة ويولّد أسئلة اختيار من متعدد بالعربية تغطي النص كاملًا.
- **مراجع بأرقام الصفحات:** كل سؤال يرتبط بالصفحة التي جاء منها، ويمكنك فتح الملف الأصلي بجانب الاختبار.
- **تحدي الفجوات:** عند الخطأ يشرح لك مَكِين المفهوم ثم يسألك سؤالًا تشخيصيًا أبسط، ويتتبع إتقانك لكل سؤال (مبتدئ ← يتعلّم ← متقن).
- **التكرار المتباعد:** خوارزمية SM-2 المبسطة تحدد متى يعود كل سؤال، فتراجع قبل أن تنسى.
- **مؤقت التركيز:** مؤقت على طريقة بومودورو داخل شاشة الاختبار، مع قابلية ضبط مدة التركيز.
- **خريطة النشاط:** تقويم يشبه GitHub يُظهر انتظامك في الدراسة.
- **محلي أولًا:** المواد والأسئلة والتقدم والإعدادات تُحفظ في IndexedDB داخل متصفحك، ولا شيء يُخزَّن على خادم.
- **نسخ احتياطي:** تصدير كل بياناتك إلى ملف JSON واحد واستيراده على جهاز آخر.
- **تطبيق ويب قابل للتثبيت (PWA):** تعمل واجهة التطبيق ومكتبتك الحالية دون اتصال، أما توليد أسئلة جديدة فيحتاج إلى اتصال.

### التشغيل

```bash
git clone https://github.com/A3mash/Makeen.git
cd Makeen
npm install
cp .env.example .env     # ضع مفتاح Gemini في GEMINI_API_KEY
npm run dev
```

للنشر على Vercel أضف المتغير `GEMINI_API_KEY` (واختياريًا `GEMINI_API_KEYS` بمفاتيح مفصولة بفواصل للتبديل عند نفاد الحصة). المفاتيح تبقى على الخادم ولا تصل إلى المتصفح.

### المساهمة

نرحب بكل مساهمة، خاصة من الطلاب والمعلمين الناطقين بالعربية. اقرأ [CONTRIBUTING.md](CONTRIBUTING.md).

### الرخصة

[MIT](LICENSE) © محمد سلمان
