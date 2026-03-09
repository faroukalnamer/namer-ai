import type { NextApiRequest, NextApiResponse } from 'next'
import axios from 'axios'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { query } = req.body
  if (!query) return res.status(400).json({ error: 'Query is required' })

  try {
    // Prefer SerpAPI if key present
    const serpKey = process.env.SERPAPI_KEY
    if (serpKey) {
      const resp = await axios.get('https://serpapi.com/search.json', {
        params: { q: query, api_key: serpKey, engine: 'google' },
      })
      return res.status(200).json({ source: 'serpapi', data: resp.data })
    }

    // fallback: not configured
    return res.status(400).json({ error: 'Web search not configured. Set SERPAPI_KEY in .env.local' })
  } catch (err: any) {
    console.error('web-search error', err)
    return res.status(500).json({ error: err.message || 'failed' })
  }
}
