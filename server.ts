import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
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

const extractionSchema = {
  type: Type.OBJECT,
  properties: {
    facilityName: { type: Type.STRING, description: 'Building or facility name in uppercase English if available (e.g., STG BUILDING).' },
    referenceNo: { type: Type.STRING, description: 'Report reference number if visible (e.g., IFPS-00000248).' },
    reportDate: { type: Type.STRING, description: 'Date in DD/MM/YYYY format.' },
    inspectionType: { type: Type.STRING, description: 'RENEW, NEW, or MODIFICATION if visible.' },
    licenseOrPlotNo: { type: Type.STRING, description: 'Trade license number or land plot number (e.g., 0250).' },
    area: { type: Type.STRING, description: 'Area/district name in Umm Al Quwain (e.g., AL QARAIN 1, AL SALAMA).' },
    facilityType: { type: Type.STRING, description: 'Type of building (e.g., BUILDING, VILLA, WAREHOUSE, SHOP, FACTORY).' },
    noOfFloors: { type: Type.STRING, description: 'Floors notation (e.g., G+5+R, G+1, GROUND).' },
    noOfEntrance: { type: Type.STRING, description: 'Number of main entrances.' },
    noOfEmExit: { type: Type.STRING, description: 'Number of emergency exits.' },
    noOfLifts: { type: Type.STRING, description: 'Number of elevators/lifts.' },
    basementParking: { type: Type.STRING, description: 'Basement parking count or -.' },
    noOfDisplay: { type: Type.STRING, description: 'Display screen info (e.g., 2 x 24" INCH).' },
    cableType: { type: Type.STRING, description: 'Cable type (e.g., CAT 6, CAT 6A, COAXIAL).' },
    fps: { type: Type.STRING, description: 'Frames per second (e.g., 10, 15, 25).' },
    cameraHeight: { type: Type.STRING, description: 'Average camera mounting height in meters (e.g., 3.20).' },
    rack: { type: Type.STRING, description: 'Network rack size (e.g., 1X9U, 1X6U).' },
    recordingType: { type: Type.STRING, description: 'CONT or MOTION.' },
    brandSystem: { type: Type.STRING, description: 'NVR/DVR system brand (e.g., QCAM, DAHUA, HIKVISION, UNIVIEW).' },
    brandCamera: { type: Type.STRING, description: 'Camera brand (e.g., QCAM, DAHUA, HIKVISION).' },
    recordingDateTo: { type: Type.STRING, description: 'Latest/newest recording date visible in DD/MM/YYYY format.' },
    recordingDateFrom: { type: Type.STRING, description: 'Earliest/oldest recording date visible in DD/MM/YYYY format.' },
    stickerNumber: { type: Type.STRING, description: 'Sticker or board number (e.g., I - 1909).' },
    loginId: { type: Type.STRING, description: 'NVR/System login username (e.g., admin).' },
    loginPass: { type: Type.STRING, description: 'NVR/System login password.' },
    maintenanceComments: { type: Type.STRING, description: 'Summary of maintenance work done (e.g., ADD 4 DOME CAMERA 4MP + REP 1x HDD 10 TB).' },
    lastMaintenanceDate: { type: Type.STRING, description: 'Last maintenance visit date and time.' },
    recorderResolution: { type: Type.STRING, description: 'Recorder output/display resolution (e.g., 1080, 4K).' },
    cameras: {
      type: Type.ARRAY,
      description: 'List of all individual cameras extracted from screenshots, NVR channel tables, ConfigTool lists, or text notes. Keep exact model numbers and exact alphanumeric serial numbers without altering any characters.',
      items: {
        type: Type.OBJECT,
        properties: {
          model: { type: Type.STRING, description: 'Exact camera model code (e.g., QC-IPC-HDW1230T1, QC-IPC-HFW2449SP-S-IL).' },
          serialNumber: { type: Type.STRING, description: 'Exact camera serial number (e.g., BC0716FPAG82DBA).' },
          location: { type: Type.STRING, description: 'INDOOR or OUTDOOR. Bullet/HFW cameras are usually OUTDOOR, Dome/HDW/HDPW are usually INDOOR.' },
          resolution: { type: Type.STRING, description: 'Resolution such as 2MP, 4MP, 5MP, 8MP. Infer from model if clear (e.g. 1230=2MP, 1431/2449=4MP).' },
          cameraForm: { type: Type.STRING, description: 'DOME_2MP, DOME_4MP, WDR_DOME_4MP, WDR_DOME_4MP_VF, BULLET_2MP, BULLET_4MP, BULLET_COLORVU_4MP, WDR_BULLET_4MP, or WDR_BULLET_4MP_VF.' },
          notes: { type: Type.STRING, description: 'Optional channel name or floor location if shown in screenshot.' },
        },
      },
    },
    recorders: {
      type: Type.ARRAY,
      description: 'List of NVR / DVR / VMS recorders extracted.',
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: 'NVR, DVR, or VMS.' },
          channels: { type: Type.STRING, description: 'Channel count label like 16 CH, 32 CH, 8 CH, 64 CH.' },
          model: { type: Type.STRING, description: 'Exact recorder model number (e.g., QCI-NVR4216-16P-4KS3).' },
          serialNumber: { type: Type.STRING, description: 'Exact recorder serial number (e.g., AH100C2PAZ2EC4C).' },
        },
      },
    },
    hdds: {
      type: Type.ARRAY,
      description: 'Hard disk drives grouped by capacity in TB.',
      items: {
        type: Type.OBJECT,
        properties: {
          quantity: { type: Type.INTEGER, description: 'Number of drives of this capacity.' },
          capacityTb: { type: Type.NUMBER, description: 'Capacity of each drive in TB (e.g., 6, 8, 10, 12, 14, 16).' },
        },
      },
    },
    ups: {
      type: Type.OBJECT,
      properties: {
        quantity: { type: Type.INTEGER, description: 'Number of UPS units.' },
        model: { type: Type.STRING, description: 'UPS model number.' },
        serialNumber: { type: Type.STRING, description: 'UPS serial number.' },
      },
    },
    extractionNotes: {
      type: Type.STRING,
      description: 'Short Arabic summary of what was extracted from the provided screenshots/text and any items the engineer should double-check.',
    },
  },
};

app.post('/api/extract', async (req, res) => {
  try {
    const { images = [], textNotes = '' } = req.body as {
      images?: Array<{ mimeType: string; data: string; name?: string }>;
      textNotes?: string;
    };

    if ((!images || images.length === 0) && (!textNotes || !textNotes.trim())) {
      return res.status(400).json({ error: 'يرجى رفع سكرين شوت واحد على الأقل أو لصق بيانات المشروع النصية.' });
    }

    const ai = getAiClient();

    const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

    for (const img of images.slice(0, 12)) {
      if (img.data && img.mimeType) {
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.data,
          },
        });
      }
    }

    const promptText = `You are a precision CCTV technical documentation engineer for Umm Al Quwain (UAQ), UAE (I CAM Security & Safety Consultancy submissions).
Analyze all provided screenshots, photos, device tables, NVR/VMS screens, HDD storage screens, playback calendar screenshots, UPS labels, and/or raw text notes.

CRITICAL RULES:
1. Extract EVERY single camera model and serial number visible with 100% character accuracy. Never invent or guess serial numbers. Read O vs 0, 1 vs I, 8 vs B carefully.
2. If you see an NVR/DVR system info screen, extract the exact Model No, Serial Number (SN/S/N), Channel count, Firmware/Brand, and Login credentials if shown.
3. If you see an HDD/Storage screen (e.g., 10TB, 9.09TB->10TB, 5.45TB->6TB, 7.27TB->8TB, 3.63TB->4TB, 12TB, 14TB), convert formatted binary TiB values to standard nominal HDD capacities in TB (e.g., 5589GB/5.46TB = 6TB, 9314GB/9.09TB = 10TB, 7452GB/7.27TB = 8TB, 3726GB = 4TB, 11176GB = 12TB) and group identical capacities by quantity!
4. If you see a playback calendar or recording date range, extract both the oldest recording date (recordingDateFrom) and newest recording date (recordingDateTo) in DD/MM/YYYY format.
5. For camera classification when not explicitly stated:
   - Models with HDW / HDBW / HDPW / T1 / Dome -> INDOOR (unless stated outdoor).
   - Models with HFW / Bullet -> OUTDOOR.
   - Models containing 1230 / 1200 / 2MP -> 2MP, DOME_2MP or BULLET_2MP.
   - Models containing 1431 / 2431 / 2449 / 4MP -> 4MP. HDPW -> WDR_DOME_4MP. HFW2449 or ColorVu/IL -> BULLET_COLORVU_4MP.
6. Only include fields that are genuinely present in the input. Omit or leave empty string for fields not found.
7. Provide extractionNotes in clear Arabic summarizing how many cameras, recorders, HDDs, and project details were extracted.

${textNotes ? `Additional engineer notes / pasted text:\n${textNotes}` : ''}`;

    parts.push({ text: promptText });

    let lastError: unknown = null;
    let responseText = '';

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: extractionSchema,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MEDIUM,
            },
          },
        });
        responseText = (response.text ?? '{}').trim();
        break;
      } catch (err) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 800));
        }
      }
    }

    if (!responseText && lastError) {
      throw lastError;
    }

    const parsed = JSON.parse(responseText);
    return res.json({ success: true, data: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Extraction API error:', message);

    if (message === 'GEMINI_API_KEY_MISSING' || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      return res.status(403).json({
        error: 'مفتاح Gemini API غير مضبوط أو غير صالح. يرجى التحقق من المفتاح في لوحة Settings > Secrets.',
      });
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      return res.status(429).json({
        error: 'تم تجاوز حد الطلبات مؤقتاً. يرجى المحاولة بعد قليل.',
      });
    }
    return res.status(500).json({
      error: `تعذر تحليل الصور: ${message}`,
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'YamanCam' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YamanCam server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
