import { OpenAI } from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function getEmbedding(text: string): Promise<number[]> {
  const resp = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  })

  const emb = resp.data[0].embedding as number[]
  return emb
}

export function cosineSimilarity(a: number[], b: number[]) {
  const dot = a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0)
  const norma = Math.sqrt(a.reduce((s, v) => s + v * v, 0))
  const normb = Math.sqrt(b.reduce((s, v) => s + v * v, 0))
  if (norma === 0 || normb === 0) return 0
  return dot / (norma * normb)
}
