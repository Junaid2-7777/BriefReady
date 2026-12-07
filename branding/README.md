# BriefReady visual identity

**Scope you can trace.** An open margin holds a short rising line, echoing how BriefReady carries source wording into checked scope. The wordmark uses custom-spaced Manrope outlines. Ink and Paper anchor the identity. Signal Blue guides interaction, and Citation Lime marks the source words behind a decision.

## Brand guide

[Edit in Canva](https://www.canva.com/d/ihe1isKZSwQbWtv) · [Preview](preview.png) · [PDF brand guide](BriefReady-Brand-Guide.pdf) · [Editable slides](BriefReady-Brand-Guide.pptx) · [CSS tokens](tokens.css) · [Share image](../public/briefready-social.png)

The PDF embeds the brand fonts. For matching typography when editing the PowerPoint locally, install the three font families listed below.

## Logo files

| Asset | Where to use it | Vector | PNG |
| --- | --- | --- | --- |
| Primary lockup | Ink on Paper or other light surfaces | [SVG](logos/briefready-primary.svg) | [PNG](logos/briefready-primary.png) |
| Reverse lockup | Paper on Ink or other dark surfaces | [SVG](logos/briefready-reverse.svg) | [PNG](logos/briefready-reverse.png) |
| Ink lockup | One-color reproduction on light surfaces | [SVG](logos/briefready-monochrome.svg) | [PNG](logos/briefready-monochrome.png) |
| White lockup | One-color reproduction on dark surfaces | [SVG](logos/briefready-white.svg) | [PNG](logos/briefready-white.png) |
| Standalone mark | Compact headers and product marks | [SVG](logos/briefready-mark.svg) | [PNG](logos/briefready-mark.png) |
| Reverse mark | Dark surfaces | [SVG](logos/briefready-mark-reverse.svg) | [PNG](logos/briefready-mark-reverse.png) |
| Ink mark | One-color compact applications | [SVG](logos/briefready-mark-mono.svg) | [PNG](logos/briefready-mark-mono.png) |
| App badge | Paper mark on Ink for tabs, home screens and avatars | [SVG](logos/briefready-app-icon.svg) | [512 px](logos/briefready-app-icon-512.png) · [192 px](logos/briefready-app-icon-192.png) · [180 px](logos/briefready-app-icon-180.png) |
| Favicon | Browser-tab fallback | [ICO](logos/briefready-favicon.ico) | 16, 32 and 48 px inside the ICO |

The lockup SVGs contain outlined lettering. Use a minimum lockup height of 24 CSS pixels and a minimum standalone mark size of 16 CSS pixels. Leave clear space around a lockup or mark equal to one quarter of the mark’s visible height. The app badge includes its own padding.

## Color and type

| Color | Hex | Role |
| --- | --- | --- |
| Ink | `#151B2D` | Primary logo, body text, headlines and dark surfaces |
| Signal Blue | `#3846D9` | Primary action and focus outlines |
| Citation Lime | `#D9F779` | Selected source text |
| Night | `#05070E` | Landing-page background and dark panels |
| Paper | `#F6F4ED` | Default brand surface and reversed logo |
| Wash | `#DEE3FF` | Selected panels and quiet blue surfaces |
| Secondary | `#505971` | Supporting copy and labels on light surfaces |
| Rule | `#DADCE5` | Borders and dividers |

Ink on Paper measures **15.56:1**, Paper on Signal Blue **6.26:1**, Ink on Citation Lime **14.29:1**, and Secondary on Paper **6.34:1**. Give review statuses written labels alongside their symbols. Use Citation Lime for the selected quote.

Use **Mona Sans** for interface text and headlines, with a slightly wide setting (`font-stretch: 112%`) for display sizes. Set **Geist Mono** in small uppercase for labels, statuses and source references. The lockup keeps its outlined Manrope lettering, and the PDF and slide guide still show the earlier type pairing. [Mona Sans](https://github.com/github/mona-sans) · [Geist Mono](https://vercel.com/font)

The landing-page film is rendered from [`scripts/hero-sequence.py`](../scripts/hero-sequence.py) with `blender -b -P scripts/hero-sequence.py -- <output-dir>`, then encoded to WebP in `public/hero`.
