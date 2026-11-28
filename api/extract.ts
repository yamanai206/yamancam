// api/extract.ts
import { GoogleGenAI } from '@google/genai';

export const config = {
  runtime: 'edge', // استخدام Edge Runtime لأداء أفضل وتوافق مع Vercel
};

export default async function handler(req: Request) {
  // 1. التأكد من أن الطلب هو POST
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    // 2. قراءة البيانات من الطلب
    const { images, additionalText } = await req.json();

    if (!images || images.length === 0) {
      return new Response(JSON.stringify({ error: 'No images provided' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 3. قراءة المفتاح السري من متغيرات البيئة (بدون VITE_)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not set in environment variables.');
      return new Response(JSON.stringify({ error: 'Server configuration error: API key missing.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 4. تهيئة Gemini واستدعاء النموذج
    const ai = new GoogleGenAI({ apiKey });
    
    // تحويل الصور إلى الصيغة التي يتوقعها Gemini
    const imageParts = images.map((img: string) => ({
      inlineData: {
        data: img.split(',')[1],
        mimeType: img.split(';')[0].split(':')[1],
      },
    }));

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
        ]
      }
    `;

    // استخدام النموذج الخفيف المناسب للمهام البسيطة
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [{ role: 'user', parts: [{ text: prompt }, ...imageParts] }],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error('No response text from Gemini.');
    }

    // 5. إرجاع النتيجة إلى الواجهة الأمامية
    return new Response(responseText, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in /api/extract:', error);
    return new Response(JSON.stringify({ error: error.message || 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}