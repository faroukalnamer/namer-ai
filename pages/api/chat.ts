import type { NextApiRequest, NextApiResponse } from 'next'
import { OpenAI } from 'openai'

interface RequestBody {
  message: string
  context?: Array<{ role: string; content: string }>
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { message, context = [] }: RequestBody = req.body
  if (!message || message.trim() === '') return res.status(400).json({ error: 'Message is required' })

  try {
    const messages = [
      ...context.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      { role: 'user', content: message },
    ]

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages,
      max_tokens: 1024,
      temperature: 0.7,
    })

    const reply = response.choices[0]?.message?.content || 'لم أستطع إنشاء رد.'
    return res.status(200).json({ reply })
  } catch (err: any) {
    console.error('chat error', err)
    return res.status(500).json({ error: err.message || 'failed' })
  }
}
