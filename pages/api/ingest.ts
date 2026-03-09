import type { NextApiRequest, NextApiResponse } from 'next'
import { IncomingForm } from 'formidable'
import fs from 'fs'
import pdfParse from 'pdf-parse'
import * as mammoth from 'mammoth'
import { getEmbedding } from '../../lib/embeddings'
import { insertDocument } from '../../lib/sqlite'

export const config = {
  api: {
    bodyParser: false,
  },
}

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

    // create embedding and store
    const embedding = await getEmbedding(text.substring(0, 5000))
    const id = insertDocument(file.originalFilename || file.newFilename || 'uploaded', text, embedding)

    // remove temp file
    try { fs.unlinkSync(filePath) } catch (e) {}

    return res.status(200).json({ id })
  } catch (err: any) {
    console.error('ingest error', err)
    return res.status(500).json({ error: err.message || 'failed' })
  }
}
