// MyST plugin: page-layout directives ported from the Quarto shortcodes
// wrapfig.lua and minipage.lua, redesigned the MyST way.
//
//   :::{wrapfig} images/x.jpg
//   :width: 35%
//   :align: right
//   :label: fig-x
//   Légende, in Markdown.
//   :::
//
//   ::::{columns}
//   :border: true
//   :gutter: 2
//   :::{column}
//   :width: 30%
//   Texte…
//   :::
//   :::{column}
//   Texte…
//   :::
//   ::::
//
// Both emit ordinary MyST nodes (a `figure` container, and `div`s), so
// numbering, `{numref}` and every exporter keep working. Layout details go
// in `class` (read by layout.css for HTML) and in `data` (read by a LaTeX or
// Typst template for wrapfigure/minipage).

const PERCENT = /^(\d+(?:\.\d+)?)\s*%$/;

function percent(value, fallback) {
  const m = PERCENT.exec(String(value ?? '').trim());
  return m ? Number(m[1]) : fallback;
}

// layout.css only ships width classes in steps of 5, so snap to them.
function snap(p) {
  return Math.min(100, Math.max(5, Math.round(p / 5) * 5));
}

function slug(label) {
  return String(label).trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
}

function labelProps(label) {
  if (!label) return {};
  return { label: String(label), identifier: slug(label) };
}

const wrapfig = {
  name: 'wrapfig',
  doc: 'A figure the following text wraps around.',
  arg: { type: String, required: true, doc: 'Image path or URL.' },
  options: {
    width: { type: String, doc: 'Width of the figure box, as a percentage (default 35%).' },
    align: { type: String, doc: 'left or right (default left).' },
    alt: { type: String, doc: 'Alternative text for the image.' },
    label: { type: String, doc: 'Label, to cite the figure with {numref}.' },
    class: { type: String, doc: 'Extra CSS classes.' },
    height: { type: String, doc: 'LaTeX only: maximum image height, e.g. 7cm.' },
    raise: { type: String, doc: 'LaTeX only: shift the figure up, e.g. 3pt.' },
    lines: { type: Number, doc: 'LaTeX only: wrapfig [N], number of text lines spanned.' },
  },
  body: { type: 'myst', doc: 'The caption.' },
  run(data) {
    const width = percent(data.options?.width, 35);
    const align = /^r/i.test(data.options?.align ?? '') ? 'right' : 'left';
    const classes = ['wrapfig', `wrapfig-${align}`, `wrapfig-w${snap(width)}`];
    if (data.options?.class) classes.push(data.options.class);
    const children = [{ type: 'image', url: data.arg, alt: data.options?.alt }];
    if (data.body?.length) children.push({ type: 'caption', children: data.body });
    return [
      {
        type: 'container',
        kind: 'figure',
        class: classes.join(' '),
        data: {
          wrapfig: {
            width,
            align,
            height: data.options?.height,
            raise: data.options?.raise,
            lines: data.options?.lines,
          },
        },
        ...labelProps(data.options?.label),
        children,
      },
    ];
  },
};

const columns = {
  name: 'columns',
  doc: 'A row of side-by-side columns; put {column} directives inside.',
  options: {
    border: { type: Boolean, doc: 'Frame every column.' },
    vline: { type: Boolean, doc: 'Draw a vertical rule between columns.' },
    gutter: { type: Number, doc: 'Gap between columns, in em (default: flexible).' },
    class: { type: String, doc: 'Extra CSS classes.' },
  },
  body: { type: 'myst', doc: 'One or more {column} directives.' },
  run(data) {
    const classes = ['columns'];
    if (data.options?.border) classes.push('columns-border');
    if (data.options?.vline) classes.push('columns-vline');
    if (data.options?.gutter != null) {
      classes.push(`columns-gutter-${Math.min(8, Math.max(0, Math.round(data.options.gutter)))}`);
    }
    if (data.options?.class) classes.push(data.options.class);
    const children = data.body ?? [];
    return [
      {
        type: 'div',
        class: classes.join(' '),
        data: {
          columns: { border: !!data.options?.border, vline: !!data.options?.vline, gutter: data.options?.gutter },
        },
        children,
      },
    ];
  },
};

const column = {
  name: 'column',
  doc: 'One column of a {columns} row.',
  options: {
    width: { type: String, doc: 'Width as a percentage of the line, e.g. 30%.' },
    class: { type: String, doc: 'Extra CSS classes.' },
  },
  body: { type: 'myst', doc: 'Column content.' },
  run(data) {
    const width = data.options?.width != null ? percent(data.options.width, null) : null;
    const classes = ['column'];
    if (width != null) classes.push(`column-w${snap(width)}`);
    if (data.options?.class) classes.push(data.options.class);
    return [
      {
        type: 'div',
        class: classes.join(' '),
        data: { column: { width } },
        children: data.body ?? [],
      },
    ];
  },
};

function walk(node, fn) {
  fn(node);
  (node.children ?? []).forEach((child) => walk(child, fn));
}

// Nested directives are only expanded after their parent's run(), so the
// columns without an explicit width are filled in here: they share what the
// others leave (95% of the line, as in minipage.lua, split evenly).
const shareWidths = {
  name: 'columns-share-widths',
  stage: 'document',
  plugin: () => (tree) => {
    walk(tree, (row) => {
      if (row.type !== 'div' || !row.class?.split(' ').includes('columns')) return;
      const cols = row.children
        .flatMap((n) => (n.type === 'mystDirective' && n.children ? n.children : [n]))
        .filter((n) => n.class?.split(' ').includes('column'));
      const fixed = cols.filter((n) => n.data?.column?.width != null);
      const free = cols.filter((n) => n.data?.column?.width == null);
      const left = Math.max(5, 95 - fixed.reduce((sum, n) => sum + n.data.column.width, 0));
      free.forEach((n) => {
        const w = left / free.length;
        n.data = { ...n.data, column: { width: Math.round(w * 10) / 10 } };
        n.class = `${n.class} column-w${snap(w)}`;
      });
    });
  },
};

export default {
  name: 'layout',
  directives: [wrapfig, columns, column],
  transforms: [shareWidths],
};
