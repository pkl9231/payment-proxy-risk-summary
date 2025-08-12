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
  
  const summary = `Risk Level: ${riskLevel.toUpperCase()} (${(score * 100).toFixed(0)}%)
Key Issues: ${reasons.slice(0, 3).join("; ")}
Recommended Action: ${action}
Confidence: ${(confidence * 100).toFixed(0)}%`;

  return { summary, action, confidence, additionalChecks };
}

export async function llmOpenAI(input: LLMInput): Promise<LLMResponse> {
  if (!process.env.OPENAI_API_KEY) {
    return llmSummaryMock(input);
  }

  try {
    const prompt = `You are a payment risk analyst. Analyze this transaction and provide a concise risk assessment.

Transaction Details:
- Amount: ${input.amount} ${input.currency}
- Payment Source: ${input.source}
- Email: ${input.email || 'Not provided'}
- Country: ${input.country || 'Unknown'}
- Time: ${input.timeOfDay !== undefined ? `${input.timeOfDay}:00` : 'Unknown'}

Risk Analysis:
- Risk Score: ${input.score} (${(input.score * 100).toFixed(0)}%)
- Risk Level: ${input.riskLevel}
- Risk Reasons: ${input.reasons.join(", ")}
- Recommendations: ${input.recommendations.join(", ")}

Provide a JSON response with:
1. "summary": Brief risk summary (max 100 words)
2. "action": One of ["proceed", "review", "block", "manual_review"]
3. "confidence": Confidence level (0-1)
4. "additionalChecks": Array of 2-3 specific checks to perform

Focus on actionable insights and clear recommendations.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { 
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 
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
    console.error("LLM service error:", error);
    return llmSummaryMock(input);
  }
}

// Enhanced LLM service with multiple providers
export async function llmAnalyze(input: LLMInput): Promise<LLMResponse> {
  // Try OpenAI first, fallback to mock
  try {
    return await llmOpenAI(input);
  } catch (error) {
    console.warn("OpenAI failed, using mock LLM:", error);
    return llmSummaryMock(input);
  }
}