import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { all, catalog, collections, featured, filterTitles } from '../src/catalog.js'

test('each film and series is reachable from home and has its own trailer', () => {
  const ids = new Set()
  for (const [, row] of Object.values(collections)) {
    assert.equal(new Set(row).size, row.length)
    for (const id of row) ids.add(id)
  }
  assert.deepEqual(ids, new Set(all))
  assert.equal(new Set(all.map((id) => catalog[id].video)).size, all.length)
  for (const id of all) {
    assert.match(catalog[id].video, /^[\w-]{11}$/)
    assert.ok(catalog[id].description.length > 20)
    assert.ok(catalog[id].genres.length)
  }
})

test('all local images are WebP files and match a catalogue entry', () => {
  for (const id of all) {
    const folders = featured.includes(id) ? ['art', 'posters', 'logos', 'thumbs'] : ['art', 'posters']
    for (const folder of folders) {
      const data = readFileSync(new URL('../public/' + folder + '/' + id + '.webp', import.meta.url))
      assert.equal(data.toString('ascii', 8, 12), 'WEBP')
    }
  }
})

test('search combines title, year, language, and genre', () => {
  assert.deepEqual(filterTitles(all, 'shogun'), ['shogun'])
  assert.deepEqual(filterTitles(all, 'SPIDER MAN 2023'), ['spider'])
  assert.deepEqual(filterTitles(all, 'Hindi 2020', 'Comedy'), ['panchayat'])
  assert.deepEqual(filterTitles(all, 'Hindi', 'Animation'), [])
  assert.deepEqual(filterTitles(all, 'queen’s'), ['queen'])
  assert.deepEqual(filterTitles(all, '<script>'), [])
  assert.deepEqual(filterTitles(all, '  '), all)
})

test('movies and series are separated correctly', () => {
  assert.ok(collections.movies[1].every((id) => catalog[id].type === 'movies'))
  assert.ok(collections.series[1].every((id) => catalog[id].type === 'series'))
})
