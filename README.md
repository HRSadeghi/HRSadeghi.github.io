# Hamidreza Sadeghi: personal website

A static site with no build step. Plain HTML, CSS and one small script; fonts are self-hosted.

## Publish on GitHub Pages

1. Signed in to GitHub as `HRSadeghi`, create a public repository named exactly `HRSadeghi.github.io`.
2. Upload everything in this folder to it, keeping the `assets` folder structure. Include the empty `.nojekyll` file.
3. In the repository open Settings > Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
4. After a minute or two the site is live at https://hrsadeghi.github.io/

If the address will be different, replace `hrsadeghi.github.io` in `index.html`, `cv.html`, `robots.txt` and `sitemap.xml`, and export the CV again.

## Update

| To change | Edit |
|:---|:---|
| Text, publications, jobs | `index.html`, and the same entry in `cv.html` |
| Photo | replace `assets/img/portrait.jpg` with an image 800 px or larger (it is cropped to a circle and shown in black and white) |
| CV PDF | open `cv.html` in Chrome or Edge, print to PDF with headers and footers off, save as `assets/Hamidreza-Sadeghi-CV.pdf` |
| Colours and type | the variables at the top of `assets/style.css` |
| Hero image (fallback and contact section) | `assets/img/form.jpg`; the live version is drawn in `assets/site.js` |
| Citation counts | search for "42 citations" in `index.html` and `cv.html` |

## OpenReview

In the OpenReview profile, paste the site address into "Homepage URL". Google Scholar, ORCID and LinkedIn have their own fields there.

## Sources

Compiled in December 2026 from Google Scholar, arXiv, Crossref, ORCID, GitHub and alphaXiv.
Fonts: Estedad, Inter (CV only) and Noto Nastaliq Urdu, SIL Open Font License.
"# HRSadeghi.github.io" 
