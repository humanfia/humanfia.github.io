---
title: "QDA: Quantization Design Agents"
description: LLM quantization recipes, designed by an agent. A coding agent proposes a recipe for each model and precision, QDA builds and scores it in minutes, and the best one ships as a checkpoint that stock vLLM or llama.cpp loads.
pageClass: flow-page
---

<!--
  Everything on this page is from QDA's own README and docs (github.com/humanfia/qda) and its
  paper; a number here is one they state. When they change, this page follows them, not the
  other way round.
-->

# QDA: Quantization Design Agents

LLM quantization recipes, designed by an agent.

Quantizing an LLM to 4 or 3 bits makes it much cheaper to serve. The best way to do it is the
*recipe*: which methods, in which order, with which settings. The best recipe differs from model
to model, and finding it by hand is slow, expert work.

In QDA, a coding agent designs the recipe for each model and precision. The agent proposes a
recipe. QDA builds it and scores it in minutes. The best one ships as a checkpoint that stock
[vLLM](https://github.com/vllm-project/vllm) or [llama.cpp](https://github.com/ggml-org/llama.cpp)
loads with no extra code.

[Paper](https://arxiv.org/abs/2611.23388) ·
[Code](https://github.com/humanfia/qda) ·
[Docs](https://github.com/humanfia/qda/blob/main/docs/index.md) ·
[Blog](https://mit-han-lab.github.io/qda-blog) ·
[Models](https://huggingface.co/qda-lab)

## The loop

1. The agent proposes a recipe.
2. QDA builds it and measures how far the quantized model's outputs drift from the original's,
   as a KL divergence.
3. It measures that on prompts the agent never sees, so the agent cannot tune to the test.
4. Promising recipes are also checked on long generations, to catch failures such as repetition
   loops.
5. The best recipe that fits your size budget, in bits per weight, wins.

The search runs until its GPU-hour budget is spent. The agent is Claude Code by default; Codex
and DeepSeek also work.

## Results

The [paper](https://arxiv.org/abs/2611.23388) compares QDA's recipes with the strongest public
recipe on four reasoning models. QDA's are ahead by 0.9 to 2.2 accuracy points on average. On
GLM-5.3-Flash at NVFP4, they keep 98.3% of the FP8 model's accuracy, against 96.9% for the best
vendor checkpoint.

QDA publishes 30 quantized checkpoints of 10 models in five formats (W4A16, W3A16, W4A8, W4A4
and GGUF) on [Hugging Face](https://huggingface.co/qda-lab). Each model card gives its scores,
its size and the command that serves it. The recipe that built each one is published with its
inputs, so it can be rebuilt.

## Try it

You need Linux, an NVIDIA GPU and [uv](https://docs.astral.sh/uv/). The
[README](https://github.com/humanfia/qda#install) has the install. Then quantize a small model on
one GPU:

```bash
qda build configs/quickstart.yaml
```

Or search a recipe for your own model:

```bash
qda-agent prepare --model Qwen/Qwen3-8B --out work/q8b --format w4a16 --cards 0,1,2,3 --budget-gpu-hours 6
qda-agent search work/q8b
qda eval work/q8b/run
```

::: warning
The search agent runs without asking for approval, and every job it starts runs under your user
account. Read [agent search](https://github.com/humanfia/qda/blob/main/docs/search.md) before
running it on a shared machine.
:::

## Cite

```bibtex
@article{li2026qda,
  title   = {QDA: Closed-Loop LLM Quantization Design with Agents},
  author  = {Li, Xingyang and Zhao, Tianlang and Han, Song and Zhu, Ligeng},
  journal = {arXiv preprint arXiv:2611.23388},
  year    = {2026}
}
```

QDA is Apache-2.0. See also: [HOA](/flows/hoa) · [KDA](/flows/kda) · [HMA](/flows/hma)
