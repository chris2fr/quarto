# MyST : portage des extensions Quarto

Plugins, modèle PDF et feuilles de style pour [mystmd](https://mystmd.org),
portés depuis les extensions Quarto de ce dépôt (`../_extensions/`).

## Installation

Il faut trois choses : **Node.js** (pour `myst`), **mystmd**, et, pour obtenir
des PDF, une distribution **LaTeX**. Pour les tests (`make test-mystmd`), il
faut aussi `make` ; LaTeX n'y est pas nécessaire, car le `.tex` n'est pas
compilé.

| Système | Node.js | LaTeX (PDF) | `make` |
| --- | --- | --- | --- |
| Manjaro / Arch | `sudo pacman -S nodejs npm` | `sudo pacman -S texlive-basic texlive-latex texlive-latexrecommended texlive-latexextra texlive-langfrench texlive-fontsrecommended texlive-binextra` | `sudo pacman -S make` |
| Debian / Ubuntu | `sudo apt install nodejs npm` | `sudo apt install texlive-latex-base texlive-latex-recommended texlive-latex-extra texlive-lang-french texlive-fonts-recommended` | `sudo apt install make` |
| Fedora | `sudo dnf install nodejs npm` | `sudo dnf install texlive-collection-latexrecommended texlive-collection-latexextra texlive-collection-langfrench texlive-collection-fontsrecommended texlive-latex` | `sudo dnf install make` |
| macOS (Homebrew) | `brew install node` | `brew install --cask mactex-no-gui` (ou `basictex`, puis `sudo tlmgr install wrapfig lastpage framed fancyhdr babel-french`) | fourni avec `xcode-select --install` |
| Windows | `winget install OpenJS.NodeJS.LTS` | `winget install MiKTeX.MiKTeX` (installe les paquets manquants à la demande) | `winget install GnuWin32.Make`, ou WSL |

Puis, une fois Node.js installé, **mystmd** (même commande partout) :

```bash
npm install -g mystmd
myst --version
```

Sous Linux, si `npm install -g` demande les droits root, installez dans votre
dossier plutôt qu'avec `sudo` :

```bash
npm config set prefix ~/.local     # puis ajoutez ~/.local/bin au PATH
```

Variante Python : `pipx install mystmd` (le paquet PyPI fournit aussi `myst`).

Les noms de paquets viennent de ma connaissance de chaque distribution, et je
n'ai pu en essayer aucun hors de l'environnement de développement (sans LaTeX).
Si une compilation se plaint d'un `.sty` manquant, cherchez le paquet qui le
fournit : `pacman -F fichier.sty` (Arch), `apt-file search fichier.sty`
(Debian), `dnf provides '*/fichier.sty'` (Fedora), `tlmgr search --global --file fichier.sty`
(macOS) ; MiKTeX l'installe tout seul. Debian et Ubuntu fournissent parfois un
Node.js trop ancien pour `mystmd` : dans ce cas, prenez la version LTS de
[nodejs.org](https://nodejs.org) ou `nvm`.

Les paquets LaTeX utilisés par le modèle : `wrapfig`, `fancyhdr`, `lastpage`,
`afterpage`, `framed`, `xcolor`, `geometry`, `parskip`, `babel` (français) et
`graphicx`.

## Tester

```bash
make test-mystmd        # depuis la racine du dépôt
```

La cible construit chaque exemple de `mystmd/test/` avec `myst build --tex` et
vérifie que le `.tex` contient ce que le plugin ou le modèle doit produire. Elle
échoue, avec le fichier concerné, si ce n'est pas le cas. `make clean` supprime
les fichiers produits. Pour un PDF, utilisez `myst build fichier.md --pdf`.

Remarque : `:depth:` de `{toclist}` compte à partir de la structure exportée.
Quand le premier titre de niveau 1 devient le titre du document (export `tex`),
les niveaux suivants sont décalés d'un cran.

## Plugin `num` / `numcite`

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

# Lettre et compte-rendu : `sections.mjs`, `template/`, `theme/`

Les blocs `::: from`, `::: to`, `::: decisions`… des formats Quarto deviennent
deux directives MyST, dont l'argument est le nom du bloc :

```markdown
:::{letter} to
Le développeur MyST\
À qui de droit
:::

:::{meeting} decisions
- Adopté à l'unanimité.
:::
```

- `letter` : `from`, `date`, `to`, `subject`, `ref`, `opening`, `body`,
  `closing`, `signature`, `ps`, `annexes`.
- `meeting` : `participants`, `agenda`, `body`, `decisions`, `actions`,
  `next-meeting`, `approval`.
- Un nom inconnu donne un avertissement.

**PDF.** Le modèle `template/` a une option `layout` (`document`, `lettre` ou
`compte-rendu`) qui reprend les environnements `div-*` des `layout.tex` de
Quarto. Les options `place`, `ref` et `organization` se donnent dans l'export :

```yaml
exports:
  - format: pdf
    template: ./mystmd/template
    layout: compte-rendu
    place: Lyon
    organization: Les Grands Voisins
    ref: cr-2026-06-07
```

**En-tête et pied de page.** Ce sont des *parts* du modèle (le mécanisme
natif de MyST), à la place de `::: header1` et `::: footer` :

```markdown
+++ {"part": "page1_header"}
![Logo](logo.png)

+++ {"part": "page_footer"}
Les Grands Voisins — 7 place de l'Église

+++
Le reste du document…
```

`page1_header` n'apparaît que sur la première page ; `page_footer` se place
sous « page / total » sur toutes les pages. Les marges se règlent comme dans
Quarto, avec des options de l'export (underscores à la place des tirets) :
`margin_inner`, `margin_outer`, `margin_header`, `margin_top`,
`margin_bottom`, `margin_footer`, `header_height`, `header_gap`,
`footer_height`, `footer_gap`. Page 1 : haut `margin_header`, bas 25 mm ;
à partir de la page 2 : `margin_top` et `margin_bottom`.

**Notes de marge.** `sidenote_width` active une colonne de notes (les options
`sidenote_gap` et `sidenote_margin`, 5 mm et 20 mm par défaut, n'ont d'effet
qu'avec elle) : la marge extérieure devient `gap + width + margin` et
`\marginparwidth`/`\marginparsep` suivent, comme dans Quarto. La différence :
ici le contenu se place avec la directive native de MyST, que Quarto n'avait
pas :

```markdown
:::{margin}
Une note de marge.
:::
```

Le PDF l'exporte en `\marginpar` (`layout.mjs`) ; le HTML garde le rendu
natif de MyST. Sans `sidenote_width`, les marges sont celles du modèle et la
note déborde dans la marge de 20 mm.

**Personnalisation.** Deux points d'entrée, chargés juste avant
`\begin{document}` (donc après tout le reste, comme dans Quarto) :

- `custom_cls` (option de l'export) : un fichier LaTeX, à la place de
  `_parts/custom.cls`. MyST le copie à côté du `.tex`, donc le chemin peut
  être n'importe où dans le projet (`custom_cls: parts/custom.cls`).
- la part `tex_custom` (à la place de la clé `tex-custom`) : du LaTeX brut dans
  le document, qui passe **après** `custom_cls` et l'emporte :

````markdown
+++ {"part": "tex_custom"}
```{raw} latex
\renewcommand{\headrulewidth}{1pt}
```

+++
Le reste du document…
````

Différence avec Quarto : le fichier n'est pas cherché automatiquement dans
`_parts/` ; il faut le nommer dans `custom_cls`.

La date du frontmatter (`2026-06-07`) est écrite en toutes lettres
(« 7 juin 2026 ») quand `lang` vaut `french`, sinon en `7/6/2026`.

`myst build --tex` affiche des « Unhandled TEX conversion for node of
"env_div-…" » : c'est la vérification du `.tex` produit, qui ne connaît pas
les environnements du modèle. Le fichier est bien écrit, et le code de sortie
est 0.

**HTML.** `theme/lettre.css` et `theme/compte-rendu.css` s'activent avec
`site.options.style` ; ce sont des feuilles de style, pas un thème MyST
complet (pas de gabarit de page : pas d'en-tête ni de pied de page
personnalisés, pas de bloc titre « cr-title »).
