import type { NextApiRequest, NextApiResponse } from 'next'
import { getEmbedding, cosineSimilarity } from '../../lib/embeddings'
import { getAllDocuments } from '../../lib/sqlite'
import { OpenAI } from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { query, topK = 3 } = req.body
  if (!query) return res.status(400).json({ error: 'Query is required' })

  try {
    const qEmb = await getEmbedding(query)
    const docs = getAllDocuments()

    const scored = docs.map((d: any) => {
      const emb = JSON.parse(d.embedding)
      const score = cosineSimilarity(qEmb, emb)
      return { ...d, score }
    })

    scored.sort((a: any, b: any) => b.score - a.score)
    const top = scored.slice(0, topK)

    // optional: ask the LLM to synthesize an answer using top docs
    const contextText = top.map((t: any, i: number) => `Source ${i + 1}: ${t.content.substring(0, 1500)}`).join('\n\n')

    const chat = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'أنت مساعد يستخدم مستندات داخلية للرد على الأسئلة بدقة.' },
        { role: 'user', content: `استخدم المستندات التالية للإجابة عن السؤال التالي:\n\n${contextText}\n\nسؤال: ${query}` },
      ],
      max_tokens: 800,
    })

    const answer = chat.choices[0]?.message?.content || ''

    return res.status(200).json({ results: top, answer })
  } catch (err: any) {
    console.error('search-db error', err)
    return res.status(500).json({ error: err.message || 'failed' })
  }
}
