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
        }
        return {
          role: 'user' as const,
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
    const { topic } = body
    const newsApiKey = Netlify.env.get('NEWS_API_KEY') || ''

    if (newsApiKey) {
      try {
        const searchUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(topic)}&sortBy=relevance&pageSize=6&apiKey=${newsApiKey}`
        const response = await fetch(searchUrl)

        if (response.ok) {
          const data: any = await response.json()
          if (data.status === 'ok' && Array.isArray(data.articles) && data.articles.length > 0) {
            const formattedArticles = data.articles.map((item: any, index: number) => {
              const relevanceScore = Math.max(75, 99 - index * 3)
              const sourceName = item.source?.name || 'News Network'
              const publishedDateStr = item.publishedAt
                ? new Date(item.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                : 'Recent'
              return {
                title: item.title || 'Industry News Update',
                source: `${sourceName} • ${publishedDateStr}`,
                summary: item.description || item.content || 'No summary provided.',
                url: item.url || 'https://techcrunch.com',
                relevanceScore,
                category: 'News',
              }
            })
            return Response.json(formattedArticles)
          }
        }
      } catch (apiError) {
        console.warn('NewsAPI fetch failed, using AI fallback:', apiError)
      }
    }

    const responseText = await generateAIContent(
      'gemini-2.5-flash',
      '',
      [{ role: 'user', parts: [{ text: `Provide 5 recent industry news articles or resources about ${topic} for career research. Format as JSON array with title, source, summary, url, relevanceScore (1-100).` }] }],
      'application/json'
    )
    return Response.json(JSON.parse(responseText || '[]'))
  } catch (error: any) {
    console.error('Research query error:', error)
    return new Response(JSON.stringify({ error: 'Failed to fetch research' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

export const config: Config = {
  path: '/api/research/query',
}
