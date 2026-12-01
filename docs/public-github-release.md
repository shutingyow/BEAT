# Publishing PULSE to Public GitHub (clean history)

Scrubbing the working tree does **not** remove old text from git history. The earlier commits and any remote copy may still contain the previous branding, names, and URLs. Publish a fresh history instead of rewriting this repo.

## 0. Pre-flight

```bash
cd <repo-root>

# Keep your private blocklist OUTSIDE the repo (real names, employer, bot handles, home path).
# One regex per line, e.g. ~/pulse-blocklist.txt. Then:
rg -i -f ~/pulse-blocklist.txt \
  --glob '!node_modules' --glob '!.next' --glob '!.git' --glob '!package-lock.json' \
  --glob '!.vercel/**' --glob '!.convex/**' --glob '!.env.local' .
# Expect no matches (hash-like false positives in package-lock.json are fine)

# Make sure these are NOT tracked
git ls-files | rg -i "\.env|slides|\.zip|\.pulse-tokens|profiles\.yml$"
```

Also rotate any Telegram bot token, OpenAI key, Neon password, or Convex deploy key that was ever pasted into a doc, chat, or commit.

## Option A (recommended): brand-new repo, single commit

Build the snapshot from the committed tree (`git archive` only exports tracked files, so `.env*`, `.vercel/`, `node_modules/`, `.next/`, `Slides (data)/`, `*.zip` and other ignored files cannot leak in). Untracked local folders such as `.cursor/` and `learning/` are also left out.

```bash
cd <repo-root>
git status --short    # commit or stash anything you want included first
rm -rf /tmp/pulse-public && mkdir /tmp/pulse-public
git archive HEAD | tar -x -C /tmp/pulse-public

cd /tmp/pulse-public
git init -b main
git add -A
git -c user.name="PULSE Demo" -c user.email="pulse-demo@users.noreply.github.com" \
  commit -m "Initial public release: PULSE demo (synthetic data)"
git ls-files | rg -i "\.env|slides|\.zip|\.vercel|node_modules|\.next|profiles\.yml$"   # expect no output

# Create an EMPTY repo on GitHub first (no README/license), then:
git remote add origin git@github.com:<you>/pulse-demo.git
git push -u origin main
```

Use a new repo name; do not reuse the old one. Never force-push. Set your own author with `git config user.name/user.email` in the new repo if you prefer your real identity.

After the first deploy of the demo, re-run the Convex seeds so the deployment holds the synthetic figures (see [public-demo-disclaimer.md](public-demo-disclaimer.md)).

## Option B: orphan branch in this repo

```bash
cd <repo-root>
git checkout --orphan public
git add -A
git status            # review
git commit -m "Initial public release: PULSE demo"
git push origin public:main   # only to a NEW empty public repo remote
```

The old `main` still holds the previous history locally and on the existing remote. Do not make that remote public. If the existing GitHub repo must be reused, make it private first, or delete and recreate it, because force-pushing does not remove the old commits from forks, caches or PR refs.

## Option C: rewrite history (only if you cannot create a new repo)

Use `git filter-repo` (not filter-branch). Back up first.

```bash
git clone --mirror <old-remote> pulse-mirror.git && cd pulse-mirror.git
# Build a private replacements file OUTSIDE the repo, one rule per line, e.g.:
#   regex:\bOLD_BRAND\b==>Apex
#   Old Person Name==>Alex
#   /Users/<you>==><repo-root>
git filter-repo --replace-text ~/pulse-replacements.txt
# push only after reviewing `git log -p`, and only with explicit intent to force-push
```

## 3. After publishing

- Set the repo description to "Demo AI assistant for retail banking leadership (synthetic data)".
- Keep `.env.local`, `Slides (data)/`, and `*.zip` out of the repo (already in `.gitignore`).
- Deploy from the new repo and point the Telegram webhook at the new URL with a fresh bot token.
