# CHOREO project page

Static project page for **CHOREO: From Single Skill to Continuous Humanoid Execution**.

- GitHub Pages: <https://ziyisun85-ops.github.io/Project-choreo/>
- Current page: updated manuscript figures, methods, and results, plus supplementary and hardware videos.
- Linked `paper.pdf`: the current manuscript, **From Single Skill to Continuous Humanoid Execution** (the same file as `arivx/CHOREO_arxiv/main.pdf` in the research workspace).
- arXiv link and BibTeX: the earlier public preprint, **Every Humanoid Skill as a Trajectory** (arXiv:2609.22274v1). The anonymous review PDF is not copied into this website.

## Local preview

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/>. No build step, package installation, or external JavaScript dependency is required.

```bash
python3 smoke_test.py
```

Pushes to `main` run the existing GitHub Pages workflow. Local edits alone do not update the live site.

## Content sources

Source paths below are relative to the parent `CVPR2027` research workspace. Originals are unchanged.

| Website content | Source |
| --- | --- |
| Title, abstract, method | `latex/main.tex`, `latex/sec/0_abstract.tex`, `latex/sec/3_method.tex` |
| Assignment and composition tables | `latex/sec/3_method.tex`, `latex/sec/4_exp.tex` |
| Hardware and cross-source results | `latex/sec/4_exp.tex`, `latex/sec/X_suppl.tex` |
| Teaser, framework, hardware, ablation, robustness, cross-source figures | `latex/Figures/{teaser,overview,real,ablation,robustness,cross_source}.pdf` |
| Main video | `video/supp_video/supplyment.mp4` (4:05, H.264/AAC web copy at 1080p) |
| Six hardware excerpts | `video/supp_video/assets/real/REAL-G{5,2,8,4,9,1}.mp4` |
| Four-method comparison | `video/supp_video/assets/sim/sim06_race_{direct,hermite,stand,choreo}.mp4` |
| Twelve individual skills | `video/supp_video/assets/sim/sim01_wall_01.mp4` through `sim01_wall_12.mp4` |
| Video labels, trackers, instruction IDs | `video/supp_video/assets/manifest_real.json`, `video/supp_video/assets/sim/sim_backfill.json` |

`static/data/assets.json` maps imported assets to their sources. `static/data/results.json` contains the full numeric rows extracted from the current LaTeX tables. Figures include their original vector PDFs and browser PNGs. All imported MP4s use fast-start layout; playback is on demand, with local poster frames.

## Evidence and presentation

- Simulation: 400 instructions, 100 at each length (2, 3, 5, 8), five paired seeds, 2,000 trials per method. CHOREO SSR: 95.80%; fall rate: 3.95%.
- Hardware: 45/45 reported successes on nine five-action instructions selected from simulation successes. The six displayed clips are explicitly labeled excerpts, not full trial records.
- Hardware titles were checked against the frames: `REAL-G9` shows both arms raised overhead (the `lift_box` motion in instruction 085), `REAL-G2` shows the roundhouse kick from instruction 008, and `REAL-G4` shows raising and spreading both arms in instruction 035. These override the informal labels in the source manifest.
- The unused `REAL-G7` asset substitutes instruction 000 for missing footage of 076. It is not presented as instruction 076.
- The comparison is instruction 072, seed 23, HoloMotion. Source clips already run at 2×; browser playback stays at 1×. Completion times (32.0 s / 45.6 s) are simulated execution times.
- The abstract, figures, and numeric tables reflect the current manuscript. The source figure manifest notes pending rerun checks for the adaptive-decision ablation and the 0.9 m/s Fixed Stand Bridge result; this page preserves the manuscript values and does not promote those points to new claims of statistical significance.
- Source filtering, synchronized comparison playback, and citation copying use plain JavaScript. Without JavaScript, all videos, figures, tables, and the citation remain available.
