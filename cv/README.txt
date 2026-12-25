CV (LaTeX source -> compiled PDF)
==================================

This directory holds the LaTeX source for the Academic CV, kept outside
public/ so raw .tex / latexmk files are not published to the live site.

Files:
- cv.tex     LaTeX source for the CV
- latexmkrc  latexmk build configuration

Build pipeline:
  GitHub Actions (.github/workflows/deploy.yml) compiles cv/cv.tex via
  xu-cheng/latex-action and copies the resulting PDF to public/cv/cv.pdf
  before `vite build`, so the live site serves only /cv/cv.pdf.

To compile locally (requires TeX Live / MiKTeX):
    cd cv
    latexmk -pdf cv.tex
    cp cv.pdf ../public/cv/cv.pdf
