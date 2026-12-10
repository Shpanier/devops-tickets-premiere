#!/bin/bash
# Node 24 next to the default Node 20 (new terminals start on 20: nvm use 24).
set -e
source /usr/local/share/nvm/nvm.sh
nvm install 24 >/dev/null
nvm alias default 20 >/dev/null
# installing 24 moves nvm's "current" link, which every new terminal uses: point it back to 20
ln -sfn "$(dirname "$(dirname "$(nvm which 20)")")" /usr/local/share/nvm/current
