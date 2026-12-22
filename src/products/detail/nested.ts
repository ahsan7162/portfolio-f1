// The parts a program names, as they sit inside each other: read from its brackets, for the drawing beside a `code` block.

/** `i` is the part's place among the names in the code, so the drawing can follow the text. `times`: how many an `@Each` makes. */
export type Part = { name: string; i: number; times: number; parts: Part[] };

/** The first statement's parts; a statement named inside another opens there. */
export function nested(code: string): Part | undefined {
  const made = new Map<string, Part>(), sizes = new Map<string, number>(), refs: [Part, string][] = [];
  let i = 0;
  for (const statement of code.split(/\n(?=\$?\w+ = )/)) {
    const name = /^\$?\w*/.exec(statement)?.[0] ?? '', open: Part[] = [];
    sizes.set(name, statement.split('{').length - 1);
    for (const [word, call] of statement.slice(name.length).matchAll(/(@?[A-Z]\w*)\(|"[^"]*"|\$?\w+|[()]/g)) {
      const at = open.at(-1);
      if (call) {
        const part: Part = { name: call, i: i++, times: 1, parts: [] };
        if (at) at.parts.push(part); else made.set(name, part);
        open.push(part);
      } else if (!at) continue;
      else if (word === '(') open.push(at);
      else if (word === ')') open.pop();
      // a Box or a Text goes by its first word
      else if (word.startsWith('"')) { if (/^(Box|Text)$/.test(at.name)) at.name = word.slice(1, -1); }
      else refs.push([at, word]);
    }
  }
  for (const [at, word] of refs) {
    const part = made.get(word);
    if (part) at.parts.push(part);
    else if (at.name === '@Each') at.times = Math.max(at.times, sizes.get(word) ?? 1);
  }
  return made.values().next().value;
}
