import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const guide = read('src/data/guide.json')
const directory = 'public/data'
mkdirSync(directory, { recursive: true })
const speakers = new Set()
const seen = new Set()
const candidates = []
const counts = []
const digest = createHash('sha256')
const save = (name, data) => {
  const text = JSON.stringify(data)
  digest.update(text)
  writeFileSync(directory + '/' + name + '.json', text + '\n')
}
for (let season = 1; season <= 10; season++) {
  const id = 's' + String(season).padStart(2, '0')
  const source = read('data/raw/friends_season_' + id.slice(1) + '.json')
  const scenes = []
  counts.push(source.episodes.length)
  for (const [index, ep] of source.episodes.entries()) {
    const episode = index + 1
    const key = season + '-' + episode
    if (ep.episode_id !== id + '_e' + String(episode).padStart(2, '0') || !guide[key])
      throw Error('Unexpected episode ' + ep.episode_id)
    const before = candidates.length
    for (const scene of ep.scenes) {
      const lines = []
      for (const u of scene.utterances) {
        if (u.speakers?.length !== 1 || !u.transcript) continue
        const speaker = u.speakers[0].trim()
        const text = u.transcript.trim().replace(/\s+/g, ' ')
        if (!speaker || /^(#|unknown$|all$|transcript_note$)/i.test(speaker) || !text) continue
        speakers.add(speaker)
        lines.push([speaker, text])
      }
      if (lines.length < 6) continue
      lines.forEach(([speaker, text], start) => {
        const normalized = text.toLowerCase().replace(/[^a-z0-9]/g, '')
        if (
          text.length < 40 ||
          /^(?:\.{2,}|…)|(?:\.{2,}|…|[-–—])$/.test(text) ||
          text.length > 200 ||
          text.split(' ').length < 6 ||
          seen.has(normalized)
        )
          return
        seen.add(normalized)
        candidates.push([season, episode, scenes.length, start, lines.length, speaker])
      })
      scenes.push(lines)
    }
    if (before === candidates.length) throw Error('No candidates for ' + key)
  }
  save('season-' + season, scenes)
}
if (counts.reduce((a, b) => a + b) !== 236) throw Error('Expected 236 episodes')
const cast = [...speakers].sort()
const ids = new Map(cast.map((name, i) => [name, i]))
for (const row of candidates) row[5] = ids.get(row[5])
// Fixed shuffle so rebuilding identical input preserves the archive.
let seed = 431
for (let i = candidates.length - 1; i > 0; i--) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  const j = Math.floor((seed / 2 ** 32) * (i + 1))
  ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
}
digest.update(JSON.stringify({ cast, candidates }))
save('schedule', {
  id: 'friends-' + digest.copy().digest('hex').slice(0, 16) + ':',
  speakers: cast,
  counts,
  candidates,
})
console.log(candidates.length, 'quotes,', cast.length, 'speakers')
