import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { problem, code, language, status, userApiKey } = await req.json();
    const apiKey = userApiKey || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { reply: 'Bạn hãy nhập Gemini API Key miễn phí để dùng AI Mentor nhé!' },
        { status: 400 }
      );
    }

    const prompt = `Bạn là trợ giảng CNTT. Sinh viên đang giải bài: "${problem}".
Ngôn ngữ: ${language}. Trạng thái chấm bài: ${status}.
Code của sinh viên:
\`\`\`${language}
${code}
\`\`\`
Hãy chỉ ra ngắn gọn nguyên nhân gây ra lỗi ${status} hoặc cách tối ưu thuật toán bằng tiếng Việt dễ hiểu. Không viết sẵn toàn bộ đáp án hoàn chỉnh.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Không nhận được phản hồi từ AI.';
    return NextResponse.json({ reply });
  } catch (error) {
    return NextResponse.json({ reply: 'Lỗi kết nối AI Mentor.' }, { status: 500 });
  }
}
