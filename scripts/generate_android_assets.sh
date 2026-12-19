#!/usr/bin/env bash
set -euo pipefail

RES_DIR="${1:-android/app/src/main/res}"
ICON_SRC="resources/icon.png"
SPLASH_SRC="resources/splash.png"
BANNER_SRC="resources/banner.png"
BG_COLOR="#010006"

if [ ! -f "$ICON_SRC" ] || [ ! -f "$SPLASH_SRC" ]; then
  echo "Error: $ICON_SRC or $SPLASH_SRC not found." >&2
  exit 1
fi

echo "Generating Android launcher icons and splash screens in $RES_DIR..."

generate_icon() {
  local density="$1"
  local launcher_size="$2"
  local fg_size="$3"
  local dir="$RES_DIR/mipmap-$density"
  mkdir -p "$dir"

  # Square launcher icon
  convert "$ICON_SRC" -resize "${launcher_size}x${launcher_size}^" -gravity center -extent "${launcher_size}x${launcher_size}" -strip "$dir/ic_launcher.png"

  # Circular round launcher icon
  convert "$ICON_SRC" -resize "${launcher_size}x${launcher_size}^" -gravity center -extent "${launcher_size}x${launcher_size}" \
    \( -size "${launcher_size}x${launcher_size}" xc:none -fill white -draw "circle $((launcher_size/2)),$((launcher_size/2)) $((launcher_size/2)),0" \) \
    -alpha off -compose CopyOpacity -composite -strip "$dir/ic_launcher_round.png"

  # Adaptive icon foreground (keeps HGI Store crest cleanly inside 66% safe zone)
  local inner_size=$((fg_size * 76 / 100))
  convert -size "${fg_size}x${fg_size}" "xc:${BG_COLOR}" \
    \( "$ICON_SRC" -resize "${inner_size}x${inner_size}" \) \
    -gravity center -composite -strip "$dir/ic_launcher_foreground.png"
}

generate_icon "mdpi" 48 108
generate_icon "hdpi" 72 162
generate_icon "xhdpi" 96 216
generate_icon "xxhdpi" 144 324
generate_icon "xxxhdpi" 192 432

mkdir -p "$RES_DIR/mipmap-anydpi-v26" "$RES_DIR/values"

cat > "$RES_DIR/values/ic_launcher_background.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${BG_COLOR}</color>
</resources>
EOF

cat > "$RES_DIR/mipmap-anydpi-v26/ic_launcher.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
EOF

cat > "$RES_DIR/mipmap-anydpi-v26/ic_launcher_round.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
EOF

# Default splash fallback
mkdir -p "$RES_DIR/drawable"
convert "$SPLASH_SRC" -resize "720x1280^" -gravity center -extent "720x1280" -strip "$RES_DIR/drawable/splash.png"

# Portrait splash screens
generate_splash_port() {
  local density="$1"
  local size="$2"
  local dir="$RES_DIR/drawable-port-$density"
  mkdir -p "$dir"
  convert "$SPLASH_SRC" -resize "${size}^" -gravity center -extent "$size" -strip "$dir/splash.png"
}

generate_splash_port "mdpi" "320x480"
generate_splash_port "hdpi" "480x800"
generate_splash_port "xhdpi" "720x1280"
generate_splash_port "xxhdpi" "960x1600"
generate_splash_port "xxxhdpi" "1280x1920"

# Landscape splash screens (full-bleed HGI Store banner)
LAND_SRC="$SPLASH_SRC"
if [ -f "$BANNER_SRC" ]; then
  LAND_SRC="$BANNER_SRC"
fi

generate_splash_land() {
  local density="$1"
  local size="$2"
  local dir="$RES_DIR/drawable-land-$density"
  mkdir -p "$dir"
  convert "$LAND_SRC" -resize "${size}^" -gravity center -extent "$size" -strip "$dir/splash.png"
}

generate_splash_land "mdpi" "480x320"
generate_splash_land "hdpi" "800x480"
generate_splash_land "xhdpi" "1280x720"
generate_splash_land "xxhdpi" "1600x960"
generate_splash_land "xxxhdpi" "1920x1280"

if [ -f "$RES_DIR/values/styles.xml" ]; then
  python3 - "$RES_DIR/values/styles.xml" <<'PY'
import sys
from pathlib import Path

p = Path(sys.argv[1])
text = p.read_text(encoding="utf-8")
if "AppTheme.NoActionBarLaunch" in text and 'android:statusBarColor' not in text:
    text = text.replace(
        '<item name="android:background">@drawable/splash</item>',
        '<item name="android:background">@drawable/splash</item>\n        <item name="android:statusBarColor">#09021C</item>\n        <item name="android:navigationBarColor">#09021C</item>',
    )
p.write_text(text, encoding="utf-8")
PY
fi

echo "Android icons and splash screens generated successfully."
