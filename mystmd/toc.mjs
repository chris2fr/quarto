// MyST plugin: tables of contents, ported from the Quarto shortcodes toc.lua
// ({{< toc >}} / {{< lot >}}), plus the list of figures ({{< lof >}}) that
// the Quarto version never had.
//
//   :::{toclist}
//   :depth: 2
//   :exclude: sommaire
//   :class: serre
//   :::
//
//   :::{lot}
//   :::
//
//   :::{lof}
//   :::
//
// `toc` is already taken by a MyST built-in, hence `toclist`. MyST also has
// `{contents}`, but it cannot cap by depth *and* drop
// chosen headings, and it has no list of tables / figures. These directives
// only drop a placeholder; a project-stage transform (after MyST has numbered
// headings, figures and tables) replaces it with a nested list of links.
//
// `lot` lists every table container with a label, `lof` every figure
// container with a label, in document order, as "Tableau 3. Caption".

const PLACEHOLDER = 'toc-placeholder';

const common = {
  class: { type: String, doc: 'CSS class(es) on the list (replaces the Quarto `env`).' },
  title: { type: String, doc: 'Optional heading line printed above the list.' },
};

const toc = {
  name: 'toclist',
  doc: 'Table of contents with a depth cap and excluded headings.',
  options: {
    depth: { type: Number, doc: 'Deepest heading level listed, 1 to 6 (default 6).' },
    exclude: { type: String, doc: 'Comma-separated labels of headings to leave out.' },
    ...common,
  },
  run: (data) => [placeholder('toc', data)],
};

const lot = {
  name: 'lot',
  doc: 'List of tables.',
  options: { ...common },
  run: (data) => [placeholder('table', data)],
};

const lof = {
  name: 'lof',
  doc: 'List of figures.',
  options: { ...common },
  run: (data) => [placeholder('figure', data)],
};

function placeholder(kind, data) {
  return {
    type: 'div',
    class: PLACEHOLDER,
    data: {
      tocKind: kind,
      depth: data.options?.depth ?? 6,
      exclude: String(data.options?.exclude ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      listClass: data.options?.class,
      title: data.options?.title,
    },
    children: [],
  };
}

function walk(node, fn) {
  fn(node);
  (node.children ?? []).forEach((child) => walk(child, fn));
}

function text(node) {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? '';
  return (node.children ?? []).map(text).join('');
}

function link(identifier, label, number) {
  const children = [];
  if (number) children.push({ type: 'text', value: `${number}. ` });
  children.push(...label);
  return { type: 'link', url: `#${identifier}`, children };
}

function listOf(entries) {
  const top = { type: 'list', ordered: false, children: [] };
  const stack = [{ depth: 0, list: top }];
  for (const e of entries) {
    while (stack.length > 1 && stack[stack.length - 1].depth >= e.depth) stack.pop();
    const item = { type: 'listItem', children: [{ type: 'paragraph', children: [e.node] }] };
    stack[stack.length - 1].list.children.push(item);
    const sub = { type: 'list', ordered: false, children: [] };
    item.children.push(sub);
    stack.push({ depth: e.depth, list: sub });
  }
  // Drop empty sublists.
  walk(top, (n) => {
    if (n.type === 'listItem') n.children = n.children.filter((c) => c.type !== 'list' || c.children.length);
  });
  return top;
}

const transform = {
  name: 'toc-lot-lof',
  stage: 'project',
  plugin: () => (tree, file) => {
    const headings = [];
    const tables = [];
    const figures = [];
    walk(tree, (n) => {
      if (n.type === 'heading') headings.push(n);
      if (n.type === 'container' && n.identifier) {
        if (n.kind === 'table') tables.push(n);
        if (n.kind === 'figure') figures.push(n);
      }
    });

    const caption = (c) => {
      const cap = (c.children ?? []).find((x) => x.type === 'caption');
      const p = cap?.children?.[0];
      // MyST prepends a `captionNumber` ('Figure 1:') at this stage; the list adds its own.
      const inlines = (p?.children ?? (p ? [p] : [])).filter((x) => x.type !== 'captionNumber');
      return inlines.length ? inlines : [{ type: 'text', value: c.identifier }];
    };

    walk(tree, (node, parent) => {
      (node.children ?? []).forEach((child, i) => {
        if (child.type !== 'div' || child.class !== PLACEHOLDER) return;
        const d = child.data;
        let entries;
        if (d.tocKind === 'toc') {
          entries = headings
            .filter((h) => h.identifier && h.depth <= d.depth && !d.exclude.includes(h.identifier) && !d.exclude.includes(h.label))
            .map((h) => ({ depth: h.depth, node: link(h.identifier, h.children, h.enumerator) }));
        } else {
          const items = d.tocKind === 'table' ? tables : figures;
          const word = d.tocKind === 'table' ? 'Tableau' : 'Figure';
          entries = items.map((c) => ({
            depth: 1,
            node: link(c.identifier, caption(c), c.enumerator ? `${word} ${c.enumerator}` : ''),
          }));
        }
        const out = [];
        if (d.title) out.push({ type: 'paragraph', children: [{ type: 'strong', children: [{ type: 'text', value: d.title }] }] });
        out.push(listOf(entries));
        const wrap = { type: 'div', class: ['toc', d.listClass].filter(Boolean).join(' '), children: out };
        node.children[i] = wrap;
      });
    });
  },
};

export default {
  name: 'toc',
  directives: [toc, lot, lof],
  transforms: [transform],
};
