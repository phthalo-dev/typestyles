import type { TSESTree } from '@typescript-eslint/utils';
import { createRule } from '../utils/create-rule';
import { getStyleObjectArguments } from '../utils/style-calls';

type Options = [{ allow?: string[] }];

/** Mirrors `isNestedSelectorKey` in `typestyles/src/selector-keys.ts`. */
const SELECTOR_START_RE = /^\s*[.#[:*>+~&]/;
/** Pseudos that only make sense on an ancestor, so a bare key means a descendant. */
const DESCENDANT_PSEUDO_RE = /^:(root|host)(?![\w-])/;
const COMBINATOR_RE = /[\s>+~]/;
/** Stands in for `${expr}` when a template-literal key is analyzed. */
const EXPRESSION_PLACEHOLDER = '__expr__';

function isSelectorKey(key: string): boolean {
  return key.includes('&') || SELECTOR_START_RE.test(key);
}

/**
 * Walk a selector at the top level (outside quotes, parentheses and brackets),
 * calling `onTopLevel` with each top-level character's index.
 */
function forEachTopLevelChar(selector: string, onTopLevel: (index: number) => void): void {
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i];
    if (quote) {
      if (char === quote && selector[i - 1] !== '\\') quote = null;
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth--;
    else if (depth === 0) onTopLevel(i);
  }
}

function splitSelectorList(selector: string): string[] {
  const items: string[] = [];
  let start = 0;
  forEachTopLevelChar(selector, (i) => {
    if (selector[i] === ',') {
      items.push(selector.slice(start, i));
      start = i + 1;
    }
  });
  items.push(selector.slice(start));
  return items.map((item) => item.trim()).filter(Boolean);
}

/** The compound selector after the last top-level combinator: the element the rule styles. */
function subjectCompound(item: string): string {
  let start = 0;
  forEachTopLevelChar(item, (i) => {
    if (COMBINATOR_RE.test(item[i])) start = i + 1;
  });
  return item.slice(start);
}

/**
 * Whether a nested selector item still styles the element that carries the class.
 * Follows `resolveNestedSelector` in `typestyles/src/serialize-style.ts`: an item with `&`
 * substitutes the parent; `[attr]` and `:pseudo` attach to it; anything else is a descendant.
 */
function stylesSameElement(item: string): boolean {
  if (!item.includes('&')) {
    return item.startsWith('[') || (item.startsWith(':') && !DESCENDANT_PSEUDO_RE.test(item));
  }
  return subjectCompound(item).includes('&');
}

/** The selector text of a key, or null when it can't be read statically. */
function keySelector(prop: TSESTree.Property): string | null {
  const { key } = prop;
  if (!prop.computed) {
    if (key.type === 'Identifier') return key.name;
    if (key.type === 'Literal' && typeof key.value === 'string') return key.value;
    return null;
  }
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value;
  if (key.type === 'TemplateLiteral') {
    const text = key.quasis
      .map(
        (quasi, i) =>
          (quasi.value.cooked ?? '') + (i < key.expressions.length ? EXPRESSION_PLACEHOLDER : ''),
      )
      .join('');
    // An interpolated key without `&` could be anything (`${media}`), so only read it when
    // the nesting selector pins down where the expression sits.
    if (key.expressions.length > 0 && !text.includes('&')) return null;
    return text;
  }
  return null;
}

function isGlobalCall(callee: TSESTree.CallExpression['callee']): boolean {
  if (callee.type !== 'MemberExpression' || callee.computed) return false;
  if (callee.property.type !== 'Identifier') return false;
  const method = callee.property.name;
  if (method === 'rule' || method === 'rules' || method === 'apply' || method === 'fontFace') {
    return true;
  }
  return (
    method === 'style' && callee.object.type === 'Identifier' && /global/i.test(callee.object.name)
  );
}

export const noReachInSelectors = createRule<Options, 'reachIn'>({
  name: 'no-reach-in-selectors',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow nested selectors that style an element other than the one carrying the class',
    },
    messages: {
      reachIn:
        '`{{selector}}` styles another element, not the one with this class. Style that element through its own class, or keep the subject `&` and condition on others (`.parent:hover &`, `&:has(> img)`).',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allow: {
            type: 'array',
            items: { type: 'string' },
            description: 'Regular expressions for selector items to allow, e.g. `^& > p$`.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ allow: [] }],
  create(context, [{ allow = [] }]) {
    const allowed = allow.map((pattern) => new RegExp(pattern));

    function checkProperty(prop: TSESTree.Property) {
      const selector = keySelector(prop);
      if (selector === null || !isSelectorKey(selector)) return;
      for (const item of splitSelectorList(selector)) {
        if (stylesSameElement(item)) continue;
        if (allowed.some((re) => re.test(item))) continue;
        context.report({
          node: prop.key,
          messageId: 'reachIn',
          data: {
            selector:
              prop.key.type === 'TemplateLiteral' ? context.sourceCode.getText(prop.key) : item,
          },
        });
      }
    }

    function walk(node: TSESTree.Node) {
      if (node.type === 'ArrayExpression') {
        for (const element of node.elements) if (element) walk(element);
        return;
      }
      if (node.type !== 'ObjectExpression') return;
      for (const prop of node.properties) {
        if (prop.type !== 'Property') continue;
        checkProperty(prop);
        walk(prop.value);
      }
    }

    return {
      CallExpression(node) {
        if (isGlobalCall(node.callee)) return;
        for (const styleObject of getStyleObjectArguments(node)) walk(styleObject);
      },
    };
  },
});
