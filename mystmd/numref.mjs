// MyST plugin: port of the Quarto shortcodes {{< num >}} and {{< numref >}}.
//
//   {num}`-`             plain automatic counter (MyST has no empty role body)
//   {num}`cond-a`        counter that can be cited with {numcite}`cond-a`
//   {numcite}`cond-a`    the number of `cond-a`, forward references included
//
// The citing role cannot be called `numref`: MyST already registers a
// built-in role of that name and does not let plugins override it.
//
// Like _extensions/base/_filters/numref.lua, the roles only emit placeholders;
// a document transform numbers them in document order, so each document
// starts at 1.

const numRole = {
  name: 'num',
  doc: 'Automatic counter, optionally labelled so numref can cite it.',
  body: { type: String, required: false },
  run(data) {
    const id = data.body ? String(data.body).trim() : '';
    const anonymous = id === '' || id === '-';
    const node = { type: 'span', class: 'num', children: [{ type: 'text', value: '?' }] };
    if (!anonymous) node.identifier = id;
    return [node];
  },
};

const numrefRole = {
  name: 'numcite',
  doc: 'Number of the counter given by {num}`id`.',
  body: { type: String, required: true },
  run(data) {
    const id = String(data.body ?? '').trim();
    return [
      {
        type: 'span',
        class: 'numref',
        data: { numref: id },
        children: [{ type: 'text', value: '?' }],
      },
    ];
  },
};

function walk(node, fn) {
  fn(node);
  (node.children ?? []).forEach((child) => walk(child, fn));
}

const numberingTransform = {
  name: 'num-numref',
  stage: 'document',
  plugin: () => (tree, file) => {
    const numbers = {};
    let count = 0;
    walk(tree, (node) => {
      if (node.type !== 'span' || node.class !== 'num') return;
      count += 1;
      const n = String(count);
      if (node.identifier && numbers[node.identifier] === undefined) {
        numbers[node.identifier] = n;
      }
      node.children = [{ type: 'text', value: n }];
    });
    walk(tree, (node) => {
      if (node.type !== 'span' || node.class !== 'numref') return;
      const id = node.data?.numref;
      let n = numbers[id];
      if (n === undefined) {
        file?.message?.(`[numcite] unknown identifier: ${id}`);
        n = '?';
      }
      node.children = [{ type: 'text', value: n }];
    });
  },
};

const plugin = {
  name: 'num-numref',
  roles: [numRole, numrefRole],
  transforms: [numberingTransform],
};

export default plugin;
