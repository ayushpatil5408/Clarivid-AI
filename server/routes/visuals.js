import express from 'express'
import { callGemini } from '../services/geminiClient.js'

const router = express.Router()

const VALID_ARCHETYPES = new Set([
  'cycle_loop',
  'network_flow',
  'neural_net',
  'tree_graph',
  'physics_orbit',
  'wave_mechanics',
  'timeline_story',
  'comparison_split',
  'equation_math',
  'bar_chart',
  'concept_spotlight'
])

const VALID_PARTICLES = new Set([
  'stars',
  'photons',
  'data_bits',
  'atoms',
  'waves',
  'leaves',
  'geometric'
])

function pickTopicIcon(text, fallback = '💡') {
  const s = String(text || '').toLowerCase()
  if (/\b(delhi|city|cities|fort|monument|temple|palace|empire|dynasty|kingdom|architecture|ruins|heritage)\b/.test(s)) return '🏛️'
  if (/\b(history|ancient|century|era|medieval|colonial|independence|mughal|sultanate|war|treaty)\b/.test(s)) return '📜'
  if (/\b(river|yamuna|ganga|water|ocean|sea|rain|flood|dam|lake)\b/.test(s)) return '🌊'
  if (/\b(mountain|hill|ridge|geography|climate|monsoon|terrain|plateau|map|region|location)\b/.test(s)) return '🗺️'
  if (/\b(culture|art|festival|food|cuisine|language|music|literature|tradition)\b/.test(s)) return '🎭'
  if (/\b(economy|trade|market|finance|gdp|commerce|business|industry|growth)\b/.test(s)) return '📈'
  if (/\b(sun|solar|light|photon|energy|heat)\b/.test(s)) return '☀️'
  if (/\b(plant|leaf|leaves|chloroplast|photosynthesis|tree|forest|botany)\b/.test(s)) return '🌿'
  if (/\b(dna|gene|cell|biology|mitosis|organism|protein|enzyme)\b/.test(s)) return '🧬'
  if (/\b(brain|neural|neuron|ai|machine learning|deep learning|intelligence)\b/.test(s)) return '🧠'
  if (/\b(tcp|http|network|server|client|packet|internet|cloud|router|protocol)\b/.test(s)) return '🌐'
  if (/\b(atom|electron|proton|quantum|nuclear|physics|particle)\b/.test(s)) return '⚛️'
  if (/\b(planet|orbit|gravity|space|galaxy|star|moon|universe)\b/.test(s)) return '🪐'
  if (/\b(wave|sound|frequency|signal|spectrum|oscillation)\b/.test(s)) return '〰️'
  if (/\b(math|geometry|triangle|calculus|equation|theorem|algebra|pythagoras|sulba)\b/.test(s)) return '📐'
  if (/\b(code|program|software|algorithm|database|binary|function)\b/.test(s)) return '💻'
  return fallback
}

function buildEntitiesFromBullets(bullets, heading, palette, defaultIcon) {
  const cleanBullets = Array.isArray(bullets) ? bullets.filter(Boolean) : []
  const items = cleanBullets.length ? cleanBullets.slice(0, 4) : [heading, 'Key Context', 'Core Mechanism', 'Impact & Takeaway']
  return items.map((b, i) => {
    const str = String(b).trim()
    const parts = str.split(/[:—-]/)
    const label = (parts[0] || str).trim().slice(0, 22)
    const sub = (parts.slice(1).join(' ').trim() || str).slice(0, 36)
    return {
      id: `e${i + 1}`,
      icon: pickTopicIcon(str, ['🏛️', '🗺️', '📜', '✨'][i % 4] || defaultIcon),
      label: label || `Point ${i + 1}`,
      sub,
      color: palette[i % palette.length]
    }
  })
}

/**
 * Deterministic semantic fallback visual spec generator using strict word-boundary
 * matching and topic-extracted entities so unrelated visuals never appear.
 */
export function buildHeuristicVisualSpec(title, scene, idx = 0) {
  const heading = scene.heading || scene.keyTerm || `Scene ${idx + 1}`
  const bullets = Array.isArray(scene.bullets) ? scene.bullets : []
  const fullText = `${title || ''} ${heading} ${scene.visual_hint || scene.visualPrompt || ''} ${bullets.join(' ')} ${scene.narration || ''}`.toLowerCase()
  const sceneText = `${heading} ${scene.visual_hint || scene.visualPrompt || ''} ${bullets.join(' ')}`.toLowerCase()
  const mainIcon = pickTopicIcon(fullText, '💡')
  const palette = ['#38BDF8', '#10B981', '#F59E0B', '#A855F7']

  // 1. Photosynthesis / Plant Biology
  if (/\b(photosynthesis|chloroplast|thylakoid|calvin cycle|chlorophyll)\b/.test(fullText)) {
    const isCalvin = /\b(calvin|glucose|cycle)\b/.test(sceneText)
    return {
      scene_id: scene.id || idx + 1,
      archetype: isCalvin ? 'cycle_loop' : 'concept_spotlight',
      mood_color: '#10B981',
      secondary_color: '#F59E0B',
      bg_particles: 'photons',
      center_icon: isCalvin ? '🍬' : '🌿',
      center_label: heading.slice(0, 22),
      entities: [
        { id: 'sun', icon: '☀️', label: 'Sunlight', sub: 'Light Photons', color: '#F59E0B' },
        { id: 'h2o', icon: '💧', label: 'H₂O + CO₂', sub: 'Raw Inputs', color: '#38BDF8' },
        { id: 'atp', icon: '⚡', label: 'ATP & NADPH', sub: 'Energy Carriers', color: '#A855F7' },
        { id: 'o2', icon: '🫧', label: 'Glucose & O₂', sub: 'Clean Output', color: '#10B981' }
      ],
      flows: [
        { from: 'sun', to: 'h2o', label: 'Excites e⁻', particle: '✨' },
        { from: 'h2o', to: 'atp', label: 'Splits H₂O', particle: '💧' },
        { from: 'atp', to: 'o2', label: 'Synthesizes', particle: '⚡' }
      ],
      callouts: bullets.slice(0, 3),
      equation: '6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂'
    }
  }

  // 2. Neural Networks / Deep Learning
  if (/\b(neural network|neural networks|deep learning|perceptron|backpropagation|transformer|machine learning)\b/.test(fullText)) {
    return {
      scene_id: scene.id || idx + 1,
      archetype: 'neural_net',
      mood_color: '#8B5CF6',
      secondary_color: '#06B6D4',
      bg_particles: 'data_bits',
      center_icon: '🧠',
      center_label: heading.slice(0, 22),
      entities: buildEntitiesFromBullets(bullets, heading, ['#38BDF8', '#8B5CF6', '#EC4899', '#10B981'], '🧠'),
      flows: [],
      callouts: bullets.slice(0, 3),
      equation: 'y = σ(W · x + b)'
    }
  }

  // 3. Computer Networking (strictly word-boundary matched!)
  if (/\b(tcp|udp|http|https|ip address|dns|socket|packet|three-way handshake|syn-ack|client-server|router)\b/.test(fullText)) {
    return {
      scene_id: scene.id || idx + 1,
      archetype: 'network_flow',
      mood_color: '#6366F1',
      secondary_color: '#10B981',
      bg_particles: 'data_bits',
      center_icon: '🌐',
      center_label: heading.slice(0, 22),
      entities: [
        { id: 'client', icon: '💻', label: 'Client Node', sub: 'Initiator', color: '#6366F1' },
        { id: 'router', icon: '🛡️', label: 'Protocol Layer', sub: 'Packet Validation', color: '#F59E0B' },
        { id: 'server', icon: '🖥️', label: 'Server Node', sub: 'Responder', color: '#10B981' }
      ],
      flows: [
        { from: 'client', to: 'server', label: 'Request / SYN', particle: '📦' },
        { from: 'server', to: 'client', label: 'Response / ACK', particle: '✅' },
        { from: 'client', to: 'server', label: 'Verified Session', particle: '🔒' }
      ],
      callouts: bullets.slice(0, 3)
    }
  }

  // 4. Data Structure Trees / Graphs
  if (/\b(binary search tree|bst|avl tree|red-black tree|binary tree|heap|recursion tree)\b/.test(fullText)) {
    return {
      scene_id: scene.id || idx + 1,
      archetype: 'tree_graph',
      mood_color: '#06B6D4',
      secondary_color: '#10B981',
      bg_particles: 'geometric',
      center_icon: '🌳',
      center_label: heading.slice(0, 22),
      entities: buildEntitiesFromBullets(bullets, heading, palette, '🌳'),
      flows: [],
      callouts: bullets.slice(0, 3),
      equation: 'Time: O(log n) average'
    }
  }

  // 5. Physics Orbits / Atoms
  if (/\b(gravity|orbit|orbital|solar system|planet|planetary|atom|atomic|electron|nucleus)\b/.test(fullText)) {
    const isAtom = /\b(atom|atomic|electron|nucleus)\b/.test(fullText)
    return {
      scene_id: scene.id || idx + 1,
      archetype: 'physics_orbit',
      mood_color: '#F59E0B',
      secondary_color: '#38BDF8',
      bg_particles: isAtom ? 'atoms' : 'stars',
      center_icon: isAtom ? '⚛️' : '☀️',
      center_label: heading.slice(0, 22),
      entities: buildEntitiesFromBullets(bullets, heading, ['#38BDF8', '#A855F7', '#10B981', '#F59E0B'], isAtom ? '⚛️' : '🪐'),
      flows: [],
      callouts: bullets.slice(0, 3),
      equation: isAtom ? 'E = hf' : 'F = G(m₁m₂)/r²'
    }
  }

  // 6. Wave Mechanics
  if (/\b(wavelength|frequency|sound wave|electromagnetic wave|sine wave|oscillation|doppler|ac current)\b/.test(fullText)) {
    return {
      scene_id: scene.id || idx + 1,
      archetype: 'wave_mechanics',
      mood_color: '#06B6D4',
      secondary_color: '#EC4899',
      bg_particles: 'waves',
      center_icon: '〰️',
      center_label: heading.slice(0, 22),
      entities: buildEntitiesFromBullets(bullets, heading, ['#06B6D4', '#EC4899', '#10B981'], '〰️'),
      flows: [],
      callouts: bullets.slice(0, 3),
      equation: 'v = f · λ'
    }
  }

  // 7. History / Geography / Evolution / Timeline
  if (/\b(history|historical|evolution|timeline|ancient|century|era|dynasty|empire|cities|mughal|sultanate|heritage|monument|geography)\b/.test(sceneText) ||
      /\b(history|historical|evolution|timeline|ancient|dynasty|empire)\b/.test(fullText)) {
    const timelinePalette = ['#F59E0B', '#38BDF8', '#10B981', '#A855F7']
    const entities = buildEntitiesFromBullets(bullets, heading, timelinePalette, mainIcon)
    return {
      scene_id: scene.id || idx + 1,
      archetype: idx % 2 === 0 ? 'timeline_story' : 'concept_spotlight',
      mood_color: '#F59E0B',
      secondary_color: '#10B981',
      bg_particles: 'stars',
      center_icon: mainIcon,
      center_label: heading.slice(0, 24),
      entities,
      flows: entities.slice(0, -1).map((ent, i) => ({
        from: ent.id,
        to: entities[i + 1].id,
        label: 'Evolved',
        particle: mainIcon
      })),
      callouts: bullets.slice(0, 3)
    }
  }

  // 8. Comparison / Tradeoffs
  if (/\b(vs|versus|compare|comparison|difference|differences|advantage|tradeoff|pros and cons)\b/.test(sceneText)) {
    return {
      scene_id: scene.id || idx + 1,
      archetype: 'comparison_split',
      mood_color: '#EC4899',
      secondary_color: '#38BDF8',
      bg_particles: 'geometric',
      center_icon: '⚖️',
      center_label: heading.slice(0, 22),
      entities: buildEntitiesFromBullets(bullets, heading, ['#38BDF8', '#EC4899'], '⚖️'),
      flows: [],
      callouts: bullets.slice(0, 3)
    }
  }

  // 9. Math / Geometry
  if (/\b(sulba|pythagoras|pythagorean|geometry|calculus|equation|theorem|formula|algebra|triangle)\b/.test(fullText)) {
    return {
      scene_id: scene.id || idx + 1,
      archetype: 'equation_math',
      mood_color: '#6366F1',
      secondary_color: '#10B981',
      bg_particles: 'geometric',
      center_icon: '📐',
      center_label: heading.slice(0, 22),
      entities: buildEntitiesFromBullets(bullets, heading, ['#6366F1', '#10B981', '#F59E0B'], '📐'),
      flows: [],
      callouts: bullets.slice(0, 3),
      equation: /\b(pythagor|sulba)\b/.test(fullText) ? 'a² + b² = c²' : 'f(x) → Δy / Δx'
    }
  }

  // 10. General Topic-Specific Spotlight / Cycle / Timeline / Chart (uses real scene bullets & topic icons)
  const fallbackArchetypes = ['concept_spotlight', 'timeline_story', 'cycle_loop', 'bar_chart']
  const chosenArch = fallbackArchetypes[idx % fallbackArchetypes.length]
  const entities = buildEntitiesFromBullets(bullets, heading, palette, mainIcon)

  return {
    scene_id: scene.id || idx + 1,
    archetype: chosenArch,
    mood_color: palette[idx % palette.length],
    secondary_color: palette[(idx + 1) % palette.length],
    bg_particles: ['photons', 'geometric', 'stars', 'waves'][idx % 4],
    center_icon: mainIcon,
    center_label: heading.slice(0, 24),
    entities,
    flows: entities.slice(0, -1).map((ent, i) => ({
      from: ent.id,
      to: entities[i + 1].id,
      label: 'Connects',
      particle: mainIcon
    })),
    callouts: bullets.slice(0, 3),
    bars: entities.map((e, i) => ({
      label: e.label.slice(0, 12),
      value: [62, 78, 92, 71][i % 4],
      color: e.color
    }))
  }
}

function sanitizeVisualSpec(raw, title, scene, idx) {
  const fallback = buildHeuristicVisualSpec(title, scene, idx)
  if (!raw || typeof raw !== 'object') return fallback

  const archetype = VALID_ARCHETYPES.has(raw.archetype) ? raw.archetype : fallback.archetype
  const bg_particles = VALID_PARTICLES.has(raw.bg_particles) ? raw.bg_particles : fallback.bg_particles
  const entities = Array.isArray(raw.entities) && raw.entities.length >= 2
    ? raw.entities.slice(0, 5).map((e, i) => ({
        id: String(e.id || `e${i}`),
        icon: String(e.icon || '✨'),
        label: String(e.label || `Element ${i + 1}`).slice(0, 26),
        sub: String(e.sub || '').slice(0, 42),
        color: typeof e.color === 'string' && e.color.startsWith('#') ? e.color : ['#38BDF8', '#10B981', '#F59E0B', '#A855F7', '#EC4899'][i % 5]
      }))
    : fallback.entities

  const flows = Array.isArray(raw.flows)
    ? raw.flows.slice(0, 4).map((f) => ({
        from: String(f.from || ''),
        to: String(f.to || ''),
        label: String(f.label || '').slice(0, 24),
        particle: String(f.particle || '✨')
      }))
    : fallback.flows

  return {
    scene_id: Number(raw.scene_id) || scene.id || idx + 1,
    archetype,
    mood_color: typeof raw.mood_color === 'string' && raw.mood_color.startsWith('#') ? raw.mood_color : fallback.mood_color,
    secondary_color: typeof raw.secondary_color === 'string' && raw.secondary_color.startsWith('#') ? raw.secondary_color : fallback.secondary_color,
    bg_particles,
    center_icon: String(raw.center_icon || fallback.center_icon),
    center_label: String(raw.center_label || fallback.center_label).slice(0, 28),
    entities,
    flows,
    callouts: Array.isArray(raw.callouts) && raw.callouts.length ? raw.callouts.slice(0, 3).map(c => String(c).slice(0, 65)) : fallback.callouts,
    equation: raw.equation ? String(raw.equation).slice(0, 48) : fallback.equation,
    bars: Array.isArray(raw.bars) && raw.bars.length ? raw.bars.slice(0, 5) : fallback.bars
  }
}

router.post('/', async (req, res) => {
  try {
    const { title, scenes } = req.body || {}
    if (!Array.isArray(scenes) || scenes.length === 0) {
      return res.status(400).json({ error: 'scenes array is required' })
    }

    if (process.env.MOCK_AI === 'true') {
      const visualSpecs = scenes.map((s, idx) => buildHeuristicVisualSpec(title, s, idx))
      return res.json({ visualSpecs, source: 'heuristic' })
    }

    const sceneSummaries = scenes.map((s, idx) => ({
      scene_id: s.id || s.numericId || idx + 1,
      heading: s.heading || s.keyTerm || `Scene ${idx + 1}`,
      visual_hint: s.visual_hint || s.visualPrompt || '',
      bullets: Array.isArray(s.bullets) ? s.bullets.slice(0, 3) : [],
      narration: String(s.narration || '').slice(0, 240)
    }))

    const prompt = `You are a Motion Graphics Director for educational explainer videos (like Kurzgesagt / 3Blue1Brown / Gemini Flow).
Given a lesson titled "${title || 'Educational Lesson'}" and its scenes, design a DISTINCT, RELATABLE, ANIMATED visual choreography JSON for each scene that DIRECTLY represents the topic.
NEVER use unrelated tech/network terms unless the topic itself is computer networking!
For History/Geography (e.g. Delhi, Empires, Rivers, Monuments), use "timeline_story", "concept_spotlight", "comparison_split", or "bar_chart" with icons like 🏛️ 🏰 🌊 🗺️ 📜 and labels directly from the topic!

Available archetypes:
- "cycle_loop": Circular rotating process/cycle with orbiting energy particles
- "network_flow": ONLY for computer networks / APIs / client-server protocols
- "neural_net": ONLY for AI / neural networks / brain signals
- "tree_graph": ONLY for tree/graph data structures or hierarchies
- "physics_orbit": Central glowing mass/nucleus with orbiting bodies
- "wave_mechanics": Oscillating animated sine/cosine waves
- "timeline_story": Animated left-to-right milestone ribbon with popping era cards (great for history, evolution, step-by-step progressions)
- "comparison_split": Side-by-side VS comparison cards
- "equation_math": Animated geometric/coordinate visual with highlighted formula banner
- "bar_chart": Animated growing bars with data labels
- "concept_spotlight": Central glowing hero emoji/emblem with concentric aura rings and radiating satellite concepts connected by particle beams

Available bg_particles: "stars", "photons", "data_bits", "atoms", "waves", "leaves", "geometric".

Return ONLY a valid JSON array (no markdown fences) of objects, one per scene:
[
  {
    "scene_id": 1,
    "archetype": "one of the archetypes above",
    "mood_color": "#hex",
    "secondary_color": "#hex",
    "bg_particles": "one of bg_particles",
    "center_icon": "single relevant emoji",
    "center_label": "short 2-4 word title",
    "entities": [
      { "id": "e1", "icon": "emoji", "label": "short label (max 22 chars)", "sub": "short detail (max 36 chars)", "color": "#hex" }
    ],
    "flows": [
      { "from": "e1", "to": "e2", "label": "short verb", "particle": "emoji" }
    ],
    "callouts": ["short takeaway 1", "short takeaway 2"],
    "equation": "optional short formula or key expression",
    "bars": [{ "label": "short", "value": 80, "color": "#hex" }]
  }
]

Scenes to choreograph:
${JSON.stringify(sceneSummaries, null, 2)}`

    const rawText = await callGemini(prompt)
    const cleaned = rawText
      .replace(/^```(?:json)?/im, '')
      .replace(/```$/m, '')
      .trim()

    let parsed
    try {
      parsed = JSON.parse(cleaned)
    } catch {
      const match = cleaned.match(/\[[\s\S]*\]/)
      parsed = match ? JSON.parse(match[0]) : []
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('Invalid visual choreography array from Gemini')
    }

    const visualSpecs = scenes.map((s, idx) => {
      const match = parsed.find((p) => Number(p.scene_id) === Number(s.id || s.numericId || idx + 1)) || parsed[idx]
      return sanitizeVisualSpec(match, title, s, idx)
    })

    return res.json({ visualSpecs, source: 'gemini' })
  } catch (err) {
    console.warn('[Visuals] Falling back to semantic visual specs:', err.message)
    const { title, scenes } = req.body || {}
    const visualSpecs = (Array.isArray(scenes) ? scenes : []).map((s, idx) =>
      buildHeuristicVisualSpec(title, s, idx)
    )
    return res.json({ visualSpecs, source: 'heuristic_fallback' })
  }
})

export default router
