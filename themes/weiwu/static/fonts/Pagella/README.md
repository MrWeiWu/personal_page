# TeX Gyre Pagella

This directory contains the TeX Gyre Pagella 2.609 fonts by Bogusław
Jackowski, Janusz M. Nowacki, Piotr Pianowski, and Piotr Strzelczyk
(GUST e-Foundry), based on URW Palladio L.

Source: <https://www.gust.org.pl/projects/e-foundry/tex-gyre/pagella/>

The four `texgyrepagella-*.otf` files are unmodified upstream OpenType
fonts. The four matching `.woff2` files are website subsets covering Basic
Latin, Latin-1, Latin Extended-A/B, Greek, General Punctuation, a few arrow
and currency glyphs, and the minus sign. No outlines were changed. The
upstream README and MANIFEST are included for attribution.

The subsets were generated from the OTF files with fontTools (with the Brotli
extra for WOFF2 output):

```sh
pyftsubset texgyrepagella-regular.otf \
  --unicodes='U+0020-024F,U+0370-03FF,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212' \
  --layout-features='*' --flavor=woff2 \
  --output-file=texgyrepagella-regular.woff2
```

Use the same ranges and options for the bold, italic, and bolditalic files.

The fonts are licensed under the GUST Font License (GFL), an instance of
the LaTeX Project Public License 1.3c or later. See
`GUST-FONT-LICENSE.txt` and `LPPL-1.3c.txt`.
