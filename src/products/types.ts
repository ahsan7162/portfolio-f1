import type { ShapeName } from './pieces/pieces';
import type { LiveName, SurfacesName, ChapterSceneName, HeadChipsName, PluginIconName, RunPart } from './stage/names';
import type { StopKey } from './stage/pr';

/** What a product is. Adding a kind here adds its filter, its stage frame and its Get-it slot. */
export type Kind = 'plugin' | 'app' | 'site';

/** `fact` names what a product's last fact says, for the detail page's facts grid. */
export const KINDS: Record<Kind, { label: string; plural: string; tag: string; fact: string }> = {
  plugin: { label: 'Plugin', plural: 'Plugins', tag: 'PLG', fact: 'Licence' },
  app: { label: 'Mobile app', plural: 'Mobile apps', tag: 'APP', fact: 'Runs on' },
  site: { label: 'Website', plural: 'Websites', tag: 'WEB', fact: 'Runs on' },
};

/** What sits on the product's stage: a live demo of the product, or a frame showing its screens. */
export type StageKind = 'pr-demo' | 'jira-demo' | 'openui-demo' | 'dash-demo' | 'md-demo' | 'usage-demo' | 'window' | 'phone' | 'browser';

/** One screen of a `screens` gallery: a screenshot, or a live screen drawn in code. */
export type Screen = { title: string; caption: string } & ({ src: string } | { live: LiveName });

/**
 * A picture for a block: a real image, (for a dummy product) one of the sample screens in the kind's
 * frame, or a live screen: one drawn in code, by name, that builds itself in when its block shows it.
 * Give an image its `width` and `height` in pixels when it is not 16:10, so its space is held while it loads.
 */
export type Media =
  | { src: string; alt: string; width?: number; height?: number }
  | { sample: number; dark?: boolean }
  | { live: LiveName; alt: string };

type Point = [x: number, y: number];
/**
 * One picture cut out of a screen, on nothing: `box` is where it sits, as [x, y, width, height]. `move` is what it does
 * once it is out, a loop of `time` seconds begun `late` seconds in: spin, breathe (from its foot), sway and wag (by `turn`
 * degrees round `about`), float (up and gone), bob, or run along `path`.
 */
export interface Part { src: string; box: [x: number, y: number, w: number, h: number]; move?: 'spin' | 'breathe' | 'sway' | 'wag' | 'float' | 'bob' | 'run'; time?: number; late?: number; turn?: number; about?: Point; path?: Point[] }
/**
 * Parts that leave the screen together: they grow to `size` times round `from`, shift `by`, and stand `near` px in
 * front of it. `via` are the places they pass on the way, each a shift like `by`; `stamp` brings them down onto it instead.
 */
export interface Lift { from: Point; by: Point; size: number; near: number; via?: Point[]; stamp?: boolean; parts: Part[] }
/** A screen that comes apart: `plate` is the screen without its parts. Everything is measured on a screen 900 wide. */
export interface Lifts { plate: string; lifts: Lift[] }

/** What every live screen takes. It fills the box it is given and never changes that box's size. */
export interface LiveProps {
  /**
   * True while the screen is the one being shown. It builds itself in each time this turns true
   * (once it is in view), and with reduced motion is simply in its finished state.
   */
  active: boolean;
  /** What the screen shows, for a screen reader: the drawing itself is decorative. */
  alt: string;
  /** True to build the screen in again even where it would otherwise be drawn whole (an OpenUI reply streams in). */
  build?: boolean;
  /** For a screen taken apart (the anatomy block): the part to show, and which of its states. */
  part?: string;
  state?: number;
}

/** The kinds of files Markwright opens, each with its own tile (detail/blocks/fileTiles.tsx). */
export type FileKind = 'markdown' | 'sheet' | 'word' | 'slides' | 'json' | 'database' | 'log';

/**
 * A detail page is a list of blocks, shown in the order given. Each product arranges its own page:
 * use any blocks, in any order, any number of times. To add a new kind of block, add its shape here
 * and its component to the registry in detail/blocks.
 * A block with a `label` gets a label line above it and a place on the page's rail.
 */
export type Block =
  /** The product itself: its live demo, or its screens in the frame its kind calls for, with the hint under it. */
  | { type: 'stage' }
  /**
   * One thing (`mark`, a few characters) followed through several files. It opens in the hero, beside the pitch, so it goes
   * first: `ask` is what was asked for. `near` is what the hero plays: close-ups of the mark, before and after, in a few of
   * the files (`w` by `h` in the picture's own pixels, the mark's middle at `x`, `y` and `digits` its size), then `marks`,
   * the first file again with the old line and the new one. Then the scroll takes over: each of `files` is a photograph
   * (1920 x 1200) with the mark at `at` (its middle, as shares of the picture, and its type size where the picture is 960
   * wide). `look` is the mark's type there, and `around` what that file writes before and after it. `acts` is what the
   * drawn pointer does in the window while it stands: it presses `press` (or drags on to `to`), both shares of the
   * picture, and the window becomes `src`; `near` is how much closer the camera comes for it. On a phone the window plays them
   * without the pointer: `crop` is the middle of what it shows of that picture, `false` leaves it out.
   */
  | {
      type: 'follow'; label: string; ask: string; mark: string;
      near: { files: { file: string; kind: FileKind; src: [string, string]; w: number; h: number; x: number; y: number; digits: [number, number] }[]; marks: { src: string; alt: string } };
      files: { file: string; kind: FileKind; src: string; alt: string; at: { x: number; y: number; size: number }; look: { wdth: number; wght: number; colour: string; mono?: boolean }; around: [string, string]; head: string; acts?: { press: [number, number]; to?: [number, number]; near?: number; src: string; crop?: [number, number] | false }[] }[];
      end: string;
    }
  /** One document, two hands, typing by themselves: in each of the `rounds` a line of yours (it can be typed in) and one of the agent's, then a line both changed (`both`: how it `was`, and the two new ones), to keep yours or use theirs. */
  | { type: 'duet'; label: string; head: string; file: string; rounds: { mine: string; theirs: string; both: { was: string; mine: string; theirs: string } }[] }
  /** A small sheet to drag over and ask about: `rows` is its text, the first the header, the third and fourth columns typed numbers and the last two formulas over them (sheet.ts). `start` is what the drawn pointer picks (row, column, row, column, from 0), `question` what is asked of any pick, and `before` what was said in the chat already (you, then the agent). */
  | { type: 'ask'; label: string; head: string; file: string; sheet: string; rows: string[][]; start: [number, number, number, number]; question: string; before: [string, string] }
  /** A plan whose open tasks go to an agent by a paper plane, one after another; `reply` is what it says when a task is done. */
  | { type: 'tasks'; label: string; head: string; file: string; items: { text: string; done?: boolean; reply?: string }[] }
  /** One edit, and what each way of saving it does to the file: a huge count of changed lines beside the file as git sees it. The first way is the product's. */
  | { type: 'saves'; label: string; head: string; file: string; before: string; ways: { name: string; after: string }[] }
  /** One big sentence (wrap the words to accent in *asterisks*), a paragraph beside it, and optional short points. */
  | { type: 'statement'; label: string; head: string; body: string; points?: string[]; chips?: HeadChipsName }
  /**
   * PR Dashboard's spine: one ring that travels down the page with the scroll and turns a quarter for each stop on the way
   * to a merge, beside a working part of the plugin for that stop (Journey.tsx, stage/PrJourney.tsx). `open` and `end` are
   * lines of huge type in two halves that cross behind the ring, before the first stop and after the merge.
   */
  | { type: 'journey'; label: string; open: [string, string]; end: [string, string]; stops: { stop: StopKey; title: string; body: string }[] }
  /** Small working parts of the product, a tile each, to press: `toy` is one's name (stage/names.ts), drawn by stage/PrToys.tsx. */
  | { type: 'run'; label: string; head: string; items: { part: RunPart; title: string; body: string }[] }
  /** Usage Explorer's own limits screen over its sample week, played a day at a time by the scroll (Week.tsx), in the stage's place. */
  | { type: 'week'; label: string }
  /**
   * Why it is worth keeping: the same question (`ask`) answered in a chat each day of `days`, its chart scrolling away
   * each time, until one chart stays and the dashboard builds round it, then answers its filters. `head` is one sentence
   * in four clauses and `counts` a number for each, one a stop. The drawing is bb Dashboards' own (stage/DashLift.tsx).
   */
  | { type: 'lift'; label: string; head: [string, string, string, string]; counts: { value: string; label: string }[]; ask: string; days: string[]; body?: string; points?: string[] }
  /**
   * A sentence that strikes the old way and writes the product's way in: `lead`, then `was` struck and replaced by
   * `now`. Both readings must be true sentences. `as` draws the old way as it really looks; tabs take a list and a
   * count of the rest.
   */
  | { type: 'strike'; label: string; lead: string; was: string | string[]; now: string; as?: 'code' | 'typed' | 'badge' | 'tabs'; more?: number }
  /** Plain paragraphs under an optional heading. */
  | { type: 'text'; label?: string; head?: string; body: string[] }
  /** A grid of things the product does: a short title and a sentence each. */
  | { type: 'features'; label: string; items: { title: string; body: string }[] }
  /** A short sequence shown as connected steps (how a request travels, how to set it up). */
  | { type: 'steps'; label: string; steps: { tag: string; title: string; body: string }[] }
  /** A few huge numbers, each with a label. */
  | { type: 'stats'; stats: { value: string; unit?: string; label: string }[] }
  /** Keyboard shortcuts: the keys and what they do. */
  | { type: 'keys'; label: string; note?: string; keys: { keys: string[]; does: string }[] }
  /** A sideways gallery. With no screens (a dummy product) it shows sample screens in the kind's frame. */
  | { type: 'screens'; label: string; screens: Screen[] }
  /** A film with its poster. `credit` is the licence line its music or sounds require. */
  | { type: 'film'; label: string; src: string; poster: string; duration: string; title: string; credit?: string }
  /** A screen on one side and words on the other. Alternate `side` down a page for a feature-by-feature walk. */
  | { type: 'split'; label?: string; side: 'left' | 'right'; media: Media; head: string; body: string; points?: string[] }
  /** Two or three screens fanned out, large: the product shown off, with an optional caption. */
  | { type: 'showcase'; label?: string; media: Media[]; caption?: string }
  /** Before and after, under a handle the visitor drags across. */
  | { type: 'compare'; label: string; before: Media; after: Media; beforeLabel: string; afterLabel: string; caption?: string }
  /** A grid of mixed tiles: a number, a short text, or a screen. */
  | {
      type: 'bento'; label: string;
      tiles: ({ kind: 'number'; value: string; unit?: string; label: string } | { kind: 'text'; title: string; body: string } | { kind: 'media'; media: Media; caption?: string })[];
    }
  /** A band of big moving words, to break up a long page. */
  | { type: 'marquee'; words: string[] }
  /** Scores out of a maximum, drawn as rings (performance, accessibility, a rating). */
  | { type: 'scores'; label: string; note?: string; scores: { value: number; max: number; label: string }[] }
  /** Releases or milestones in order. */
  | { type: 'timeline'; label: string; events: { when: string; title: string; body?: string }[] }
  /** Questions that open and close. */
  /** With no `label` it sits under the block before it (the requirements) as that block's questions. `show`: how many are
   *  listed before a "More questions" opens the rest (all are on the page either way). */
  | { type: 'faq'; label?: string; head?: string; show?: number; items: { q: string; a: string }[] }
  /** One large pull quote. */
  | { type: 'quote'; text: string; by?: string; role?: string }
  /** The product's own colours and typefaces. */
  | { type: 'palette'; label: string; colours: { name: string; hex: string }[]; faces?: { name: string; sample: string }[] }
  /** A piece of code with Copy. `title` is its file name or language. With `result`, the screen it produces sits beside it;
   *  with `parts` (a program in openui-lang), its own parts do, drawn as frames inside frames that open as the scroll lights their names. */
  | { type: 'code'; label: string; note?: string; title: string; code: string; result?: Media; caption?: string; parts?: boolean }
  /** Plain facts as rows: what it needs, what it costs, where its data comes from. */
  | { type: 'specs'; label: string; rows: { name: string; value: string; note?: string }[] }
  /** Limits and things to know before installing. `warn` marks the ones that can bite. */
  | { type: 'notes'; label: string; items: { title: string; body: string; warn?: boolean }[] }
  /** One stage that rotates through cases: what was asked, and the screen that came of it. A tab per case; the active tab fills as its timer. */
  | { type: 'cases'; label: string; note?: string; cases: { tab: string; ask?: string; media: Media; caption?: string }[] }
  /**
   * A list of points beside one screen: the active point's screen shows, and the list steps on by itself.
   * `focus` is the part of the screen the step is about: `x` and `y` from 0 to 1, and how far to ease in (`zoom`, 1.2 to 1.6).
   */
  | { type: 'tour'; label: string; head?: string; steps: { title: string; body: string; media: Media; focus?: { x: number; y: number; zoom: number } }[] }
  /**
   * The product's live demo playing itself through named scenes, a tab per scene. The visitor can take
   * over at any point. Takes the place of `stage` on a page; the demo must list its scenes in SCENES (stage/names.ts).
   * `head` is a short line set large as the scene plays ("Ask in a sentence."). `cost` is what the scene costs, a number
   * then its words ("1 model call"): the number rolls in when the demo spends it, or pulses if it is 0.
   */
  | {
      type: 'scenes'; label: string; note?: string; scenes: { tab: string; head?: string; cost?: string; ask?: string; caption?: string }[];
      /**
       * A last tab where the scenes stop and the visitor drives, with goals to do. The demo dispatches a bubbling
       * `scene-goal` (detail: the goal's id) when one is done, and `scene-input` for each key it answers; the block counts both, and clicks.
       */
      turn?: { tab: string; head: string; caption?: string; goals: { id: string; text: string; keys?: string }[] };
    }
  /** A wall of names: what it works with, what it supports. */
  | { type: 'chips'; label: string; note?: string; items: string[] }
  /** How to get the product: an install command, store buttons, or a link. `host` is for visitors who don't have the app it runs in yet. */
  /** One edit, and the file each way of saving it leaves: changed lines marked and counted, the picked way in the product's colour. */
  | { type: 'diff'; label: string; head?: string; note?: string; edit: string; file: string; before: string; ways: { name: string; after: string; pick?: boolean }[] }
  /** A wall of named checks that run in turn: each passes, or is refused by design with its reason; a total lands at the end. */
  | { type: 'checks'; label: string; head?: string; note?: string; steps: string[]; items: { name: string; pass: boolean; detail: string; proof?: string }[]; total?: { value: string; label: string } }
  /**
   * The same content two ways: as plain text, then as the product's own interface. It changes over once as it
   * comes into view, then a switch flips it. A line that starts `{key}` flies to the part of the screen marked
   * `data-part="key"`; the rest cross-fades.
   */
  | { type: 'morph'; label: string; head?: string; note?: string; from: { name: string; lines: string[] }; to: { name: string; media: Media } }
  /** A prompt bar with suggested asks: pick one and its reply streams in, its words and then its screen building itself. */
  | { type: 'prompts'; label: string; head?: string; note?: string; prompts: { chip: string; ask: string; reply: string; media: Media }[] }
  /**
   * Every named part of a product, set large as a wall of words in groups. Point at a name to see it in the
   * inspector (its drawing, its signature, what it does); pick it to keep it there. `also` names what it builds on.
   */
  | {
      type: 'specimens'; label: string; head?: string; note?: string;
      groups: { name: string; items: { name: string; line: string; sig?: string; code?: string; media?: Media }[] }[];
      also?: { note: string; names: string[] };
    }
  /**
   * Three to five examples, one large in a window with what was asked typed under it, the rest floating around it as
   * cards in the product's colour. `head` starts the headline and each example's `word` ends it ("Ask for a dashboard
   * of this branch, a benchmark or open orders."): the words are the tabs. A clock, a word or a card brings one to the middle.
   */
  /**
   * `around` (up to four) float around the window while an example is in it: other parts that kind of thing could hold,
   * each made for card size. `card` is the example itself at card size, which the window becomes when the orbit opens
   * into its `wall` (a wall block's content): scrolling on, the window and the cards glide down onto landing places on it.
   */
  | {
      type: 'orbit'; label: string; head: string; note?: string;
      examples: { word: string; title: string; ask?: string; media: Media; card?: Media; around?: { title: string; media: Media }[]; caption?: string }[];
      wall?: { head?: string; note?: string; cards: { title: string; media: Media }[] };
    }
  /**
   * A wall of the product's parts, each drawn on a card framed in the product's colour, in rows that drift sideways
   * along a wall bowed toward the viewer. For many small screens at once (components, panels, templates); 12 or more.
   */
  | { type: 'wall'; label: string; head?: string; note?: string; cards: { title: string; media: Media }[] }
  /** A hand of cards that fans out; pick one and it opens full size. `source` is the text behind a card, shown by the second of `views`; `mark` sets the ones the headline is about in the product's colour. */
  | { type: 'deck'; label: string; head?: string; note?: string; views?: [string, string]; cards: { title: string; body: string; media: Media; source?: string; mark?: boolean }[] }
  /**
   * One screen or object drawn large and taken apart: its parts numbered above it. Hover previews a part, a click
   * pins it, and a pinned part plays its `states` in the drawing. A live screen marks each part with data-part="<id>"
   * and draws the `part` and `state` it is given; an image gives each part an `at` box (0 to 1). `start` is the part pinned first.
   */
  | {
      type: 'anatomy'; label: string; head?: string; note?: string; media: Media; start?: string;
      parts: { id: string; name: string; body: string; states?: string[]; at?: { x: number; y: number; w: number; h: number } }[];
    }
  /**
   * Where the product's requests go: its `stops` set large along one line, and `runs` (tabs that rotate) that send a
   * light along their hops while each hop says what it carries. `never` is a last stop, struck through: where nothing goes.
   */
  | {
      type: 'route'; label: string; head?: string; note?: string; never?: string;
      stops: { name: string; where: string; holds?: string[] }[];
      runs: { name: string; hops: { from: number; to: number; says: string }[] }[];
    }
  /**
   * PR Dashboard's reasons a pull request is stuck, as stickers on one: press or drag them off and its ring, headline and
   * count follow the plugin's rule (stage/PrStickers.tsx). `head` is a huge line above it.
   */
  | { type: 'stickers'; label: string; head: string; body: string }
  /**
   * A stretch of time replayed fast: events arrive, and the product's surfaces show what reached you. `runs` holds,
   * for every value of the settings marked `run`, what the product made of the events (keyed by those values in
   * order, joined with "|"); the other settings only change where things show. `surfaces` names the drawing.
   */
  | { type: 'replay'; label: string; head?: string; note?: string; from: string; to: string; surfaces: SurfacesName;
      events: { at: string; who: string; what: string }[];
      settings: { id: string; label: string; line: string; options: string[]; now: string; run?: boolean }[];
      runs: Record<string, { checks: { at: string; alerts: { kind: string; headline: string; detail: string }[]; push: { title: string; body: string } | null }[]; skipped: Record<number, string> }> }
  /**
   * One product frame held still while the verb beside it changes: `scene` names the product's own interface, drawn
   * as it is at each chapter (stage/chapters/). A chapter's `pop` breaks out of the frame's edge to name what was
   * done; the chapter with a `stamp` floods the frame and lands it. CHAPTER_STEPS says how many chapters a scene has.
   */
  | { type: 'chapters'; label: string; head?: string; note?: string; scene: ChapterSceneName;
      chapters: { verb: string; pop?: string; stamp?: string }[] }
  /**
   * Several unlike screens on a wall curved round the reader: the front one in colour with what was asked
   * for it typed in a prompt bar (`lead` is the bar's small line), the names under the wall as tabs, its `note` under
   * those. With `lifts`, the front screen comes apart: its parts climb out of the frame and move. Four to eight.
   */
  | { type: 'turntable'; label: string; head: string; body?: string; lead?: string; items: { name: string; ask?: string; note?: string; media: Media; lifts?: Lifts }[] }
  /** A few lines of the product's own language lighting in turn (`title` is the language or file), then the screen they make builds beside them. */
  | { type: 'build'; label: string; head: string; body?: string; title: string; code: string; media: Media; caption?: string }
  /** One screen under several named looks, a key per look: a press wipes the next one in. `sets` are short lists beside it (typefaces, densities). */
  | { type: 'looks'; label: string; head: string; body?: string; looks: { name: string; media: Media }[]; sets?: { name: string; items: string[] }[] }
  /**
   * The product at the sizes it can take inside its host's window, a key per size. `span` is the share of the window
   * it fills, from the right edge (0.34 a side panel, 1 the whole of it); the rest is a sketch of the host. `panes`
   * cuts the picture into columns by `share`, each tagged; one that `scrolls` moves while the others hold still.
   */
  | { type: 'fit'; label: string; head: string; body?: string; sizes: { name: string; media: Media; span: number; panes?: { share: number; tag: string; scrolls?: boolean }[] }[] }
  /**
   * Two versions of one screen, overlapped, and what changed between them as a list: each change lights its place on
   * the old sheet (`was`) and the new one (`now`). `out` is a last key that hands over a file (an export).
   */
  | {
      type: 'changes'; label: string; head: string; body?: string;
      from: { tag: string; media: Media }; to: { tag: string; media: Media };
      changes: { kind: 'add' | 'change' | 'remove'; text: string; was?: Box; now?: Box }[];
      out?: { label: string; file: string };
    }
  /**
   * Sources on the left wired to the tiles they feed on the right (`title` names the screen, `tag` what a refresh
   * costs). A pulse runs each wire in turn and its tile moves on: `value` is where it starts, `by` the least and most
   * a refresh adds; a `trend` tile draws its values as a line.
   */
  | { type: 'feeds'; label: string; head: string; body?: string; title: string; tag?: string; feeds: { source: string; note: string; tile: string; value: number; by?: [number, number]; trend?: boolean }[] }
  /**
   * How the product makes its thing, as a film in steps under one stage: a tab per step with its `line`. The steps
   * are kinds, used in any order: `ask` types a sentence and marks its *asterisked* words; `read` looks each item up
   * in a source (`missing` ones fail); `work` types a formula that fills what was missing; `build` lights `lines` as
   * the `parts` of the picture arrive in the product's window; `pick` presses each pick in turn and wipes its
   * picture in (`colour` draws the pick as a swatch); `change` lifts `part` out, says `say`, and swaps it for the
   * same part of `to`. `window` is the product's own title bar: its title and tool names.
   */
  | { type: 'player'; label: string; head: string; window: { title: string; tools?: string[] }; steps: PlayerStep[] }
  /**
   * Facts as tiles, each a drawing (`draw`) over its name and, on a larger tile, a line. `wide` tiles are twice as wide,
   * a `big` one twice as tall too, and `tone` sets a tile on the ink instead of the page's black.
   * With `count`, the tiles are a bento around one big number and `names` run under it as a band. `shapes` then plays
   * before the bento: twelve pieces (pieces/pieces.ts) turn from one named drawing into the next, a push of the wheel
   * each, while the number climbs, and come to rest as the tiles.
   */
  | {
      type: 'diagrams'; label: string; head: string; body?: string; count?: { value: string; label: string }; names?: string[];
      shapes?: { name: string; shape: ShapeName }[];
      tiles: { name: string; body?: string; wide?: boolean; big?: boolean; tone?: 'ink'; draw: Diagram }[];
    }
  | { type: 'get'; label: string; note?: string; steps?: [string, string, string]; via: { kind: 'command'; command: string } | { kind: 'stores' } | { kind: 'link'; href: string; label: string }; host?: { ask: string; say: string; label: string; href: string } }
  /**
   * A block written in the playground: `name` is its component in detail/blocks/saved/ (saved there by the
   * playground's Save, or still being written in the playground), `props` its data, read only by that component.
   */
  | { type: 'custom'; name: string; label?: string; props: { [key: string]: unknown } };

/** A rectangle on a picture: each value from 0 to 1 of the picture's width or height. */
export type Box = { x: number; y: number; w: number; h: number };

/** One step of a `player` block's film. `tool` names the window tool that lights while the step plays. */
export type PlayerStep = { tab: string; line: string; tool?: string } & (
  | { kind: 'ask'; ask: string }
  | { kind: 'read'; items: { name: string; via: string; missing?: boolean }[]; source: { mark: string; name: string; note: string } }
  | { kind: 'work'; title: string; text: string; fills: string }
  | { kind: 'build'; lines: string[]; media: Media; parts: Box[] }
  /** a pick's own `title` names the window while it shows: the pick is another dashboard, not this one restyled */
  | { kind: 'pick'; title: string; tag?: string; picks: { name: string; media: Media; colour?: string; title?: string }[] }
  | { kind: 'change'; say: string; part: Box; from: Media; to: Media; tag?: string }
);

/** A drawing for a `diagrams` tile: a chart glyph by name, or one of the ideas acted out with its words. */
export type Diagram =
  | { kind: 'gauge' | 'rings' | 'waffle' | 'countdown' | 'gantt' | 'candles' | 'bump' }
  /** One thing any of many can make: the names in `to` roll, and each draws `from` again. */
  | { kind: 'fan'; from: string; to: { name: string; note?: string }[] }
  /** A small screen whose picks change its number and bars at once; `tag` is what that costs. */
  | { kind: 'filter'; tag?: string; picks: { name: string; value: string; bars: number[] }[] }
  /** `lines` meeting a `gate`: line `wrong.line` first reads `wrong.text`, is turned back with `wrong.why`, is put right, and then what they make (`after`) appears. */
  | { kind: 'gate'; gate: string; after: string; lines: string[]; wrong: { line: number; text: string; why: string } }
  /** Lanes with how many ways in each has; one with 0 is closed. */
  | { kind: 'tally'; rows: { name: string; count: number }[] }
  /** A panel (`inner`) that changes its look inside a host (`outer`) that stays as it is. */
  | { kind: 'contain'; outer: string; inner: string; looks?: { src: string }[] };

export type BlockOf<T extends Block['type']> = Extract<Block, { type: T }>;

export interface Product {
  slug: string;
  /** The product's own colour, taken from its interface (hex). The page is neutral; this colour appears only on the product's own stage and detail page. */
  brand: string;
  name: string;
  /** The name as it breaks on the featured stage, one entry per line (1 or 2 lines). */
  lines: string[];
  kind: Kind;
  year: number;
  /** Small facts shown beside the kind, e.g. "v0.3", "MIT", "iOS + Android". */
  facts: string[];
  /** One sentence on what it does. */
  line: string;
  /** The short hook under the name on the featured stage (a question or a claim). */
  hook: string;
  /** How to use the stage, e.g. "Click a blocker to clear it." */
  hint: string;
  stack: string[];
  /** A dummy product, there to show the layout. Shown with a "Sample" tag; remove before publishing. */
  sample?: boolean;
  /** Leads the main page with a full screen of its own. */
  featured?: boolean;
  stage: StageKind;
  /** The plugin's own icon in bb, by its manifest's name. The featured stage opens out of it. */
  icon?: PluginIconName;
  /** The name arrives as a chart whose columns become its letters (detail/heroPieces.ts). For a name of twelve letters, each with an outline in pieces/glyphs.gen.ts. */
  pieces?: boolean;
  /** Its page is headlines and scenes only: the blocks' labels are for the rail and screen readers, and the shared blocks leave out their hints and side notes. */
  plain?: boolean;
  /** PR Dashboard: its hero and the end of its page are a board game its pull requests move across (detail/Game.tsx). */
  game?: boolean;
  /** Which of the sample-screen variants a dummy product shows (0, 1 or 2). */
  variant?: number;
  /**
   * The pictures on a `window`, `phone` or `browser` stage, in order: one screen for a window; two phone
   * screens for an app; the desktop page, then the phone page, for a website. A missing one is a sample screen.
   */
  shots?: Media[];
  /** A small screenshot for the catalogue's previews. Without one, the preview is a sample screen in the kind's frame. */
  thumb?: string;
  /** The picture a shared link shows, 1200 x 630, with the product's claim on it. Without one it is `thumb`. */
  share?: string;
  links: { label: string; href: string }[];
  /**
   * For search engines, on a real product. `title` is at most 60 characters and leads with what people
   * search for; `description` is about 150; `keywords` are the phrases the page should be found by, and
   * each must appear in the page's own copy.
   */
  seo?: { title: string; description: string; keywords: string[] };
  /** The detail page, top to bottom, between the hero and the link to the next product. */
  blocks: Block[];
}

/** The first block of a type on a product's page, e.g. its film or its Get-it block. */
export function findBlock<T extends Block['type']>(product: Product, type: T): BlockOf<T> | undefined {
  return product.blocks.find((b): b is BlockOf<T> => b.type === type);
}

/** The id a page's first film block carries, so links can land on it. */
export const FILM_ID = 'film';

/** Props every live demo takes. */
export interface DemoProps {
  /** True while this demo is the one on screen: only then may it listen to the keyboard. */
  active: boolean;
  /** Reports the demo's headline number whenever it changes (blockers left, open tickets). */
  onTally?: (value: number) => void;
  /**
   * The scene to play by itself (0-based), for a demo that lists scenes in SCENES. Each time it changes
   * the demo plays that scene from its start. Undefined: the visitor drives, and the demo keeps the
   * state it is in. A demo without scenes ignores it.
   */
  scene?: number;
  /** The visitor's own turn: the demo starts from its beginning, whatever its last scene left. A demo may ignore it. */
  fresh?: boolean;
}
