mkdir -p ~/bin
cat > ~/bin/apply-changes <<'EOF'
#!/usr/bin/env bash
# Copies changed files from ~/Downloads/caterers-web-chunk-changes into the project,
# then archives the changes folder so the next zip starts clean.
set -euo pipefail
SRC="$HOME/Downloads/caterers-web-chunk-changes"
DEST="${1:-$HOME/workspace/deepak-caterers/caterers-web}"

[ -d "$SRC" ]  || { echo "No folder: $SRC"; exit 1; }
[ -d "$DEST" ] || { echo "No project: $DEST"; exit 1; }

echo "Copying changed files into $DEST ..."
# -r recursive, -c compare by content (copies only files that really differ), -i list what changed
rsync -rci --exclude 'DELETE.txt' "$SRC"/ "$DEST"/

# If a zip includes DELETE.txt (one path per line), remove those files from the project
if [ -f "$SRC/DELETE.txt" ]; then
while IFS= read -r f; do
[ -n "$f" ] && rm -rfv "$DEST/$f"
done < "$SRC/DELETE.txt"
fi

# Keep a dated backup of what was applied, and empty the changes folder
ARCHIVE="$HOME/Downloads/caterers-web-applied/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$(dirname "$ARCHIVE")"
mv "$SRC" "$ARCHIVE"
mkdir -p "$SRC"
echo "Done. Applied changes archived at: $ARCHIVE"
EOF
chmod +x ~/bin/apply-changes
grep -q 'HOME/bin' ~/.bashrc || echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
## Deploy (Cloudflare)

Every push to `master` runs `.github/workflows/deploy.yml`: eslint, `npm run build`, then `wrangler deploy`
(config in `wrangler.jsonc`, Workers Static Assets with SPA fallback) → **https://deepakcaterers.site**.

- The API address is baked in at build time from `.env.production` → `VITE_API_URL=https://api.deepakcaterers.site`.
  The API must list the site in `APP_CORS_ALLOWED_ORIGINS`.
- GitHub secrets: `CLOUDFLARE_API_TOKEN` (template "Edit Cloudflare Workers", zone `deepakcaterers.site`) and `CLOUDFLARE_ACCOUNT_ID`.
- The site stays up at night; only the API is off 11 PM – 7 AM, and login then says so.
- All project docs live in the API repo `deepak-caterers-api/docs/`: `CHECKLIST.md` (status), `OPERATIONS.md` (live setup: server, DNS, deploys, backup, costs, known problems), `IMPLEMENTATION_NOTES.md` (how the code is built).
