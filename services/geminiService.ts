import { Expense, Category, Goal } from "../types";

const callApi = async (payload: any) => {
  const resp = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Server error: ${resp.status} ${text}`);
  }
  return resp.json();
};

export const categorizeExpense = async (notes: string, categories: Category[]): Promise<string> => {
  if (!notes.trim()) return 'Other';
  try {
    const result = await callApi({ type: 'categorize', notes, categories });
    return result?.category || 'Other';
  } catch (err) {
    console.error('Error calling /api/gemini for categorize:', err);
    return 'Other';
  }
};

export const getSpendingInsights = async (expenses: Expense[], goals: Goal[]): Promise<string> => {
  if (expenses.length < 5) return 'Not enough data for insights. Keep tracking your expenses to get personalized suggestions.';
  try {
    const result = await callApi({ type: 'insights', expenses, goals });
    return result?.text || 'Sorry, I could not generate insights at the moment.';
  } catch (err) {
    console.error('Error calling /api/gemini for insights:', err);
    return 'Sorry, I could not generate insights at the moment.';
  }
};
