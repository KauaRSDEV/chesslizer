#!/bin/bash
# monta o pacote do Zorin OS / Ubuntu: a janela (Electron), a página dela e o núcleo, que faz o app
# funcionar sem o celular
# uso: deb.sh [pasta do Electron]. Z=0 na frente deixa rápido e maior, bom para teste
set -e
cd "$(dirname "$0")"

E=${1:-$PWD/../ferramentas/electron}
V=$(node ../versao.js)
DATA=$(node ../versao.js data)
R=$PWD/../ferramentas/deb
O=$R/opt/Chesslizer
# 9 deixa o pacote um pouco menor, mas a compressão enche a memória de um computador de 8 GB
Z=${Z:-6}
SAI=../chesslizer_${V}_amd64.deb

(cd .. && node pcapp/monta.js)
rm -rf $R
mkdir -p $O $R/DEBIAN $R/usr/share/applications $R/usr/share/metainfo $R/usr/share/doc/chesslizer $R/usr/bin

# Electron, só com os idiomas usados
cp -r $E/. $O/
mv $O/electron $O/chesslizer
rm -f $O/resources/default_app.asar
find $O/locales -type f ! -name 'pt-BR.pak' ! -name 'en-US.pak' -delete

# a janela, a página, o núcleo e o Stockfish
APP=$O/resources/app
mkdir -p $APP
cp shell/main.js shell/preload.js $APP/
sed "s/\"version\": \"0.0.0\"/\"version\": \"$V\"/" shell/package.json > $APP/package.json
cp -r pc $APP/pc
cp -r nucleo $APP/nucleo
cp -r motor $O/resources/motor

# ícones
python3 - "$R" <<'P'
import os
import sys
from PIL import Image

r = sys.argv[1]
im = Image.open('../apk/res/mipmap-xxxhdpi/icon.png').convert('RGBA')
for n in (16, 24, 32, 48, 64, 128, 256, 512):
    d = f'{r}/usr/share/icons/hicolor/{n}x{n}/apps'
    os.makedirs(d, exist_ok=True)
    im.resize((n, n), Image.LANCZOS).save(d + '/chesslizer.png')
im.resize((256, 256), Image.LANCZOS).save(r + '/opt/Chesslizer/resources/app/icone.png')
P

# menu, loja de programas, isolamento e licenças
cat > $R/usr/share/applications/chesslizer.desktop <<'D'
[Desktop Entry]
Type=Application
Name=Chesslizer
Comment=Jogue, revise e estude xadrez, sozinho ou com a câmera do celular
Exec=/opt/Chesslizer/chesslizer %U
Icon=chesslizer
Terminal=false
Categories=Game;BoardGame;
Keywords=xadrez;chess;tabuleiro;
StartupWMClass=chesslizer
D
ln -s /opt/Chesslizer/chesslizer $R/usr/bin/chesslizer
cat > $R/usr/share/metainfo/br.chesslizer.mesa.metainfo.xml <<D
<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>br.chesslizer.mesa</id>
  <name>Chesslizer</name>
  <summary>Jogue, revise e estude xadrez</summary>
  <metadata_license>CC0-1.0</metadata_license>
  <project_license>AGPL-3.0-only</project_license>
  <description>
    <p>
      Partidas na tela, contra o bot ou a dois, revisão com o Stockfish completo, lições e puzzles, tudo sem
      internet. Com o Chesslizer do celular no mesmo Wi-Fi, a câmera dele lê um tabuleiro de verdade e o
      progresso passa de um para o outro.
    </p>
  </description>
  <launchable type="desktop-id">chesslizer.desktop</launchable>
  <provides><binary>chesslizer</binary></provides>
  <content_rating type="oars-1.1"/>
  <releases><release version="$V" date="$DATA"/></releases>
</component>
D
cat > $O/resources/apparmor-profile <<'D'
abi <abi/4.0>,
include <tunables/global>

profile "chesslizer" "/opt/Chesslizer/chesslizer" flags=(unconfined) {
  userns,

  include if exists <local/chesslizer>
}
D
cat > $R/usr/share/doc/chesslizer/copyright <<'D'
Chesslizer para computador. Código sob AGPL-3.0-only.
Usa Electron (MIT) e Chromium, com as licenças em /opt/Chesslizer/LICENSE e /opt/Chesslizer/LICENSES.chromium.html,
chess.js (BSD-2-Clause) e as fontes Grenze e Grenze Gotisch (SIL OFL 1.1).
A análise é do Stockfish 19, um programa à parte sob GPL-3.0, em /opt/Chesslizer/resources/motor, com a licença em Copying.txt.
Código do Stockfish: https://github.com/official-stockfish/Stockfish (versão sf_19, sem alteração).
D

# instruções do pacote
cat > $R/DEBIAN/control <<D
Package: chesslizer
Version: $V
Section: games
Priority: optional
Architecture: amd64
Maintainer: Chesslizer <chesslizer@localhost>
Installed-Size: $(du -sk $R/opt | cut -f1)
Depends: libgtk-3-0t64 | libgtk-3-0, libnss3, libasound2t64 | libasound2, libgbm1, libxss1, libxtst6, libatspi2.0-0t64 | libatspi2.0-0, libnotify4, xdg-utils
Description: Chesslizer no computador
 Partidas contra o bot, revisão com o Stockfish, lições e puzzles, sem internet.
 Com o Chesslizer do celular no mesmo Wi-Fi, usa a câmera dele e troca o progresso.
D
cat > $R/DEBIAN/postinst <<'D'
#!/bin/sh
set -e
chown root:root /opt/Chesslizer/chrome-sandbox
chmod 4755 /opt/Chesslizer/chrome-sandbox
# Ubuntu 24.04 e Zorin 18 só deixam o navegador embutido se isolar com este perfil
P=/opt/Chesslizer/resources/apparmor-profile
if [ -d /etc/apparmor.d ] && command -v apparmor_parser >/dev/null 2>&1 &&
  apparmor_parser --skip-kernel-load --debug $P >/dev/null 2>&1; then
  cp -f $P /etc/apparmor.d/chesslizer
  apparmor_parser --replace --write-cache --skip-read-cache /etc/apparmor.d/chesslizer >/dev/null 2>&1 || true
fi
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
exit 0
D
cat > $R/DEBIAN/postrm <<'D'
#!/bin/sh
set -e
if [ "$1" = "remove" ] || [ "$1" = "purge" ]; then
  rm -f /etc/apparmor.d/chesslizer
fi
exit 0
D

# permissões e montagem
chmod 755 $R/DEBIAN/postinst $R/DEBIAN/postrm
find $R -type d -exec chmod 755 {} +
find $O -type f -exec chmod 644 {} +
chmod 755 $O/resources/motor/stockfish $O/chesslizer $O/chrome_crashpad_handler $O/*.so*
chmod 4755 $O/chrome-sandbox
dpkg-deb --root-owner-group -Zxz -z$Z --build $R $SAI
ls -la $SAI
