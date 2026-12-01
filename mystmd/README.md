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
