#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# setup-system.sh
# Installe les dépendances système requises par Voice Form Assistant :
#   - Xvfb  (écran virtuel pour Playwright headful)
#   - FFmpeg (capture écran → HLS)
#   - Chromium (via Playwright)
# Compatible Ubuntu 20.04+ / Debian 11+
# ──────────────────────────────────────────────────────────────────────────────

set -e

echo "──────────────────────────────────────────"
echo "  Voice Form Assistant — Setup système"
echo "──────────────────────────────────────────"

# Vérifier que le script tourne sur Linux
if [[ "$(uname -s)" != "Linux" ]]; then
  echo "⚠️  Ce script est conçu pour Ubuntu/Debian. Adaptez-le à votre OS."
  exit 1
fi

# ── 1. Mise à jour des paquets ────────────────────────────────────────────────
echo ""
echo "→ Mise à jour des paquets…"
sudo apt-get update -y

# ── 2. Xvfb ──────────────────────────────────────────────────────────────────
echo ""
echo "→ Installation de Xvfb (écran virtuel)…"
sudo apt-get install -y xvfb

# ── 3. FFmpeg ─────────────────────────────────────────────────────────────────
echo ""
echo "→ Installation de FFmpeg…"
sudo apt-get install -y ffmpeg

# ── 4. Dépendances Playwright ─────────────────────────────────────────────────
echo ""
echo "→ Installation de Chromium via Playwright…"
npx playwright install
npx playwright install-deps
npx playwright install chromium
npx playwright install-deps chromium

# ── 5. Vérifications ──────────────────────────────────────────────────────────
echo ""
echo "── Vérifications ──"
echo -n "  Xvfb   : "; command -v Xvfb && echo "✅ OK" || echo "❌ Non trouvé"
echo -n "  FFmpeg : "; command -v ffmpeg && echo "✅ OK" || echo "❌ Non trouvé"

echo ""
echo "✅ Setup terminé. Vous pouvez lancer l'application avec : npm run dev"
