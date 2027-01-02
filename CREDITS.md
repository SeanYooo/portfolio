# CREDITS.md

## License

The split is by kind, not by folder, because this site keeps code and copy in the same files.

**The code is MIT,** see [LICENSE](LICENSE): the markup, styles, scripts and build tooling, including everything in `css/`, `js/`, `tools/` and `tests/`, except `js/vendor/`. Reuse it freely, strings and all — fork `js/content.js` and put your own words in it.

**The words, pictures and documents are not,** wherever they sit, including inside files that are otherwise MIT. These are © Sean Michael S. Caguiwa, all rights reserved:

- the writing in `posts/`, and that same prose as built into `writing/`, `feed.xml` and the page copy in `js/content.js`
- the résumé (`assets/Caguiwa_CV.pdf`) and the photographs of me
- the screenshots and figures under `assets/`, except `assets/fonts/`, which is third-party and listed below

Two items are not mine alone to license at all, so ask their authors rather than me: the research poster in `assets/research/`, which my research team made together, and the frame design in the photo strips (`assets/img/strip-*.webp`), which is a groupmate's.

Third-party fonts and libraries keep their own licenses, listed below.

## Fonts
| Font | Author | License | Source |
|---|---|---|---|
| Inter (variable) | The Inter Project Authors (Rasmus Andersson) | SIL Open Font License 1.1 | Fontsource, `@fontsource-variable/inter` |
| Caveat | The Caveat Project Authors (Impallari Type) | SIL Open Font License 1.1 | Fontsource, `@fontsource/caveat` |
| Fraunces (variable) | The Fraunces Project Authors (Undercase Type) | SIL Open Font License 1.1 | Fontsource, `@fontsource-variable/fraunces` |

License texts are in `assets/fonts/`.

## Code libraries
| Library | License | Notes |
|---|---|---|
| three.js r187 | MIT | Bundled with RoomEnvironment and RoundedBoxGeometry into `js/vendor/three.bundle.min.js`. License in `js/vendor/LICENSE-three.txt`. |

## 3D scene and textures
Every model on the desk is built in code from basic shapes (`js/desk3d/models.js`), and every texture is drawn at runtime with the Canvas API (`js/desk3d/textures.js`). No downloaded 3D models, images, or icon packs. The favicon is an inline SVG.

## Sounds
All sounds are synthesized in the browser with the Web Audio API (`js/desk3d/audio.js`). No audio files are used, so there is nothing to license. Guitar: Karplus-Strong string synthesis. Keyboard, paper, and room tone: filtered noise.

## Other assets
- Research poster (assets/research/): made by our research team in Canva (2025). Canva elements credited on the poster; photos taken by the researchers.
- Launo screenshot (assets/img/tracker-courses.webp): from the plugin's own `docs/screenshots/courses.png` at v0.4.0, showing its sample data, not real grades.
- Docking rerun write-up (assets/research/rerun-page.webp): page 1 of `docs/portfolio_summary.pdf` in the quercetin-sle repository, compiled from the LaTeX there.
- Photo strips (assets/img/strip-*.webp): made with PHOTOSYNTHESIS, using its illustrated test guests. Frame design by a groupmate.
