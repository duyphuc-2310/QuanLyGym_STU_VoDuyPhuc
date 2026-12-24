// Vercel Serverless Function: POST /api/analyze-meal
// Secure Backend Proxy calling Google Gemini 2.5 Flash Vision API with Structured JSON Output

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isFood: { type: 'BOOLEAN' },
    foodName: { type: 'STRING' },
    portionGrams: { type: 'NUMBER' },
    detectedIngredients: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    calories: { type: 'NUMBER' },
    proteinG: { type: 'NUMBER' },
    carbsG: { type: 'NUMBER' },
    fatG: { type: 'NUMBER' },
    healthScore: { type: 'NUMBER' },
    aiFeedback: { type: 'STRING' },
  },
  required: [
    'isFood',
    'foodName',
    'portionGrams',
    'detectedIngredients',
    'calories',
    'proteinG',
    'carbsG',
    'fatG',
    'healthScore',
    'aiFeedback',
  ],
};

async function callGeminiEndpoint(url, prompt, mimeType, cleanBase64) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: String(mimeType || 'image/jpeg'),
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      }),
    });
    clearTimeout(timeoutId);
    return response;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

async function callGeminiModel(model, apiKey, prompt, mimeType, cleanBase64) {
  const isVertexExpressKey = apiKey.startsWith('AQ.');
  const primaryUrl = isVertexExpressKey
    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
    : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response = await callGeminiEndpoint(primaryUrl, prompt, mimeType, cleanBase64);

  // Fallback sang endpoint còn lại nếu key thuộc loại ngược lại
  if (!response.ok && (response.status === 400 || response.status === 401 || response.status === 403 || response.status === 404)) {
    const secondaryUrl = isVertexExpressKey
      ? `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
      : `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const retryRes = await callGeminiEndpoint(secondaryUrl, prompt, mimeType, cleanBase64);
    if (retryRes.ok) return retryRes;
  }

  return response;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-gemini-key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { imageBase64, mimeType = 'image/jpeg', mealType = 'LUNCH', dishHint = '' } = body;

    if (!imageBase64) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chụp hoặc tải ảnh món ăn để AI phân tích.',
      });
    }

    const headerKey = typeof req.headers['x-gemini-key'] === 'string' ? req.headers['x-gemini-key'].trim() : '';
    const apiKey = (process.env.GEMINI_API_KEY || headerKey || '').trim();

    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
      return res.status(503).json({
        success: false,
        code: 'MISSING_API_KEY',
        fallbackToManualDb: true,
        message:
          'Máy chủ chưa cấu hình GEMINI_API_KEY. Hãy thêm GEMINI_API_KEY trên Vercel hoặc nhập Gemini API Key miễn phí để nhận diện ảnh món ăn thật.',
      });
    }

    const cleanBase64 = String(imageBase64).replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

    const prompt = `Bạn là chuyên gia dinh dưỡng thể hình tại Việt Nam (CITYGYM AI Coach).
Hãy quan sát thật kỹ ảnh chụp này (bữa: ${mealType}${dishHint ? `, gợi ý của người dùng: ${dishHint}` : ''}).
Yêu cầu nghiêm ngặt:
1. Nếu ảnh KHÔNG phải thức ăn hoặc đồ uống, trả về isFood = false.
2. Nhận diện CHÍNH XÁC đúng món ăn xuất hiện trong ảnh bằng tiếng Việt (ví dụ: Ức gà áp chảo thái lát, Cơm gạo lứt ức gà, Trứng luộc, Phở bò, Cá hồi áp chảo, Cơm tấm sườn...). TUYỆT ĐỐI KHÔNG đoán bừa sang món khác nếu ảnh chỉ có ức gà hoặc 1 món đơn lẻ.
3. Liệt kê chi tiết từng thành phần thấy trong ảnh kèm ước lượng khối lượng gram thực tế.
4. Tính tổng portionGrams, calories (kcal), proteinG (g), carbsG (g), fatG (g) sát với Bảng thành phần thực phẩm Việt Nam (Viện Dinh dưỡng QG) và USDA.
5. Chấm healthScore (thang 1-10) và viết aiFeedback ngắn gọn 2 câu bằng tiếng Việt cho người tập gym.`;

    let response = await callGeminiModel('gemini-2.5-flash', apiKey, prompt, mimeType, cleanBase64);
    let usedModel = 'Google Gemini 2.5 Flash Vision (Live AI)';

    // Nếu 2.5-flash tạm hết quota hoặc lỗi model, tự chuyển sang 2.0-flash
    if (!response.ok && (response.status === 404 || response.status === 429 || response.status >= 500)) {
      response = await callGeminiModel('gemini-2.0-flash', apiKey, prompt, mimeType, cleanBase64);
      usedModel = 'Google Gemini 2.0 Flash Vision (Live AI)';
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return res.status(response.status === 400 || response.status === 403 ? 401 : response.status).json({
        success: false,
        code: response.status === 429 ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_UPSTREAM_ERROR',
        fallbackToManualDb: true,
        message:
          response.status === 429
            ? 'Gemini API tạm vượt giới hạn lượt gọi (429). Vui lòng thử lại sau ít phút hoặc chọn từ Kho thực phẩm chuẩn.'
            : response.status === 400 || response.status === 403
            ? 'Gemini API Key không hợp lệ hoặc chưa kích hoạt quyền Generative Language API.'
            : `Lỗi kết nối Gemini Vision (${response.status}): ${errText.slice(0, 120)}`,
      });
    }

    const rawJson = await response.json();
    const textContent = rawJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textContent) {
      throw new Error('Gemini không trả về dữ liệu JSON hợp lệ.');
    }

    const parsed = JSON.parse(textContent);

    if (!parsed.isFood) {
      return res.status(422).json({
        success: false,
        code: 'NOT_FOOD_IMAGE',
        fallbackToManualDb: true,
        message:
          'AI không nhận diện được món ăn rõ ràng trong ảnh này. Vui lòng chụp gần đĩa thức ăn hơn hoặc chọn từ Kho thực phẩm chuẩn!',
      });
    }

    return res.status(200).json({
      success: true,
      source: 'GEMINI_VISION_API',
      engine: usedModel,
      message: `AI đã nhận diện chính xác món "${parsed.foodName}" bằng ${usedModel}!`,
      data: parsed,
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      code: 'GEMINI_TIMEOUT_OR_NETWORK',
      fallbackToManualDb: true,
      message:
        'Kết nối Gemini Vision API quá thời gian phản hồi. Bạn có thể chọn nhanh món từ Kho thực phẩm chuẩn Lớp 2 bên cạnh.',
    });
  }
}
