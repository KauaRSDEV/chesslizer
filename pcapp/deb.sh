#!/bin/bash
# monta o pacote do Zorin OS / Ubuntu: janela (Electron) + a mesma página do notebook
set -e; cd "$(dirname "$0")"; E=${1:-$PWD/../ferramentas/electron}; V=5.5.0; R=$PWD/../ferramentas/deb; Z=${Z:-9}
(cd .. && node pcapp/monta.js); rm -rf $R; O=$R/opt/Chesslizer; mkdir -p $O $R/DEBIAN $R/usr/share/applications $R/usr/bin $R/usr/share/doc/chesslizer
cp -r $E/. $O/; mv $O/electron $O/chesslizer; rm -f $O/resources/default_app.asar; find $O/locales -type f ! -name 'pt-BR.pak' ! -name 'en-US.pak' -delete
mkdir -p $O/resources/app; cp shell/package.json shell/main.js shell/preload.js $O/resources/app/; cp -r pc $O/resources/app/pc; cp -r motor $O/resources/motor
python3 - "$R" <<'P'
import sys,os; from PIL import Image
r=sys.argv[1]; im=Image.open('../apk/res/mipmap-xxxhdpi/icon.png').convert('RGBA')
for n in (16,24,32,48,64,128,256,512):
    d=f'{r}/usr/share/icons/hicolor/{n}x{n}/apps'; os.makedirs(d,exist_ok=True); im.resize((n,n),Image.LANCZOS).save(d+'/chesslizer.png')
im.resize((256,256),Image.LANCZOS).save(r+'/opt/Chesslizer/resources/app/icone.png')
P
cat > $R/usr/share/applications/chesslizer.desktop <<'D'
[Desktop Entry]
Type=Application
Name=Chesslizer
Comment=Use no notebook o Chesslizer do celular
Exec=/opt/Chesslizer/chesslizer %U
Icon=chesslizer
Terminal=false
Categories=Game;BoardGame;
Keywords=xadrez;chess;tabuleiro;
StartupWMClass=chesslizer
D
ln -s /opt/Chesslizer/chesslizer $R/usr/bin/chesslizer
mkdir -p $R/usr/share/metainfo; cat > $R/usr/share/metainfo/br.chesslizer.mesa.metainfo.xml <<D
<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>br.chesslizer.mesa</id>
  <name>Chesslizer</name>
  <summary>Use no notebook o Chesslizer do celular</summary>
  <metadata_license>CC0-1.0</metadata_license>
  <project_license>GPL-3.0-or-later</project_license>
  <description><p>O celular lê o tabuleiro de verdade pela câmera. O notebook mostra a câmera e a partida, analisa os lances com o Stockfish completo e abre as lições, os puzzles e os ajustes do celular pelo Wi-Fi da casa.</p></description>
  <launchable type="desktop-id">chesslizer.desktop</launchable>
  <provides><binary>chesslizer</binary></provides>
  <content_rating type="oars-1.1"/>
  <releases><release version="$V" date="2026-12-28"/></releases>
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
Chesslizer para notebook. Código sob GPL-3.0-or-later.
Usa Electron (MIT) e Chromium, com as licenças em /opt/Chesslizer/LICENSE e /opt/Chesslizer/LICENSES.chromium.html,
chess.js (BSD-2-Clause) e as fontes Grenze e Grenze Gotisch (SIL OFL 1.1).
A análise é do Stockfish 19, um programa à parte sob GPL-3.0, em /opt/Chesslizer/resources/motor, com a licença em Copying.txt.
Código do Stockfish: https://github.com/official-stockfish/Stockfish (versão sf_19, sem alteração).
D
cat > $R/DEBIAN/control <<D
Package: chesslizer
Version: $V
Section: games
Priority: optional
Architecture: amd64
Maintainer: Chesslizer <chesslizer@localhost>
Installed-Size: $(du -sk $R/opt | cut -f1)
Depends: libgtk-3-0t64 | libgtk-3-0, libnss3, libasound2t64 | libasound2, libgbm1, libxss1, libxtst6, libatspi2.0-0t64 | libatspi2.0-0, libnotify4, xdg-utils
Description: Chesslizer no notebook
 Usa pelo notebook o Chesslizer do celular: câmera, partida, revisão, lições,
 puzzles e ajustes. A conversa entre os dois fica na rede Wi-Fi da casa.
D
cat > $R/DEBIAN/postinst <<'D'
#!/bin/sh
set -e
chown root:root /opt/Chesslizer/chrome-sandbox
chmod 4755 /opt/Chesslizer/chrome-sandbox
# Ubuntu 24.04 e Zorin 18 só deixam o navegador embutido se isolar com este perfil
if [ -d /etc/apparmor.d ] && command -v apparmor_parser >/dev/null 2>&1 && apparmor_parser --skip-kernel-load --debug /opt/Chesslizer/resources/apparmor-profile >/dev/null 2>&1; then
  cp -f /opt/Chesslizer/resources/apparmor-profile /etc/apparmor.d/chesslizer
  apparmor_parser --replace --write-cache --skip-read-cache /etc/apparmor.d/chesslizer >/dev/null 2>&1 || true
fi
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
exit 0
D
cat > $R/DEBIAN/postrm <<'D'
#!/bin/sh
set -e
if [ "$1" = "remove" ] || [ "$1" = "purge" ]; then rm -f /etc/apparmor.d/chesslizer; fi
exit 0
D
chmod 755 $R/DEBIAN/postinst $R/DEBIAN/postrm; find $R -type d -exec chmod 755 {} +; find $O -type f -exec chmod 644 {} +; chmod 755 $O/resources/motor/stockfish $O/chesslizer $O/chrome_crashpad_handler $O/*.so* ; chmod 4755 $O/chrome-sandbox
fakeroot true 2>/dev/null || true; dpkg-deb --root-owner-group -Zxz -z$Z --build $R ../chesslizer_${V}_amd64.deb; ls -la ../chesslizer_${V}_amd64.deb
