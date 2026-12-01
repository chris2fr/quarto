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
