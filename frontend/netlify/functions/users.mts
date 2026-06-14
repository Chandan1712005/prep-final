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
    const { clerkid } = body

    if (!clerkid) {
      return new Response(JSON.stringify({ error: 'clerkid is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    return Response.json({ success: true, clerkid })
  } catch (error: any) {
    console.error('User sync error:', error)
    return new Response(JSON.stringify({ error: 'Failed to sync user' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

export const config: Config = {
  path: '/api/users',
}
