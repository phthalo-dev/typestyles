import { describe } from 'vite-plus/test';
import { noReachInSelectors } from './no-reach-in-selectors';
import { ruleTester } from '../test/rule-tester';

describe('no-reach-in-selectors', () => {
  ruleTester.run('no-reach-in-selectors', noReachInSelectors, {
    valid: [
      // State and pseudo-elements on the element itself
      `style('card', { '&:hover': { color: 'red' }, '&:focus-visible': { outline: 0 } })`,
      `style('card', { ':hover': { color: 'red' }, '::before': { content: '""' } })`,
      `style('card', { '&::before': { content: '""' }, '&:not(:last-child)': { marginBottom: 8 } })`,
      `style('card', { '[data-state="open"]': { opacity: 1 }, '&[aria-expanded="true"]': { opacity: 1 } })`,
      `style('card', { '&:hover, &:focus-visible': { color: 'red' } })`,
      // Conditions on ancestors, siblings and descendants still style this element
      `style('card', { '.dark &': { color: 'white' } })`,
      `style('card', { '[data-theme="dark"] &': { color: 'white' } })`,
      `style('card', { '.group:hover &': { color: 'red' } })`,
      `style('card', { '.trigger:checked ~ &': { display: 'block' } })`,
      `style('card', { '&:has(> img)': { paddingTop: 0 } })`,
      `style('card', { '&:is(.a .b)': { color: 'red' } })`,
      `style('card', { '& + &': { marginTop: 8 } })`,
      // At-rules are containers; keys inside them are checked on their own
      `style('card', { '@media (width >= 768px)': { padding: 16, '&:hover': { color: 'red' } } })`,
      `style('card', { '@container (width > 400px)': { padding: 16 } })`,
      // Computed keys from helpers can't be resolved statically and are skipped
      `style('card', { [has('img')]: { paddingTop: 0 }, [where('.nav')]: { gap: 8 } })`,
      "style('card', { [`${media}`]: { padding: 16 } })",
      "style('card', { [`${parent}:hover &`]: { color: 'red' } })",
      // Globals are deliberately non-local
      `global.rule('body', { '& a': { color: 'inherit' } })`,
      `global.rules({ 'main': { '& > p': { margin: 0 } } })`,
      // Recipes
      `recipe({ name: 'button', styles: { base: { '&:hover': { opacity: 0.9 } } } })`,
      // Not a TypeStyles call
      `foo('card', { '& .x': { color: 'red' } })`,
      // Allow option
      {
        code: `style('prose', { '& > p': { margin: 0 } })`,
        options: [{ allow: ['^& > p$'] }],
      },
    ],
    invalid: [
      {
        code: `style('card', { '& .title': { color: 'red' } })`,
        errors: [{ messageId: 'reachIn', data: { selector: '& .title' } }],
      },
      {
        code: `style('card', { '.title': { color: 'red' } })`,
        errors: [{ messageId: 'reachIn', data: { selector: '.title' } }],
      },
      {
        code: `style('card', { '& > *': { margin: 0 }, '> li': { margin: 0 } })`,
        errors: [
          { messageId: 'reachIn', data: { selector: '& > *' } },
          { messageId: 'reachIn', data: { selector: '> li' } },
        ],
      },
      {
        code: `style('card', { '& + .sibling': { marginTop: 8 }, '& ~ *': { opacity: 0.5 } })`,
        errors: [{ messageId: 'reachIn' }, { messageId: 'reachIn' }],
      },
      {
        code: `style('card', { '&:hover .icon': { color: 'red' } })`,
        errors: [{ messageId: 'reachIn', data: { selector: '&:hover .icon' } }],
      },
      {
        // One bad item in a selector list
        code: `style('card', { '&:hover, & svg': { color: 'red' } })`,
        errors: [{ messageId: 'reachIn', data: { selector: '& svg' } }],
      },
      {
        // Nested inside an allowed key and inside an at-rule
        code: `style('card', { '&:hover': { '& .icon': { color: 'red' } }, '@media (width >= 768px)': { '& p': { margin: 0 } } })`,
        errors: [{ messageId: 'reachIn' }, { messageId: 'reachIn' }],
      },
      {
        // Inside a computed helper key
        code: `style('card', { [has('img')]: { '& img': { display: 'block' } } })`,
        errors: [{ messageId: 'reachIn', data: { selector: '& img' } }],
      },
      {
        code: "style('card', { [`& ${child}`]: { color: 'red' } })",
        errors: [{ messageId: 'reachIn' }],
      },
      {
        code: `recipe({ name: 'button', styles: { base: { '& svg': { width: 16 } } } })`,
        errors: [{ messageId: 'reachIn', data: { selector: '& svg' } }],
      },
      {
        code: `recipe({ name: 'button', variants: { size: variant.enum(['sm', 'lg'], { default: 'sm' }) }, styles: { variants: { size: { lg: { '& svg': { width: 20 } } } } } })`,
        errors: [{ messageId: 'reachIn' }],
      },
      {
        code: `recipe({ name: 'badge', styles: { compoundVariants: [{ variants: { size: 'lg' }, style: { '& > span': { fontWeight: 700 } } }] } })`,
        errors: [{ messageId: 'reachIn' }],
      },
      {
        code: `recipe({ name: 'tabs', slots: ['root', 'tab'], styles: { root: { '& [role="tab"]': { flex: 1 } } } })`,
        errors: [{ messageId: 'reachIn' }],
      },
      {
        code: `hash({ '& a': { color: 'red' } })`,
        errors: [{ messageId: 'reachIn' }],
      },
      {
        code: `override({ recipe: button, styles: { base: { '& svg': { width: 20 } } } })`,
        errors: [{ messageId: 'reachIn' }],
      },
      {
        code: `style('prose', { '& > p': { margin: 0 }, '& > ul': { margin: 0 } })`,
        options: [{ allow: ['^& > p$'] }],
        errors: [{ messageId: 'reachIn', data: { selector: '& > ul' } }],
      },
    ],
  });
});
