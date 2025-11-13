import { GoogleGenAI, Type } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GENIE_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'GEMINI_API_KEY not configured on server' });
    return;
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const { type } = req.body || {};

    if (type === 'categorize') {
      const { notes, categories } = req.body;
      const categoryNames = (categories || []).map((c: any) => c.name).join(', ');
      const prompt = `Categorize the following expense note: "${notes}". The available categories are: ${categoryNames}. Respond with only one category name from the list. If no category is a good fit, respond with \"Other\".`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING }
            },
            required: ['category']
          }
        }
      });

      const text = response.text.trim();
      let parsed;
      try { parsed = JSON.parse(text); } catch (e) { parsed = { category: text }; }
      const category = parsed?.category || 'Other';
      res.status(200).json({ category });
      return;
    }

    if (type === 'insights') {
      const { expenses, goals } = req.body;
      const prompt = `
        You are a helpful AI assistant that analyzes personal finance data. Based on the provided expense data and savings goals, provide actionable insights and smart recommendations to help the user improve their spending habits and reach their goals faster.
        - Identify top spending categories.
        - Point out any significant spending increases.
        - Give practical tips on how to save money in their high-spending areas.
        - Relate the spending to their savings goals and suggest how they could adjust their budget to accelerate progress.
        - Use an encouraging and friendly tone.
        - Format your response using markdown. Use headings, bullet points, and bold text for readability.

        **Expense Data (last 3 months):**
        ${JSON.stringify((expenses || []).slice(-50), null, 2)}

        **Savings Goals:**
        ${JSON.stringify(goals || [], null, 2)}
      `;

      const response = await ai.models.generateContent({ model: 'gemini-2.5-pro', contents: prompt });
      res.status(200).json({ text: response.text });
      return;
    }

    res.status(400).json({ error: 'Invalid type' });
  } catch (error) {
    console.error('Server error in /api/gemini', error);
    res.status(500).json({ error: 'Server error', details: String(error) });
  }
}
