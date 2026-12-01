// MyST plugin: the semantic blocks of the Quarto "lettre" and "compte-rendu"
// formats (`::: from`, `::: to`, `::: decisions`, ...), as directives:
//
//   :::{letter} to
//   Le développeur Quarto\
//   À qui de droit
//   :::
//
//   :::{meeting} decisions
//   - Adopté.
//   :::
//
// The argument names the block. Each directive emits a `div` with the classes
// `letter-part letter-<name>` / `meeting-part meeting-<name>` (read by
// theme/*.css) and, for LaTeX, `raw` nodes `\begin{div-<name>}` …
// `\end{div-<name>}` whose environments the template (../template) defines:
// the same `div-*` environments as the Quarto layout.tex files.

const LETTER = ['from', 'date', 'to', 'subject', 'ref', 'opening', 'body', 'closing', 'signature', 'ps', 'annexes'];
const MEETING = ['participants', 'agenda', 'body', 'decisions', 'actions', 'next-meeting', 'approval'];

function part(kind, names) {
  return {
    name: kind,
    doc: `A block of a ${kind === 'letter' ? 'letter' : 'meeting minutes'}: ${names.join(', ')}.`,
    arg: { type: String, required: true, doc: `One of: ${names.join(', ')}.` },
    options: { class: { type: String, doc: 'Extra CSS classes.' } },
    body: { type: 'myst', doc: 'The content of the block.' },
    run(data, vfile) {
      const name = String(data.arg ?? '').trim();
      if (!names.includes(name)) {
        vfile?.message?.(`{${kind}} unknown block "${name}"; expected one of ${names.join(', ')}`);
      }
      const classes = [`${kind}-part`, `${kind}-${name}`];
      if (data.options?.class) classes.push(data.options.class);
      return [
        {
          type: 'div',
          class: classes.join(' '),
          data: { part: { kind, name } },
          children: data.body ?? [],
        },
      ];
    },
  };
}

function walk(node, fn) {
  fn(node);
  (node.children ?? []).forEach((child) => walk(child, fn));
}

const texEnvironments = {
  name: 'sections-tex',
  stage: 'document',
  plugin: () => (tree) => {
    walk(tree, (node) => {
      if (!node.children) return;
      node.children = node.children.flatMap((child) => {
        const p = child.type === 'div' && child.data?.part;
        if (!p) return [child];
        const env = `div-${p.name}`;
        return [
          { type: 'raw', tex: `\\begin{${env}}` },
          child,
          { type: 'raw', tex: `\\end{${env}}` },
        ];
      });
    });
  },
};

export default {
  name: 'sections',
  directives: [part('letter', LETTER), part('meeting', MEETING)],
  transforms: [texEnvironments],
};
