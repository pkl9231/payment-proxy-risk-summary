import fetch from "node-fetch";
import { config } from "../config/config";

interface LLMInput {
  amount: number;
  currency: string;
  score: number;
  reasons: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  recommendations: string[];
  email?: string;
  source: string;
  country?: string;
  timeOfDay?: number;
}

interface LLMResponse {
  summary: string;
  action: 'proceed' | 'review' | 'block' | 'manual_review';
  confidence: number;
  additionalChecks: string[];
}

export async function llmSummaryMock(input: LLMInput): Promise<LLMResponse> {
  const { score, reasons, riskLevel, recommendations } = input;
  
  const action = score >= config.CRITICAL_RISK_THRESHOLD ? 'block' : 
                 score >= config.BLOCK_THRESHOLD ? 'manual_review' : 
                 score >= 0.3 ? 'review' : 'proceed';
  
  const confidence = Math.max(0.5, 1 - score);
  
  const additionalChecks = recommendations.slice(0, 2);
  
  const summary = `Risk Level: ${riskLevel.toUpperCase()} (${(score * 100).toFixed(0)}%)\nKey Issues: ${reasons.slice(0, 3).join("; ")}\nRecommended Action: ${action}\nConfidence: ${(confidence * 100).toFixed(0)}%`;

  return { summary, action, confidence, additionalChecks };
}

export async function llmOpenAI(input: LLMInput): Promise<LLMResponse> {
  if (!config.OPENAI_API_KEY) {
    return llmSummaryMock(input);
  }

  try {
    const prompt = `You are a payment risk analyst. Analyze this transaction and provide a concise risk assessment.\n\nTransaction Details:\n- Amount: ${input.amount} ${input.currency}\n- Payment Source: ${input.source}\n- Email: ${input.email || 'Not provided'}\n- Country: ${input.country || 'Unknown'}\n- Time: ${input.timeOfDay !== undefined ? `${input.timeOfDay}:00` : 'Unknown'}\n\nRisk Analysis:\n- Risk Score: ${input.score} (${(input.score * 100).toFixed(0)}%)\n- Risk Level: ${input.riskLevel}\n- Risk Reasons: ${input.reasons.join(", ")}\n- Recommendations: ${input.recommendations.join(", ")}\n\nProvide a JSON response with:\n1. "summary": Brief risk summary (max 100 words)\n2. "action": One of ["proceed", "review", "block", "manual_review"]\n3. "confidence": Confidence level (0-1)\n4. "additionalChecks": Array of 2-3 specific checks to perform\n\nFocus on actionable insights and clear recommendations.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { 
        Authorization: `Bearer ${config.OPENAI_API_KEY}`, 
        "Content-Type": "application/json" 
      },
      body: JSON.stringify({
        model: config.LLM_MODEL,
        messages: [{ role: "user", content: prompt }],
        max_tokens: config.LLM_MAX_TOKENS,
        temperature: 0.3,
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json() as any;
    const content = data?.choices?.[0]?.message?.content?.trim();
    
    if (!content) {
      throw new Error("Empty response from OpenAI");
    }

    try {
      const parsed = JSON.parse(content);
      return {
        summary: parsed.summary || "Risk analysis completed",
        action: parsed.action || "review",
        confidence: parsed.confidence || 0.5,
        additionalChecks: parsed.additionalChecks || []
      };
    } catch (parseError) {
      console.error("Failed to parse LLM response:", parseError);
      return llmSummaryMock(input);
    }

  } catch (error) {
    console.error("LLM service error (OpenAI):", error);
    return llmSummaryMock(input);
  }
}

export async function llmGemini(input: LLMInput): Promise<LLMResponse> {

  if (!config.GEMINI_API_KEY) {
    return llmSummaryMock(input);
  }





//   curl --location 'https://  generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent' \
// --header 'Content-Type: application/json' \
// --header 'X-goog-api-key: AIzaSyBMA5CVsl4oepDwODYG3vyc2zKR3skx87g' \
// --data '{
//     "contents": [
//       {
//         "parts": [
//           {
//             "text": "Explain how AI works in a few words"
//           }
//         ]
//       }
//     ]
//   }'

  try {
    const prompt = `You are a payment risk analyst. Analyze this transaction and provide a concise risk assessment in JSON.\n\nTransaction Details:\n- Amount: ${input.amount} ${input.currency}\n- Payment Source: ${input.source}\n- Email: ${input.email || 'Not provided'}\n- Country: ${input.country || 'Unknown'}\n- Time: ${input.timeOfDay !== undefined ? `${input.timeOfDay}:00` : 'Unknown'}\n\nRisk Analysis:\n- Risk Score: ${input.score} (${(input.score * 100).toFixed(0)}%)\n- Risk Level: ${input.riskLevel}\n- Risk Reasons: ${input.reasons.join(", ")}\n- Recommendations: ${input.recommendations.join(", ")}\n\nReturn a strict JSON object with keys: summary, action (one of proceed|review|block|manual_review), confidence (0-1), additionalChecks (array of 2-3 items).`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(config.GEMINI_API_KEY!)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: Math.max(64, config.LLM_MAX_TOKENS),
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json() as any;
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    try {
      const parsed = JSON.parse(text);

      return {
        summary: parsed.summary || "Risk analysis completed",
        action: parsed.action || "review",
        confidence: parsed.confidence || 0.5,
        additionalChecks: parsed.additionalChecks || []
      };
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", parseError);
      return llmSummaryMock(input);
    }
  } catch (error) {
    console.error("LLM service error (Gemini):", error);
    return llmSummaryMock(input);
  }
}

// Enhanced LLM service with provider selection and fallbacks
export async function llmAnalyze(input: LLMInput): Promise<LLMResponse> {
  // Preferred provider via config
  const provider = (config.LLM_PROVIDER || "gemini").toLowerCase();

  if (provider === "gemini" && config.GEMINI_API_KEY) {
    const result = await llmGemini(input);
    if (result) return result;
  }

  if (provider === "openai" && config.OPENAI_API_KEY) {
    const result = await llmOpenAI(input);
    if (result) return result;
  }

  // If preferred not available, try the other
  if (config.OPENAI_API_KEY && provider !== "openai") {
    const result = await llmOpenAI(input);
    if (result) return result;
  }

  if (config.GEMINI_API_KEY && provider !== "gemini") {
    const result = await llmGemini(input);
    if (result) return result;
  }

  // Fallback to mock
  return llmSummaryMock(input);
}