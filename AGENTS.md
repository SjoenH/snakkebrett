# AGENTS.md — snakkebrett (fork)

Henry's fork of [ahmedoabdi/snakkebrett](https://github.com/ahmedoabdi/snakkebrett), a free Norwegian AAC board (ASK) for children. Remotes: `origin` = SjoenH/snakkebrett, `upstream` = ahmedoabdi/snakkebrett. Pull upstream's work with `git fetch upstream && git merge --ff-only upstream/main` when it fast-forwards, otherwise a normal merge.

This is our own version, developed on its own. No PRs to upstream are planned; Henry may talk to ahmedoabdi later (2026-12-20). Don't open issues or PRs on upstream.

What the fork adds:
- **Ringer**: the radial board (`js/ring.js`, `data/ringer.json`), chosen in Settings → Brett.
- **Grammar in the spoken sentence**: `js/grammatikk.js`, setting «Si setningen med småordene». Every sentence the rings can make is written out by hand in `data/setninger.tsv` (the source; edit it there), as full sentences that teach structure: «jeg» when the child chose no person, a chosen person is the subject except mamma/pappa with ikke/hjelp, where the child speaks to them («Pappa, ikke se!»), each part tagged with its role. Review them in `tools/setninger.html` (serve the repo root). Changing `data/ringer.json` means adding or removing rows there; `tools/check.py` lists what is missing. Each sentence is recorded whole (Piper, for natural sentence melody), and each of its words on its own; `tools/lydfiler.py` takes both from the file, and `tools/check.py` fails on a sentence without its clip. Change a sentence → record it again.
The research behind both is in `docs/forskning.md` › Ringer.

Published at https://sjoenh.github.io/snakkebrett/ (GitHub Pages, `.github/workflows/pages.yml`, on every push to `main`).

## Rules

- No build step and no npm: plain HTML, CSS and ES modules. Run `python3 tools/check.py` after changing anything in `data/`, and serve the folder (`python3 -m http.server`) to try it.
- **Words never move.** Never reorder a list in `data/standard.json` boards or `data/ringer.json`; add at the end or leave a gap. Children learn where a word is.
- Any change to a file the app caches needs a new `CACHE` version in `sw.js`, or installed apps keep the old files; a new JS or data file also goes into `SHELL`.
- The recorded voice comes from `tools/lydfiler.py` (Piper, `no_NO-talesyntese-medium`). A new word the app says needs a clip there, or the whole sentence falls back to the device voice.
- Norwegian for everything the user sees; English for code comments and these docs.
- Symbols: Mulberry and the app's own (CC BY-SA). ARASAAC images are CC BY-NC-SA (non-commercial only), so they must never be bundled.

## Git: trunk-based, with parallel sessions

- Work on `main` in this checkout: commit small finished steps and push after each one. Pull with `git pull --ff-only`
  before you start and before you push. No long-lived branches: a branch only when Henry asks for a change to be put up
  for review, merged back within days.
- Other agent sessions often work in this same checkout at the same time, and none of them can see or message you. Run
  `git status` when you start and before each commit: changes you didn't make are another session's live work.
- Never stash, reset, restore, check out, revert or commit another session's changes, and never use `git add -A`,
  `git add .` or `git commit -a`. Stage only your own files (`git add <file>`), or only your hunks with
  `git apply --cached <patch>` when you share a file. Read a file again right before you edit it: it may have changed
  since you last looked.
- If git reports `.git/index.lock`, another session is in the middle of a git command: wait a moment and try again.
  Never delete the lock.
- When the tree doesn't build because of someone else's half-finished work, check your change in a throwaway
  `git worktree add --detach <scratch dir> origin/main` with only your change applied, then remove it. Commit from the
  shared checkout as usual.
- Dev servers, ports and browsers may belong to another session: stop only processes you started, by PID.
- Something another session must know (a file you are reshaping, a broken `main`)? Say it in your reply to Henry;
  there is no channel between sessions.
