import type { Config } from '@netlify/functions'
import { GoogleGenAI } from '@google/genai'
import OpenAI from 'openai'

async function generateAIContent(
  model: string,
  systemInstruction: string,
  messages: any[],
  responseMimeType?: string
): Promise<string> {
  const apiKey = Netlify.env.get('GEMINI_API_KEY') || ''

  if (apiKey.startsWith('sk-or-v1-')) {
    const openRouterModel = model.includes('pro') ? 'google/gemini-2.5-pro' : 'google/gemini-2.5-flash'
    const openai = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey,
    })

    const formattedMessages = [
      ...(systemInstruction ? [{ role: 'system' as const, content: systemInstruction }] : []),
      ...messages.map((m: any) => {
        let textVal = ''
        if (Array.isArray(m.parts)) {
          textVal = m.parts[0]?.text || ''
        } else if (typeof m.content === 'string') {
          textVal = m.content
        } else if (typeof m.text === 'string') {
          textVal = m.text
        }
        return {
          role: (m.role === 'model' || m.sender === 'bot' ? 'assistant' : 'user') as 'assistant' | 'user',
          content: textVal,
        }
      }),
    ]

    const response = await openai.chat.completions.create({
      model: openRouterModel,
      messages: formattedMessages,
      max_tokens: 2000,
      response_format: responseMimeType === 'application/json' ? { type: 'json_object' } : undefined,
    })
    return response.choices?.[0]?.message?.content || ''
  } else {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model,
      contents: messages,
      config: { systemInstruction, responseMimeType },
    })
    return response.text || ''
  }
}

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  try {
    const body = await req.json()
    const { mode, experienceLevel, company, topic, resumeContext, messages, userText, message, history, systemInstruction } = body

    let systemPrompt = ''
    let chatMessages = []

    if (mode) {
      if (mode === 'companion') {
        systemPrompt =
          'You are a warm, casual, and highly empathetic companion chatbot. Your goal is to talk with the user about anything on their mind, help them relax, have casual conversations, share jokes, or provide a safe space to vent. Keep your tone lighthearted, friendly, caring, and conversational. Do not behave like an interviewer; be a supportive friend. Keep your responses relatively short, conversational, and friendly.'
      } else {
        systemPrompt =
          `You are a world-class AI Interviewer and Technical Coach. You are conducting a mock technical interview for a ${experienceLevel || 'Beginner'} level role at ${company || 'a tech company'} on the topic of ${topic || 'general technical topics'}. ` +
          `${resumeContext ? `Here is the candidate's resume/background for context: ${resumeContext}\n\n` : ''}` +
          `Your job is to conduct an interactive mock interview. When asking questions, ask exactly one question at a time. ` +
          `If the user asks for a question (e.g., starting with QUESTION_REQUEST), respond directly by asking a single high-quality question suited for their target experience level and topic. Do not provide answers, solutions, or lists of multiple questions. ` +
          `When the user provides an answer (starting with USER_ANSWER), acknowledge their input with brief constructive feedback or follow-up question, but DO NOT list the answer. ` +
          `If the interview is complete (starting with INTERVIEW_COMPLETE), provide a comprehensive, deep analysis of their interview performance. Include: Overall Score (0-100), Strengths (as a clear bulleted list), Areas for Improvement (as a clear bulleted list), and separate rating numbers (from 1 to 10) for Communication, Technical, and Confidence. ` +
          `Format the final analysis clearly with standard labels (e.g., 'Overall Score: XX', 'Strengths:', 'Areas for Improvement:', 'Communication: X/10', 'Technical: X/10', 'Confidence: X/10', followed by a 'Detailed Feedback' section) so that a regex script can easily parse the scores and bullet points.`
      }

      chatMessages = (messages || [])
        .filter((m: any) => m.sender === 'user' || m.sender === 'bot')
        .map((m: any) => ({
          role: m.sender === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        }))

      const responseText = await generateAIContent(
        'gemini-2.5-flash',
        systemPrompt,
        [...chatMessages, { role: 'user', parts: [{ text: userText }] }]
      )

      return Response.json({ success: true, response: responseText, text: responseText })
    } else {
      chatMessages = history || []
      const responseText = await generateAIContent(
        'gemini-2.5-flash',
        systemInstruction || 'You are a professional technical interviewer.',
        [...chatMessages, { role: 'user', parts: [{ text: message }] }]
      )

      return Response.json({ success: true, response: responseText, text: responseText })
    }
  } catch (error: any) {
    console.error('Interview chat error:', error)
    return new Response(JSON.stringify({ success: false, error: error.message || 'Failed to generate AI response' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

export const config: Config = {
  path: '/api/interview/chat',
}
