import { siApachekafka, siFastapi, siGo, siLangchain, siOpensearch, siPydantic, siPython, siReact } from 'simple-icons';

// The project page's tech marks (simple-icons), by the name data.ts uses. A name that starts with
// one of these gets its mark ("Go services" -> Go); the rest go without.
const MARKS: [string, string][] = [
  ['Go', siGo.path], ['Python', siPython.path], ['React', siReact.path], ['Kafka', siApachekafka.path],
  ['OpenSearch', siOpensearch.path], ['FastAPI', siFastapi.path], ['LangChain', siLangchain.path], ['Pydantic', siPydantic.path],
];
const markOf = (name: string) => MARKS.find(([k]) => name === k || name.startsWith(`${k} `))?.[1];

/** A tech's mark beside its name, if it has one. */
export function Mark({ name, className }: { name: string; className?: string }) {
  const d = markOf(name);
  return d ? <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor"><path d={d} /></svg> : null;
}
