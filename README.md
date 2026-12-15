# pacha-bots

A Telegram bot that pushes a competitive programming group to solve one problem a day and answers their training questions.

**Page:** https://pacha2880.github.io/pacha-bots/ (ES / EN)

![Architecture](img/diagrams/arquitectura-en-light.svg)

| Repo | What it does |
|---|---|
| [pacha-hub](https://github.com/pacha2880/pacha-hub) | Messaging and routing between Telegram and the services |
| [pacha-coach](https://github.com/pacha2880/pacha-coach) | The daily challenge: progress snapshot, metrics, tone, message |
| [pacha-rag](https://github.com/pacha2880/pacha-rag) | The teacher: hybrid search over the coach's material |
| [contest-generator](https://github.com/pacha2880/contest-generator) | Problem lists (pre-existing app) |

## This repo

Static page, no build step: `index.html`, `style.css`, `main.js`.

Diagrams come in Spanish and English, light and dark. The architecture diagram is drawn by `diagrams/arquitectura.py` with fixed positions, so every connection is a single straight line (no bends). The flow diagrams are written in [D2](https://d2lang.com) and rendered with TALA:

```bash
bash diagrams/build.sh   # needs python3 and d2 >= 0.10; writes img/diagrams/*.svg
```
