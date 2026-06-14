import type { Config } from '@netlify/functions'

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
    const apiKey = Netlify.env.get('YOUTUBE_API_KEY') || Netlify.env.get('VITE_YOUTUBE_API_KEY') || ''

    if (!topic?.trim()) {
      return new Response(JSON.stringify({ error: 'Missing search topic' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'YOUTUBE_API_KEY is not defined' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const maxResults = 25
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(topic)}&maxResults=${maxResults}&type=video&order=relevance&key=${apiKey}`
    const response = await fetch(searchUrl)

    if (!response.ok) {
      const errText = await response.text()
      throw new Error(`YouTube API error: ${response.status} - ${errText}`)
    }

    const data: any = await response.json()
    const videos = (data.items || [])
      .filter((item: any) => item.id?.videoId)
      .map((item: any) => ({
        id: item.id.videoId,
        title: item.snippet?.title || 'YouTube Video',
        description: item.snippet?.description || 'Relevant video content for your search.',
        thumbnail:
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.default?.url ||
          'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop',
        channel: item.snippet?.channelTitle || 'YouTube',
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      }))

    return Response.json(videos)
  } catch (error: any) {
    console.error('YouTube search error:', error)
    return new Response(JSON.stringify({ error: 'Unable to perform YouTube search' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

export const config: Config = {
  path: '/api/research/youtube',
}
