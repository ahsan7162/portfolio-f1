import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { archive, projects } from './data';
import { TEARDOWNS } from './teardown';

const SCENE: Record<string, string> = {
  agents: 'projects/scenes/AgentsScene', 'partner-ops': 'projects/scenes/OpsScene', 'llm-server': 'projects/scenes/LlmScene',
  notify: 'archive/scenes/NotifyScene', booking: 'archive/scenes/BookingScene', react19: 'archive/scenes/ReactScene',
  xtel: 'archive/scenes/XtelScene', etl: 'archive/scenes/EtlScene', catalog: 'archive/scenes/CatalogScene',
  wpf: 'archive/scenes/WpfScene', telemetry: 'archive/scenes/TelemetryScene', i18n: 'archive/scenes/I18nScene',
  weather: 'archive/scenes/WeatherScene',
};
const source = (id: string) => readFileSync(new URL(`../components/${SCENE[id]}.tsx`, import.meta.url), 'utf8');

void test('every project has a page, flagships first, one chapter per highlight', () => {
  assert.deepEqual(TEARDOWNS.map(t => t.id), [...projects.map(p => p.id), ...archive.map(a => a.id)]);
  for (const t of TEARDOWNS) assert.equal(t.chapters.length, t.highlights.length, `${t.id}: chapters`);
});

void test('a layer only says what data.ts says about that project', () => {
  for (const t of TEARDOWNS.filter(f => f.featured)) {
    const facts = JSON.stringify(projects.find(p => p.id === t.id)).toLowerCase();
    for (const l of t.layers!) for (const s of [l.name, l.role, l.note, ...(l.items ?? []), ...(l.flow ?? []), ...(l.chips ?? [])].filter(Boolean) as string[])
      assert.ok(facts.includes(s.toLowerCase()), `${t.id}: "${s}" is not in data.ts`);
    assert.ok(facts.includes(t.top!.toLowerCase()), `${t.id}: top "${t.top}"`);
  }
});

void test('every pin lands on a part the product draws or a plate that exists', () => {
  for (const t of TEARDOWNS) {
    const src = source(t.id);
    for (const { pin } of t.chapters) {
      if ('layers' in pin) {
        assert.ok(t.featured && pin.layers.every(i => i >= 1 && i <= t.layers!.length), `${t.id}: plates ${pin.layers.join()}`);
        if (pin.el) assert.ok(src.includes(pin.el.slice(1, -1)), `${t.id}: ${pin.el} is not in its scene`);
      } else {
        assert.ok(src.includes(pin.el.slice(1, -1)), `${t.id}: ${pin.el} is not in its scene`);
        if (!t.featured) assert.ok(pin.panel! < t.panels!.length, `${t.id}: panel ${pin.panel}`);
      }
    }
    for (const p of t.panels ?? []) {
      assert.ok(src.includes(`x={${p.x}} y={${p.y}} w={${p.w}} h={${p.h}}`) || src.includes(`x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"`), `${t.id}: no window at ${p.x},${p.y}`);
      if (p.name) assert.ok(src.includes(p.name), `${t.id}: "${p.name}" is not its window's title`);
    }
  }
});
