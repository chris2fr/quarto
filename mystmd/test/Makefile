# Renders every example with `myst build --tex` and checks that the .tex it
# wrote contains what each plugin or template part should have produced.
# No LaTeX is needed (the .tex is not compiled); `myst` must be on the PATH,
# see ../README.md#installation.

MYST ?= myst

# file.md:output.tex:text that must appear in it (fixed string)
CHECKS := \
  index.md:index.tex:'\textbf{4.} Quatrième' \
  layout.md:layout.tex:'\begin{minipage}[t]' \
  pdf.md:out.tex:'\MystWrapfig{r}{0.300}' \
  toc.md:toc.tex:'}{Partie B}' \
  lettre.md:lettre.tex:'\begin{div-to}' \
  compte-rendu.md:compte-rendu.tex:'\begin{div-decisions}' \
  header.md:header.tex:'\newcommand{\mystfirstheader}{\includegraphics' \
  side.md:side.tex:'\marginpar{\footnotesize Une note de marge.' \
  custom.md:custom.tex:'\input{files/custom-'

.PHONY: all clean
all:
	@command -v $(MYST) >/dev/null || { echo "myst not found: install mystmd (see ../README.md#installation)" >&2; exit 127; }
	@fail=0; \
	for check in $(CHECKS); do \
	  md=$${check%%:*}; rest=$${check#*:}; out=$${rest%%:*}; needle=$${rest#*:}; \
	  needle=$${needle#\'}; needle=$${needle%\'}; \
	  rm -f "$$out"; \
	  $(MYST) build "$$md" --tex >/dev/null 2>&1; \
	  if [ -f "$$out" ] && grep -qF -- "$$needle" "$$out"; then echo "ok   $$md"; \
	  else echo "FAIL $$md: $$out lacks: $$needle" >&2; fail=1; fi; \
	done; \
	exit $$fail

clean:
	rm -f *.tex mystlayout.sty
	rm -rf _build files
