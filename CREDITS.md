# CREDITS.md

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

- Research poster (assets/research/): made by our research team in Canva (2025). Canva elements credited on the poster; photos taken by the researchers.
- Student Tracker screenshot (assets/img/tracker-courses.webp): from the plugin's own `docs/screenshots/courses.png` at v0.2.0, showing its sample data, not real grades.
- Docking rerun write-up (assets/research/rerun-page.webp): page 1 of `docs/portfolio_summary.pdf` in the quercetin-sle repository, compiled from the LaTeX there.
- Photo strips (assets/img/strip-*.webp): made with PHOTOSYNTHESIS, using its illustrated test guests. Frame design by a groupmate.
