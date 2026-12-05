module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { imageBase64, mimeType, rawText } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return res.status(500).json({ error: 'Thiếu GEMINI_API_KEY trên server' });
    }

    const prompt = `Trích xuất danh sách lịch thi thành mảng JSON thuần (không kèm markdown).
Mỗi phần tử gồm: { "subject": "tên môn", "date": "YYYY-MM-DD", "start": "HH:MM", "end": "HH:MM", "room": "phòng thi và cơ sở", "note": "nhóm lớp, loại thi" }.
Nếu có tổng số phút thay vì giờ kết thúc, hãy tự cộng vào giờ bắt đầu.`;

    const parts = [{ text: prompt }];
    if (rawText) parts.push({ text: rawText });
    if (imageBase64) {
        parts.push({ inline_data: { mime_type: mimeType || 'image/png', data: imageBase64 } });
    }

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts }],
                    generationConfig: { responseMimeType: 'application/json' }
                })
            }
        );

        const data = await response.json();
        const jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        return res.status(200).json({ exams: JSON.parse(jsonText) });
    } catch (err) {
        return res.status(500).json({ error: 'Lỗi xử lý AI', detail: err.message });
    }
}