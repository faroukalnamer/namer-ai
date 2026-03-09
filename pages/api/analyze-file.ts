import type { NextApiRequest, NextApiResponse } from 'next'
import { IncomingForm } from 'formidable'
import fs from 'fs'
import pdfParse from 'pdf-parse'
import * as mammoth from 'mammoth'
import { OpenAI } from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export const config = { api: { bodyParser: false } }

async function extractText(filePath: string, mimeType?: string) {
  const buf = fs.readFileSync(filePath)
  if (mimeType === 'application/pdf') {
    const data = await pdfParse(buf)
    return data.text
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ buffer: buf })
    return result.value
  }
  return buf.toString('utf-8')
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const form = new IncomingForm()
    const [fields, files] = await new Promise((resolve, reject) => {
      form.parse(req, (err, f, fi) => (err ? reject(err) : resolve([f, fi])))
    })

    const file = (files as any).file
    if (!file) return res.status(400).json({ error: 'No file uploaded' })

    const filePath = file.filepath || file.path
    const mime = file.mimetype || 'text/plain'
    const text = await extractText(filePath, mime)

    // Analyze with OpenAI
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'أنت محلل نصوص احترافي. حلل المستند التالي وقدم ملخصاً ونقاطاً رئيسية.' },
        { role: 'user', content: `حلل هذا المستند:\n\n${text.substring(0, 3000)}` },
      ],
      max_tokens: 1024,
    })

    const analysis = response.choices[0]?.message?.content || 'لم أتمكن من تحليل الملف'

    try { fs.unlinkSync(filePath) } catch (e) {}

    return res.status(200).json({ analysis })
  } catch (err: any) {
    console.error('analyze-file error', err)
    return res.status(500).json({ error: err.message || 'failed' })
  }
}
