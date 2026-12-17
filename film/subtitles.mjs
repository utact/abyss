import data, { extra, stops, captions } from '../web/species.js'
import { elapsed, timeAt } from '../web/voyage.js'
const all = data.concat(extra)
const entries = stops
  .map((p, i) => ({ sec: elapsed(timeAt(p)), title: all[i][0], line: captions[i] }))
  .sort((a, b) => a.sec - b.sec)
const ts = (t) => new Date(1000 * t).toISOString().slice(11, 23).replace('.', ',')
for (const [i, entry] of entries.entries()) {
  const start = Math.max(1.9, entry.sec - 2.68),
    end = Math.min(entry.sec + 2.75, (entries[i + 1]?.sec ?? 180) - 3.24)
  console.log([i + 1, ts(start) + ' --> ' + ts(end), entry.title, entry.line, ''].join('\n'))
}
