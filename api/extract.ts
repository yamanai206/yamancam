import { GoogleGenAI } from '@google/genai';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { images, additionalText } = req.body;
    if (!images || images.length === 0) return res.status(400).json({ error: 'No images provided' });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Server configuration error: API key missing.' });

    const ai = new GoogleGenAI({ apiKey });
    
    const imageParts = images.map((img: string) => ({
      inlineData: {
        data: img.split(',')[1],
        mimeType: img.split(';')[0].split(':')[1],
      },
    }));

    // التعليمات المحدثة
    const prompt = `
      أنت خبير في أنظمة كاميرات المراقبة. قم باستخراج بيانات المشروع من هذه الصور.
      ${additionalText ? `معلومات إضافية من المستخدم: ${additionalText}` : ''}
      
      قم بإرجاع النتيجة بتنسيق JSON فقط (بدون أي نصوص إضافية أو Markdown) بالمفاتيح التالية:
      {
        "facilityName": "اسم المنشأة",
        "licenseOrPlotNo": "رقم الرخصة",
        "area": "المنطقة",
        "stickerNumber": "رقم اللوحة أو الملصق (Sticker / Board Number)",
        "noOfCameras": 0,
        "cameras": [
          { "model": "موديل الكاميرا", "serialNumber": "الرقم التسلسلي", "location": "INDOOR أو OUTDOOR" }
        ],
        "recorders": [
          { "type": "NVR أو DVR", "channels": "16 CH", "model": "الموديل", "serialNumber": "الرقم التسلسلي" }
        ],
        "hdds": [
          { "quantity": 1, "capacityTb": 8 }
        ],
        "ups": [
          { "quantity": 1, "model": "موديل الـ UPS", "serialNumber": "الرقم التسلسلي" }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [{ role: 'user', parts: [{ text: prompt }, ...imageParts] }],
      config: { responseMimeType: 'application/json' },
    });

    const responseText = response.text;
    if (!responseText) throw new Error('No response text from Gemini.');

    return res.status(200).json(JSON.parse(responseText));

  } catch (error: any) {
    console.error('Error in /api/extract:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}