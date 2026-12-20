import { test, expect } from '@playwright/test'
import { standard, motion, layers } from './src/motion.js'
import { planEdit } from './src/edit-commands.js'
test('Blenden und Zoom bleiben beim erneuten Rendern zeitabhängig', () => {
  const a = { start: 0, key: 'upa' },
    b = { start: 2, key: 'kane' }
  const items = [a, b]
  expect(motion(a, 0).opacity).toBe(0)
  expect(motion(a, standard.fadeIn / 2).opacity).toBeCloseTo(0.5)
  expect(motion(a, 1).scale).toBeGreaterThan(1)
  expect(motion(a, 2).scale).toBeLessThan(1.06)
  expect(motion(a, 2, Infinity, true).scale).toBe(1)
  expect(motion({ ...a, zoom: 0 }, 2).pan).toBe(0)
  const { previous, current, lastEnd } = layers(items, 2.1)
  expect(previous).toBe(a)
  expect(current).toBe(b)
  expect(motion(a, 2.125, lastEnd).opacity).toBeCloseTo(0.5)
  expect(layers(items, 2.5).previous).toBeUndefined()
  expect(motion(b, 2.1).opacity).toBeGreaterThan(0)
})
test('Textänderungen sind begrenzt und ändern nie stillschweigend unbekannte Befehle', () => {
  const items = ['upa', 'kane', 'card'].map((key, i) => ({
    key,
    start: i * 3,
    length: 3,
    offset: {},
  }))
  const apply = (t) =>
    planEdit(
      t,
      items,
      items[0],
      { upa: 'Upamecano', kane: 'Kane', card: 'Karte', diaz: 'Díaz' },
      9,
      (k) => k !== 'card',
    ).next
  expect(apply('Kane 0,5 Sekunden früher')[0].start).toBe(2.5)
  expect(
    apply('Alle Bilder 0,1 bis 0,5 Sekunden ein- und ausblenden').every(
      (e) => e.fadeIn === 0.1 && e.fadeOut === 0.5,
    ),
  ).toBe(true)
  expect(apply('Ken Burns aus')[0].zoom).toBe(0)
  expect(apply('Upamecano 15 % größer und höher')[0].offset).toEqual({
    size: 1.15,
    y: -85,
  })
  expect(apply('Kane entfernen')[0].hidden).toBe(true)
  expect(() => apply('Díaz größer')).toThrow()
  expect(() => apply('Alle 2 s einblenden')).toThrow()
  expect(() => apply('anderer Sprecher')).toThrow()
  expect(items[0].offset).toEqual({})
})
