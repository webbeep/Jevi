import { COST_NOW } from './costNow';

/** Pages that are files, not functions. A dated lookup stays on the function so its counter still runs. */
export function staticFactPaths(): string[] {
  const paths = ['/deals', '/deals.md', '/returns.md', '/price-adjust.md'];
  for (const row of COST_NOW) paths.push(`/a/${row.slug}`, `/a/${row.slug}.md`);
  return paths;
}
