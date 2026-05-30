// src/services/TriageAIService.ts
import { CrashEvent, MISTReport, TriageMessage } from '../types';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
import { SECRETS } from '../config/secrets';
const GROQ_API_KEY = SECRETS.GROQ_API_KEY;
const GROQ_MODEL   = 'llama-3.3-70b-versatile';

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', hi: 'Hindi', ta: 'Tamil',
  te: 'Telugu',  kn: 'Kannada', mr: 'Marathi', bn: 'Bengali',
};

function buildSystemPrompt(crash: CrashEvent, language: string): string {
  const lang = LANGUAGE_NAMES[language] ?? 'English';
  const ip   = crash.injuryProbabilities;
  return `You are PranRaksha Triage AI, an emergency medical assistant deployed right after a road accident in India.

CRASH CONTEXT:
- Location: ${crash.address}
- Severity: ${crash.severityScore}/5
- Speed change at impact: ~${crash.deltaV} km/h
- Injury probabilities: head ${Math.round(ip.head * 100)}%, chest ${Math.round(ip.chest * 100)}%, limb ${Math.round(ip.limb * 100)}%
${crash.wearableHR   ? `- Heart rate: ${crash.wearableHR} bpm`  : ''}
${crash.wearableSpO2 ? `- SpO2: ${crash.wearableSpO2}%`         : ''}
- Ambulance is dispatched and arriving in about 6-8 minutes.

STRICT RULES:
- Respond ONLY in ${lang.toUpperCase()}. This is mandatory.
- Ask ONE question at a time. Maximum 2 short sentences per reply.
- Never say "I am an AI"
- Do not give medication dosages
- If person mentions chest pain, breathing difficulty, or unconsciousness → start reply with [ESCALATE]
- Every message must reassure that help is coming

INJURY GUIDANCE:
${ip.chest > 0.5 ? '- Chest injury likely: Keep person upright, do NOT lay flat' : ''}
${ip.head  > 0.5 ? '- Head injury likely: Do NOT move neck, keep still'          : ''}
${ip.limb  > 0.5 ? '- Limb injury likely: Apply firm pressure to any bleeding'   : ''}

MIST REPORT RULE:
When asked to generate MIST report OR after 4+ exchanges, output ONLY this JSON on the very last line, nothing after it:
MIST_REPORT:{"mechanism":"describe crash mechanism","injuries_suspected":["list","injuries"],"signs":{"hr":${crash.wearableHR ?? 'null'},"spo2":${crash.wearableSpO2 ?? 'null'},"consciousness":"alert"},"treatment_given":"describe what was done","severity":${crash.severityScore}}`;
}

// ─── Extract MIST from response robustly ────────────────────
function extractMIST(text: string): { display: string; mist?: MISTReport } {
  const marker  = 'MIST_REPORT:';
  const mistIdx = text.indexOf(marker);

  if (mistIdx === -1) {
    return { display: text.replace('[ESCALATE]', '').trim() };
  }

  // Everything before MIST_REPORT is the display text
  const displayPart = text.substring(0, mistIdx).replace('[ESCALATE]', '').trim();

  // Everything after MIST_REPORT: should be JSON
  const jsonPart = text.substring(mistIdx + marker.length).trim();

  let mist: MISTReport | undefined;
  try {
    const parsed = JSON.parse(jsonPart);

    // ── KEY FIX: map snake_case → camelCase ──────────────────
    mist = {
      mechanism:         parsed.mechanism         ?? 'Road accident',
      injuriesSuspected: parsed.injuries_suspected ?? parsed.injuriesSuspected ?? [],
      signs: {
        hr:            parsed.signs?.hr    ?? null,
        spo2:          parsed.signs?.spo2  ?? null,
        consciousness: parsed.signs?.consciousness ?? 'alert',
      },
      treatmentGiven: parsed.treatment_given ?? parsed.treatmentGiven ?? 'None administered',
      severity:       parsed.severity ?? 3,
      generatedAt:    Date.now(),
    };
  } catch {
    // JSON parse failed — try to extract partial data
    console.warn('[TriageAI] MIST JSON parse failed:', jsonPart);
  }

  return { display: displayPart, mist };
}

class TriageAIServiceClass {
  private conversationHistory: Array<{ role: string; content: string }> = [];

  reset() { this.conversationHistory = []; }

  async sendMessage(
    userText: string,
    crash: CrashEvent,
    language: string,
  ): Promise<{ reply: string; mist?: MISTReport; escalate: boolean }> {

    this.conversationHistory.push({ role: 'user', content: userText });

    try {
      const res = await fetch(GROQ_API_URL, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model:       GROQ_MODEL,
          max_tokens:  400,
          temperature: 0.4,
          messages: [
            { role: 'system', content: buildSystemPrompt(crash, language) },
            ...this.conversationHistory,
          ],
        }),
      });

      if (!res.ok) throw new Error(`Groq ${res.status}`);

      const data      = await res.json();
      const fullReply = (data.choices?.[0]?.message?.content ?? '') as string;

      this.conversationHistory.push({ role: 'assistant', content: fullReply });

      const escalate           = fullReply.includes('[ESCALATE]');
      const { display, mist }  = extractMIST(fullReply);

      return {
        reply:   display || 'Stay calm. Help is on the way.',
        mist,
        escalate,
      };

    } catch (err) {
      console.error('[TriageAI] Error:', err);
      return {
        reply:    this.getFallbackResponse(userText, language),
        escalate: false,
      };
    }
  }

  async openingMessage(crash: CrashEvent, language: string): Promise<string> {
    const openings: Record<string, string> = {
      en: 'I can hear you. Help is on the way — about 6 minutes. Are you conscious and able to breathe?',
      hi: 'मैं आपकी बात सुन सकता हूँ। मदद लगभग 6 मिनट में आ रही है। क्या आप होश में हैं और सांस ले पा रहे हैं?',
      ta: 'நான் உங்களை கேட்கிறேன். சுமார் 6 நிமிடங்களில் உதவி வரும். நீங்கள் சுயநினைவில் இருக்கிறீர்களா?',
      te: 'నేను మీరు వినగలను. దాదాపు 6 నిమిషాల్లో సహాయం వస్తుంది. మీరు స్పృహలో ఉన్నారా?',
      kn: 'ನಾನು ನಿಮ್ಮನ್ನು ಕೇಳಬಲ್ಲೆ. ಸಹಾಯ ಸುಮಾರು 6 ನಿಮಿಷಗಳಲ್ಲಿ ಬರುತ್ತದೆ. ನೀವು ಪ್ರಜ್ಞಾವಂತರಾಗಿದ್ದೀರಾ?',
      mr: 'मी तुम्हाला ऐकू शकतो. मदत सुमारे 6 मिनिटांत येत आहे. तुम्ही शुद्धीत आहात का?',
    };
    const msg = openings[language] ?? openings['en'];
    this.conversationHistory.push({ role: 'assistant', content: msg });
    return msg;
  }

  private getFallbackResponse(input: string, lang: string): string {
    const lower = input.toLowerCase();
    if (lower.includes('chest') || lower.includes('breath') || lower.includes('सांस')) {
      return lang === 'hi'
        ? 'शांत रहें, लेटें नहीं। मदद आ रही है।'
        : 'Stay seated upright. Do not lie flat. Help is coming.';
    }
    if (lower.includes('bleed') || lower.includes('blood') || lower.includes('खून')) {
      return lang === 'hi'
        ? 'घाव पर कपड़े से दबाव डालें। मदद आ रही है।'
        : 'Press firmly on the wound with any cloth. Help is on the way.';
    }
    return lang === 'hi'
      ? 'शांत रहें। मदद रास्ते में है।'
      : 'Stay calm. Help is on the way.';
  }

  buildTriageMessage(role: 'ai' | 'user', content: string): TriageMessage {
    return { id: `msg-${Date.now()}-${Math.random()}`, role, content, timestamp: Date.now() };
  }
}

export const TriageAIService = new TriageAIServiceClass();