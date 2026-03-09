import { useState, useRef, useEffect } from 'react'
import axios from 'axios'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  useEffect(() => { scrollToBottom() }, [messages])

  const pushAssistant = (content: string) => {
    const assistantMessage: Message = { id: Date.now().toString(), role: 'assistant', content, timestamp: new Date() }
    setMessages((p) => [...p, assistantMessage])
  }

  const handleSendMessage = async () => {
    if (!input.trim()) return
    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: input, timestamp: new Date() }
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await axios.post('/api/chat', { message: input, context: messages })
      pushAssistant(response.data.reply)
    } catch (err) {
      pushAssistant('عذراً، حدث خطأ في الخدمة.')
    } finally { setLoading(false) }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0]
    if (!uploadedFile) return
    setFile(uploadedFile)
    setLoading(true)

    const formData = new FormData()
    formData.append('file', uploadedFile)

    try {
      const response = await axios.post('/api/analyze-file', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      pushAssistant(`📄 تحليل الملف:\n\n${response.data.analysis}`)
    } catch (err) {
      pushAssistant('خطأ في تحليل الملف.')
    } finally { setLoading(false); setFile(null) }
  }

  const handleIngestFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0]
    if (!uploadedFile) return
    setLoading(true)
    const formData = new FormData(); formData.append('file', uploadedFile)
    try { await axios.post('/api/ingest', formData, { headers: { 'Content-Type': 'multipart/form-data' } }); pushAssistant('تم إدخال الملف في قاعدة البيانات.') } catch (err) { pushAssistant('فشل إدخال الملف.') } finally { setLoading(false) }
  }

  const handleSearchDB = async () => {
    if (!input.trim()) return
    setLoading(true)
    try {
      const resp = await axios.post('/api/search-db', { query: input, topK: 3 })
      pushAssistant(`نتائج البحث داخل المستندات:\n\n${resp.data.answer}`)
    } catch (err) { pushAssistant('فشل البحث داخل المستندات.') } finally { setLoading(false) }
  }

  const handleWebSearch = async () => {
    if (!input.trim()) return
    setLoading(true)
    try {
      const resp = await axios.post('/api/web-search', { query: input })
      pushAssistant('نتائج البحث على الويب تم جلبها. راجع الكونسول للمخرجات.')
      console.log('web search', resp.data)
    } catch (err) { pushAssistant('فشل البحث على الويب. تأكد من إعداد SERPAPI_KEY.') } finally { setLoading(false) }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage() } }

  return (
    <div style={styles.container}>
      <header style={styles.header}><h1>🤖 Namer AI</h1><p>محرك ذكاء اصطناعي للبحث والتحليل والإجابة على الأسئلة</p></header>
      <main style={styles.main}>
        <div style={styles.messagesContainer}>
          {messages.length === 0 && <div style={styles.emptyState}><p>👋 مرحباً! اسأل أو ارفع ملف لتحليله.</p></div>}
          {messages.map((msg) => (
            <div key={msg.id} style={{ ...styles.message, ...(msg.role === 'user' ? styles.userMessage : styles.assistantMessage) }}>
              <p style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</p>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div style={styles.inputArea}>
          <div style={styles.fileUpload}>
            <label style={styles.fileLabel}>📎 رفع ملف (تحليل)</label>
            <input type="file" accept=".pdf,.docx,.txt" onChange={handleFileUpload} disabled={loading} style={styles.fileInput} />
            <label style={styles.fileLabel}>🗄️ إدخال للبحث</label>
            <input type="file" accept=".pdf,.docx,.txt" onChange={handleIngestFile} disabled={loading} style={styles.fileInput} />
          </div>

          <div style={styles.inputGroup}>
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={handleKeyPress} placeholder="اكتب سؤالك أو عبارة البحث..." disabled={loading} style={styles.input} />
            <button onClick={handleSendMessage} disabled={loading} style={{ ...styles.button, ...(loading ? styles.buttonDisabled : {}) }}>{loading ? 'جاري...' : 'إرسال'}</button>
            <button onClick={handleSearchDB} disabled={loading} style={{ ...styles.buttonSecondary }}>{'بحث داخل المستندات'}</button>
            <button onClick={handleWebSearch} disabled={loading} style={{ ...styles.buttonSecondary }}>{'بحث على الويب'}</button>
          </div>
        </div>
      </main>
    </div>
  )
}

const styles: { [key: string]: React.CSSProperties } = {
  container: { display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#2d3748', color: '#fff', padding: '20px', textAlign: 'center' },
  main: { display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', padding: '20px' },
  messagesContainer: { flex: 1, overflowY: 'auto', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' },
  emptyState: { textAlign: 'center', padding: '40px', color: '#666' },
  message: { padding: '12px 16px', borderRadius: '8px', maxWidth: '70%', wordWrap: 'break-word', lineHeight: '1.5' },
  userMessage: { alignSelf: 'flex-end', backgroundColor: '#3182ce', color: '#fff' },
  assistantMessage: { alignSelf: 'flex-start', backgroundColor: '#e2e8f0', color: '#333' },
  inputArea: { display: 'flex', flexDirection: 'column', gap: '10px' },
  fileUpload: { display: 'flex', alignItems: 'center', gap: '10px' },
  fileLabel: { cursor: 'pointer', color: '#2d3748', fontWeight: 'bold' },
  fileInput: { cursor: 'pointer' },
  inputGroup: { display: 'flex', gap: '10px' },
  input: { flex: 1, padding: '12px', border: '1px solid #cbd5e0', borderRadius: '4px', fontSize: '14px', fontFamily: 'inherit' },
  button: { padding: '12px 24px', backgroundColor: '#48bb78', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' },
  buttonDisabled: { backgroundColor: '#a0aec0', cursor: 'not-allowed' },
  buttonSecondary: { padding: '10px 14px', backgroundColor: '#2b6cb0', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' },
}
