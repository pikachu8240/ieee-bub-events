#!/bin/sh
# Canonical event script: events/lets-embark-v/apps-script/Code.gs
# Older deployed Loaders still fetch these two paths, so keep them in sync (do NOT edit them by hand):
#   apps-script/Code.gs            (first Loader, bound to the main sheet)
#   apps-script/embark-v/Code.gs   (second Loader)
set -e
cd "$(dirname "$0")/.."
SRC=events/lets-embark-v/apps-script/Code.gs
cp "$SRC" apps-script/Code.gs
mkdir -p apps-script/embark-v
cp "$SRC" apps-script/embark-v/Code.gs
echo "synced"
