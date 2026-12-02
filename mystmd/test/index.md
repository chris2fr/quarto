---
exports:
  - format: tex
    template: ../template
    output: index.tex
---

# Test

**{num}`intro`.** Premier (voir {numcite}`suite`, puis {numcite}`fin`).

**{num}`suite`.** Deuxième, sans lien vers {numcite}`inconnu`.

**{num}`-`.** Troisième, anonyme.

**{num}`fin`.** Quatrième.
