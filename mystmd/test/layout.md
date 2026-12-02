---
exports:
  - format: tex
    template: ../template
    output: layout.tex
---

# Mise en page

:::{wrapfig} img.png
:width: 30%
:align: right
:label: fig-a
Une *légende*.
:::

Texte autour de la figure, voir {numref}`fig-a`.

::::{columns}
:border: true
:gutter: 2
:::{column}
:width: 30%
Gauche
:::
:::{column}
Milieu
:::
:::{column}
Droite
:::
::::
