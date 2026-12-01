# Plugin MyST : num / numcite

Portage des shortcodes Quarto `{{< num >}}` et `{{< numref >}}`.

| Quarto | MyST |
| --- | --- |
| `{{< num >}}` | ``{num}`-` `` |
| `{{< num id=a >}}` | ``{num}`a` `` |
| `{{< numref a >}}` | ``{numcite}`a` `` |

`numref` est déjà un rôle natif de MyST, que les plugins ne peuvent pas
remplacer : d'où `numcite`.

Activation dans `myst.yml` :

```yaml
project:
  plugins:
    - mystmd/numref.mjs
```

La numérotation se fait dans une transformation du document, dans l'ordre de
lecture : elle repart donc toujours de 1, et les renvois vers l'avant
fonctionnent. Exemple dans `test/`.

# Mise en page : `wrapfig` et `columns` (`layout.mjs`)

Ce ne sont pas des copies des shortcodes `wrapfig` et `mp-begin/next/end` :
ce sont des directives MyST, avec des options MyST.

````markdown
:::{wrapfig} images/x.jpg
:width: 35%
:align: right
:label: fig-x
Légende, en Markdown.
:::

::::{columns}
:border: true
:gutter: 2
:::{column}
:width: 30%
Texte
:::
:::{column}
Texte
:::
::::
````

- `wrapfig` produit un `container` de type figure : la numérotation, `{numref}`
  et les exports fonctionnent comme pour `{figure}`.
- `columns` contient des `column` ; plus besoin de `columns=N`, les colonnes
  sans `width` se partagent le reste (95 %).
- Le HTML passe par `layout.css` (`site.options.style`), avec des largeurs par
  pas de 5 %.
- Pour le PDF, les valeurs exactes (`width`, `height`, `raise`, `lines`,
  `border`, `vline`, `gutter`) sont dans `data.wrapfig` et `data.columns` ; un
  modèle jtex doit encore les lire pour produire `wrapfigure` et `minipage`.

# Sommaire et listes : `toclist`, `lot`, `lof` (`toc.mjs`)

```markdown
:::{toclist}
:depth: 2
:exclude: sommaire
:class: serre
:::

:::{lot}
:::

:::{lof}
:::
```

- `toclist` : sommaire avec plafond de profondeur (`level` de Quarto) et titres
  exclus par leur étiquette (`(sommaire)=` avant le titre), à la place de
  `.unlisted`, qui n'existe pas en MyST. `class` remplace `env`.
  `toc` est déjà un nom pris par MyST, d'où `toclist`.
- `lot` (tableaux) et `lof` (figures, absent de la version Quarto) listent les
  tableaux et figures **qui ont une étiquette** (`:label:`), dans l'ordre du
  document : « Tableau 1. Légende ».
- Les listes sont construites après la numérotation de MyST (étape `project`) ;
  les liens sont des ancres `#étiquette`, donc valables dans la page courante
  (pas encore entre plusieurs pages d'un site).
- `{contents}`, natif, reste utilisable pour un sommaire simple.

# PDF : le modèle jtex (`template/`)

```yaml
exports:
  - format: pdf
    template: ./mystmd/template
    output: out.pdf
```

Le modèle est un modèle jtex ordinaire (`template.yml`, `template.tex`, un
`.sty`) ; il ne contient pas le `preamble.tex` de 350 lignes de Quarto, mais
seulement ce dont le contenu MyST a besoin : page A4, français, `wrapfig`,
colonnes.

- **Colonnes** : `layout.mjs` insère des nœuds `raw` avec le champ `tex`
  (comme `myst-to-typst` le fait avec `typst`) : `\begin{minipage}…`,
  `\hfill`/`\hspace`, `\vrule`, `\fbox`. Les autres exports les ignorent.
- **wrapfig** : `layout.mjs` écrit `\MystWrapfig{côté}{largeur}{hauteur}{décalage}{lignes}`
  juste avant la figure, que MyST exporte comme un `figure` ordinaire
  (légende, étiquette, `\ref` inclus). `template/mystlayout.sty` redéfinit
  `figure` : après ce marqueur, il ouvre un `wrapfigure`. Sans le modèle, le
  marqueur est protégé par `\ifdefined` et la figure reste une figure normale.
- Options du modèle : `lang`, `wrap_height` (hauteur maximale par défaut,
  `0.45\textheight`, ou `none`), `wrap_intextsep`.
