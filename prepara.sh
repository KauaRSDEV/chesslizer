#!/bin/bash
# deixa o projeto pronto para construir neste computador. Pode rodar de novo quando quiser, inclusive depois
# de mudar a pasta de lugar.
set -e
cd "$(dirname "$0")"
RAIZ="$PWD"
case "$RAIZ" in
  *[[:space:]]*)
    echo "Use uma pasta sem espaço no nome: $RAIZ"
    exit 1
    ;;
esac

# programas que precisam estar instalados, no formato comando:pacote
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
FALTA=""
for c in node:nodejs npm:npm javac:openjdk-21-jdk-headless aapt:aapt apksigner:apksigner zipalign:zipalign \
  dalvik-exchange:dalvik-exchange unzip:unzip curl:curl python3:python3 dpkg-deb:dpkg; do
  command -v "${c%%:*}" > /dev/null || FALTA="$FALTA ${c##*:}"
done
[ -f $JAR ] || FALTA="$FALTA libandroid-23-java"
python3 -c 'import PIL' 2> /dev/null || FALTA="$FALTA python3-pil"
if [ -n "$FALTA" ]; then
  echo "Falta instalar. Rode e depois chame este script de novo:"
  echo "  sudo apt install$FALTA"
  exit 1
fi
if [ "$(node -p 'parseInt(process.versions.node)')" -lt 20 ]; then
  echo "O Node precisa ser 20 ou mais novo. Este é o $(node -v)."
  exit 1
fi

# scripts de teste e de treino guardam o caminho completo da pasta
ERA="$(cat .raiz)"
if [ "$ERA" != "$RAIZ" ]; then
  grep -rlF "$ERA" --include=*.py --include=*.js --include=*.sh --include=*.java \
    --exclude-dir=node_modules --exclude-dir=ferramentas --exclude=prepara.sh . |
    xargs -r sed -i "s#$ERA#$RAIZ#g"
  echo "$RAIZ" > .raiz
fi

[ -d node_modules/stockfish ] || npm ci

# Electron
V=45.8.2
H=fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3
if [ ! -x ferramentas/electron/electron ]; then
  mkdir -p ferramentas/electron
  curl -fL --retry 3 -o ferramentas/e.zip \
    https://github.com/electron/electron/releases/download/v$V/electron-v$V-linux-x64.zip
  echo "$H  ferramentas/e.zip" | sha256sum -c
  unzip -q ferramentas/e.zip -d ferramentas/electron
  rm ferramentas/e.zip
fi

# rede do Stockfish completo
N=nn-1a298aa575a0.nnue
H=1a298aa575a085434d29027978dc36867fe9c5bcea9376654b7a8eba1e52dfc2
if [ ! -f pcapp/motor/$N ]; then
  curl -fL --retry 3 -o pcapp/motor/$N.parte \
    https://github.com/official-stockfish/networks/raw/master/$N
  echo "$H  pcapp/motor/$N.parte" | sha256sum -c
  mv pcapp/motor/$N.parte pcapp/motor/$N
fi
chmod +x pcapp/motor/stockfish

# arquivos gerados
node gen.js
node page.js
node pcapp/monta.js > /dev/null

# servidor Java dos testes
mkdir -p test/jv/out
javac -nowarn -cp $JAR -d test/jv/out $(find test/jv/br -name '*.java') apk/src/br/chesslizer/app/Link.java 2>&1 |
  grep -i error || true

echo
echo "Pronto. Celular: npm run apk    Computador: npm run deb"
