import { test, expect } from 'claude-code/testing'

test('band renders through the holidays and after', async ($, on) => {
  let at = 0
  on('clock.now', () => ({ value: at }))
  const days: [number, number, number, string][] = [[2026, 11, 9, 'xmas'], [2026, 11, 30, 'newyear'], [2027, 0, 5, 'normal'], [2026, 10, 9, 'normal']]
  for (const [y, mo, d, kind] of days) {
    at = new Date(y, mo, d, 12).getTime()
    const ui = await $.ui.mount({ plugin: 'spark-meter', surface: 'terminal', component: 'AbovePrompt', props: { bodyColumns: 120 } as any })
    expect(await ui.find({ type: 'Text', text: /ctx/ })).toBeDefined()
    const red = (await ui.findAll({ type: 'Text' })).some(t => t.props.color === '#D93B3B')
    expect(red).toBe(kind !== 'normal')
    expect(!!(await ui.find({ type: 'Text', text: /Happy New Year/ }))).toBe(kind === 'newyear')
    await ui.unmount()
  }
})

test('pixel art asks for a monospaced face on every surface', async ($, on) => {
  on('clock.now', () => ({ value: new Date(2026, 11, 9, 12).getTime() }))
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ plugin: 'spark-meter', surface, component: 'AbovePrompt', props: { bodyColumns: 120 } as any })
    const art = (await ui.findAll({ type: 'Text' })).filter(t => t.props.mono)
    expect(art.length).toBe(5) // 2 hat rows + 3 Clawd rows
    await ui.unmount()
  }
})
