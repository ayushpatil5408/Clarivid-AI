import express from 'express'

const router = express.Router()

/**
 * Splits long narration text into <= 180-char chunks at sentence/word boundaries
 * so Google TTS can synthesize arbitrarily long scene scripts cleanly.
 */
function chunkText(text, maxLen = 180) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return []

  const sentences = clean.match(/[^.!?]+[.!?]*/g) || [clean]
  const chunks = []
  let current = ''

  for (const sentence of sentences) {
    const trimmed = sentence.trim()
    if (!trimmed) continue

    if ((current + ' ' + trimmed).trim().length <= maxLen) {
      current = (current + ' ' + trimmed).trim()
    } else {
      if (current) chunks.push(current)
      if (trimmed.length <= maxLen) {
        current = trimmed
      } else {
        // Split very long sentence by words
        const words = trimmed.split(' ')
        current = ''
        for (const w of words) {
          if ((current + ' ' + w).trim().length <= maxLen) {
            current = (current + ' ' + w).trim()
          } else {
            if (current) chunks.push(current)
            current = w.slice(0, maxLen)
          }
        }
      }
    }
  }
  if (current) chunks.push(current)
  return chunks
}

router.post('/', async (req, res) => {
  try {
    const { text, lang } = req.body || {}
    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'text is required' })
    }

    const tl = lang === 'hi' || lang === 'hinglish' ? 'hi' : 'en'
    const chunks = chunkText(text, 180)
    if (chunks.length === 0) {
      return res.status(400).json({ error: 'empty text' })
    }

    const audioBuffers = []
    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
        }
      })
      if (!resp.ok) {
        throw new Error(`TTS upstream returned ${resp.status}`)
      }
      const arrBuf = await resp.arrayBuffer()
      audioBuffers.push(Buffer.from(arrBuf))
    }

    const combined = Buffer.concat(audioBuffers)
    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('Content-Length', combined.length)
    res.setHeader('Cache-Control', 'no-store')
    return res.send(combined)
  } catch (err) {
    console.error('[TTS] Failed to synthesize voiceover:', err.message)
    return res.status(502).json({ error: 'Voiceover synthesis failed', detail: err.message })
  }
})

export default router
