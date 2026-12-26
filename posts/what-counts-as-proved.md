---
title: What counts as proved
summary: An AI wrote my Lean proof about points and polygons. My job was making sure it proved the right thing.
date: 2026-12-25
topic: math
note: Adapted from my notes on [the project](/projects/#erdos1045), with AI help on the draft. The proof and both checkers are [on GitHub](https://github.com/SeanYooo/erdos1045-even). The construction is Stijn Cambie's.
---

In class, a proof is finished when the reader is convinced. In Lean, it's finished when a computer has accepted every step. I wanted to know what that feels like on a real problem rather than an exercise.

The problem I picked is number 1045 on the list of Erdős problems. The result isn't new, and the proof below isn't my idea. What I learned was somewhere else.

## The question

Put $n$ points in the plane, with no two more than 2 apart. Now multiply all the distances between them. How big can that product get?

A regular polygon seems like the obvious answer. For even $n$ of 4 or more, it's wrong. Stijn Cambie posted a construction in October 2025 that beats it, and you can check it by hand here:

::: demo erdos1045
Start with a regular polygon with an even number of corners. Take two opposite corners, 2 apart, and slide both sideways by the same small amount. They're still 2 apart. If the slide is small enough, no other pair ends up more than 2 apart, and the product of all the distances has gone up.
:::

## Why sliding works

Put the corners on the unit circle, at the $n$-th roots of unity. Two of them are $1$ and $-1$. Slide both to the right by $t$, so they sit at $1+t$ and $-1+t$. The distance between those two hasn't changed.

What has changed is their distance to everything else. Multiply the distances from a point $x$ on the real line to the other $n-2$ corners, and you get a polynomial:

$$
h(x) = \left| \prod_{\omega \ne \pm 1} (x - \omega) \right| = 1 + x^2 + x^4 + \cdots + x^{n-2}
$$

Before the slide, both corners contribute $h(1) = n/2$. After it, they contribute $h(1+t)$ and $h(1-t)$.[^even] So the whole product gets multiplied by

$$
\frac{h(1+t)\,h(1-t)}{(n/2)^2}
$$

and the proof comes down to showing that this is greater than 1 for a small enough $t$.[^square] There's no estimate in that formula. It's an exact identity, which is part of why this was a good problem to hand to a computer.

[^even]: Every power in $h$ is even, so $h(-1+t)$ and $h(1-t)$ are the same number.

[^square]: The formal statement counts each pair of points twice, so there the factor appears squared.

## What I did, and what I didn't

Claude Opus 5.6 wrote the Lean: 26 lemmas over about 470 lines. I chose the problem, approved the statement and the plan before any proving started, and sent two lemmas back.

That sounds like the small half of the work until you ask what could go wrong. Lean won't accept a false step. But it will happily accept a true proof of the wrong theorem, or a proof that leans on something it shouldn't. So the question I had to answer was what would count as proved.

I settled on three rules:

1. **Copy the statement, don't write it.** Mine comes unchanged from Google DeepMind's formal-conjectures library. The easiest way to get a statement wrong is to write it yourself while proving it.
2. **Match the proof to that statement on every push.** One checker rejects any gap left in the proof. Another compares the finished theorem to the untouched original, so the proof can't answer an easier question than the one asked.
3. **List the axioms.** Three are allowed, the standard ones, and the proof uses nothing else.

## Where it stops

This covers even $n$ only. It shows the regular polygon can be beaten, not by how much, and it says nothing about odd $n$. No independent human has reviewed it yet either, and the model that wrote the proof also reviewed it.

It's the same job I do when AI writes the code for my other projects. The typing isn't mine. Deciding what counts as finished is.
