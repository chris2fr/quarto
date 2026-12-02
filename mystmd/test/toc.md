---
exports:
  - format: tex
    template: ../template
    output: toc.tex
---

# Test toc

:::{toclist}
:depth: 2
:exclude: sommaire
:::

(sommaire)=
## Sommaire

## Partie A

### Détail

## Partie B

:::{lof}
:::

:::{lot}
:::

:::{figure} a.png
:label: fig-y
La légende de la figure
:::

```{table} La légende du tableau
:label: tbl-x
| a |
|---|
| 1 |
```
