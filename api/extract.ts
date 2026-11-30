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
      inlineData: { data: img.split(',')[1], mimeType: img.split(';')[0].split(':')[1] },
    }));

    const prompt = `
      أنت خبير محترف في أنظمة كاميرات المراقبة (CCTV).
      ${additionalText ? `معلومات إضافية: ${additionalText}` : ''}
      
      مهمتك: استخراج البيانات بدقة شديدة من الصور. ركز جداً على قراءة أرقام الموديلات (Model) والأرقام التسلسلية (Serial/S/N) لأجهزة التسجيل (NVR/DVR) لأنها صغيرة جداً.
      
      قم بإرجاع النتيجة بتنسيق JSON فقط (بدون Markdown) بالمفاتيح التالية:
      {
        "facilityName": "اسم المنشأة إن وجد",
        "stickerNumber": "رقم اللوحة/الملصق",
        "cameras": [{ "model": "موديل الكاميرا", "serialNumber": "السيريال", "location": "INDOOR أو OUTDOOR" }],
        "recorders": [{ "type": "NVR", "channels": "32 CH", "model": "موديل جهاز التسجيل بدقة", "serialNumber": "السيريال بدقة" }],
        "hdds": [{ "quantity": 2, "capacityTb": 8 }],
        "ups": [{ "quantity": 1, "model": "موديل الـ UPS", "serialNumber": "السيريال" }],
        "monitors": [{ "quantity": 1, "size": "24" }]
      }

      *ملاحظة بخصوص الهاردات: إذا قرأت سعة مثل 7.2TB اكتبها كـ 7.2 وسنقوم بتقريبها برمجياً.
      *ملاحظة بخصوص الشاشات: استخرج مقاس الشاشة بالبوصة (مثلاً 22, 24, 32, 45, 50, 55) وعددها.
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