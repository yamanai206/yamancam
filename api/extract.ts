// api/extract.ts
import { GoogleGenAI } from '@google/genai';

export default async function handler(req: any, res: any) {
  // 1. التأكد من أن الطلب هو POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // 2. استخراج البيانات من جسم الطلب
    const { images, additionalText } = req.body;

    if (!images || images.length === 0) {
      return res.status(400).json({ error: 'No images provided' });
    }

    // 3. قراءة المفتاح السري من متغيرات البيئة
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not set in environment variables.');
      return res.status(500).json({ error: 'Server configuration error: API key missing.' });
    }

    // 4. تهيئة Gemini
    const ai = new GoogleGenAI({ apiKey });
    
    // تحويل الصور إلى الصيغة التي يتوقعها Gemini
    const imageParts = images.map((img: string) => ({
      inlineData: {
        data: img.split(',')[1],
        mimeType: img.split(';')[0].split(':')[1],
      },
    }));

    // 5. تجهيز الأمر (Prompt) مع إضافة الـ UPS
    const prompt = `
      أنت خبير في أنظمة كاميرات المراقبة. قم باستخراج بيانات المشروع من هذه الصور.
      ${additionalText ? `معلومات إضافية من المستخدم: ${additionalText}` : ''}
      
      قم بإرجاع النتيجة بتنسيق JSON فقط (بدون أي نصوص إضافية أو Markdown) بالمفاتيح التالية:
      {
        "facilityName": "اسم المنشأة",
        "licenseOrPlotNo": "رقم الرخصة",
        "area": "المنطقة",
        "noOfCameras": 0,
        "cameras": [
          { "model": "موديل الكاميرا", "serialNumber": "الرقم التسلسلي", "location": "INDOOR أو OUTDOOR" }
        ],
        "recorders": [
          { "type": "NVR أو DVR", "channels": "16 CH", "model": "الموديل", "serialNumber": "الرقم التسلسلي" }
        ],
        "ups": {
          "quantity": 1,
          "model": "موديل الـ UPS",
          "serialNumber": "الرقم التسلسلي للـ UPS"
        }
      }
    `;

    // 6. إرسال الطلب إلى Gemini
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite', // النموذج الخفيف السريع
      contents: [{ role: 'user', parts: [{ text: prompt }, ...imageParts] }],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error('No response text from Gemini.');
    }

    // 7. إرجاع النتيجة بنجاح إلى الواجهة الأمامية
    return res.status(200).json(JSON.parse(responseText));

  } catch (error: any) {
    console.error('Error in /api/extract:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}