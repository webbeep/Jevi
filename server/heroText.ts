import type { CardNode } from '../shared/card';
import { moneyText } from './askedTerm';

/**
 * The answer text uses the hero number.
 * A line that states a different dollar is replaced with the hero sentence.
 * A labeled price tile is a different figure and stays.
 */

function dollars(text: string): number[] {
  return [...text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})?(?:\.\d{2})?)/g)]
    .map((match) => Number(match[1]!.replace(/,/g, '')))
    .filter((amount) => Number.isFinite(amount));
}

function sameMoney(amount: number, value: number): boolean {
  return Math.round(amount * 100) === Math.round(value * 100);
}

function leadDollar(node: CardNode): number | undefined {
  if (node.type === 'hero') return dollars(node.value)[0];
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    for (const child of node.children) {
      const found = leadDollar(child);
      if (found !== undefined) return found;
    }
  }
  if (node.type === 'tabs') {
    for (const tab of node.tabs) {
      for (const child of tab.children) {
        const found = leadDollar(child);
        if (found !== undefined) return found;
      }
    }
  }
  return undefined;
}

function forceText(node: CardNode, hero: number): CardNode {
  if (node.type === 'text') {
    const values = dollars(node.text);
    if (!values.length || values.every((value) => sameMoney(value, hero))) return node;
    return { ...node, text: `${moneyText(hero)}.` };
  }
  if (node.type === 'stack' || node.type === 'grid' || node.type === 'section' || node.type === 'scroller') {
    return { ...node, children: node.children.map((child) => forceText(child, hero)) };
  }
  if (node.type === 'tabs') {
    return { ...node, tabs: node.tabs.map((tab) => ({ ...tab, children: tab.children.map((child) => forceText(child, hero)) })) };
  }
  return node;
}

/** Every text line on the card reuses the hero number. */
export function agreeCard(nodes: readonly CardNode[]): CardNode[] {
  const hero = nodes.reduce<number | undefined>((found, node) => found ?? leadDollar(node), undefined);
  if (hero === undefined) return [...nodes];
  return nodes.map((node) => forceText(node, hero));
}
