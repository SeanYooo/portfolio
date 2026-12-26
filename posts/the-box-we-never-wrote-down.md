---
title: The box we never wrote down
summary: I reran my own docking study from public files. One score out of seven came back, and the reason fits in one line of the methods section.
date: 2026-12-25
topic: research
note: Adapted from my notes on [the study](/research/#quercetin) and [the rerun](/research/#rerun), with AI help on the draft. The code, the parameters, and a log for all 120 runs are [on GitHub](https://github.com/SeanYooo/quercetin-sle).
---

Our methods section says the docking used "a grid box with specified dimensions (X Å × Y Å × Z Å), centered at the origin." X, Y and Z were placeholders. Nobody filled them in.

That study won first place in Life Science at our division science fair in 2025. I led the team and ran the docking myself. A year later I wanted to know whether anyone could get our numbers back from what we wrote down, and I'd rather be the one who finds out.

## Why the box matters

Docking software predicts how strongly a small molecule could hold on to a protein. Ours was quercetin, a compound in shallot skin, against protein structures linked to lupus. The program, AutoDock Vina, tries the molecule in many positions and scores each one in kcal/mol. More negative means a stronger prediction.

It doesn't search the whole protein unless you tell it to. You draw a box, and it only looks inside. Move the box and the score moves with it, so a docking score without its box is a number nobody can check.

## Rebuilding it

I started again from public sources: seven structures from the Protein Data Bank, quercetin from PubChem, and nothing from our old files. Every version is pinned and every random seed is fixed. Each protein got ten runs, so I could see how much a score wanders by luck alone, which our manuscript never reported.

The size of the box turned out to be recoverable, but only from a picture. Figure 9 was a screenshot of the setup window, and reading it at 300 dpi gave 40 × 40 × 40 points, 0.375 Å apart.[^size] The position was gone. I derived each center by a stated rule instead, and the rules are in the repository.

I could have moved each box until the old numbers came back. That would have proved nothing.

[^size]: That makes a cube 15 Å on each side.

## What came back

::: chart redock
| Protein | Reported | Rerun |
|---|--:|--:|
| MCL-1 | −8.2 | −8.13 |
| IL-22 | −8.4 | −6.77 |
| KEAP1 | −9.5 | −7.80 |
| BCL-6 | −8.2 | −5.30 |
| IL-21 | −8.1 | −4.97 |
| S100A8 | −10.1 | −6.49 |
| "NRF2" | −9.5 | −4.60 |
:::

MCL-1 landed 0.07 away. It's the one structure in the set with a drug-like molecule already sitting in a well-known pocket, so there was less to guess about where to look.

The other six missed by 1.6 to 4.9. Two of those gaps, IL-22 and KEAP1, are smaller than the error Vina's own authors report for it, so I can't read much into them.[^error] The other four are wider.

Where I ran both a pocket box and a box around the whole protein, the whole-protein box came closer to our old number every time. For KEAP1 it gave −9.44 against the −9.5 we reported. That's what you'd expect if our boxes had been large or loosely placed. It doesn't prove they were.

[^error]: A standard error of 2.85 kcal/mol against measured affinities, from [Trott and Olson, 2010](https://doi.org/10.1002/jcc.21334).

## The protein that wasn't

The worst mistake had nothing to do with boxes. We reported a score for NRF2, using a structure called 6FFM. The file's own header says it's a piece of KEAP1, a different protein. So we docked KEAP1 twice, reported it under two names, and never docked NRF2 at all.

I found that by reading the file, not by running anything. It had been sitting there the whole time.

## What this doesn't say

It doesn't say our conclusions were wrong. It says six of the seven docking scores can't be repeated from what we wrote, which is a smaller claim. The lab half of the study is untouched, because I couldn't rerun it: the raw readings no longer exist. The lab results stand as the manuscript printed them.

One score still bothers me. S100A8 was our headline at −10.1, and it won't come back under any box I tried. It's on my list of [open questions](/still-open/).

## One line

Writing down the box would have taken one line in the methods section. Without it, a whole table can't be checked by anyone, including the people who made it. So every run now writes its own log, with the exact command that produced it. If someone reruns this one a year from now, X, Y and Z will be numbers.
