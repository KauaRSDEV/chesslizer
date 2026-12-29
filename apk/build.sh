#!/bin/bash
# npm run apk            -> Chesslizer.apk
# TESTE=1 npm run apk    -> Chesslizer-teste.apk: outro nome de pacote (br.chesslizer.teste) e inspeção
#                           ligada. Fica ao lado do app de verdade e não toca no progresso dele.
# SDK=<pasta>            -> usa as ferramentas de uma pasta em vez das instaladas no sistema
set -e
set -o pipefail
cd "$(dirname "$0")"

SDK=${SDK:-}
J=$SDK/usr/lib/android-sdk/platforms/android-23/android.jar
SRC=src
SAI=Chesslizer.apk
MAIS=()
if [ -n "$SDK" ]; then
  export PATH="$SDK/usr/bin:$PATH"
  export LD_LIBRARY_PATH="$SDK/usr/lib/x86_64-linux-gnu/android:$SDK/usr/lib"
fi

if [ ! -f chave.jks ]; then
  echo 'Falta apk/chave.jks. Recupere a cópia: com outra chave o celular recusa a atualização.'
  exit 1
fi
if [ ! -f senha.txt ]; then
  echo 'Falta apk/senha.txt, com a senha da chave.'
  exit 1
fi

# páginas
(cd .. && node page.js && node pcapp/monta.js)
rm -rf out
mkdir -p out/cls out/assets/pc
cp ../site/*.js ../site/index.html ../site/ort.wasm ../site/*.onnx out/assets/
cp ../pcapp/pc/* out/assets/pc/

# versão de teste
if [ -n "$TESTE" ]; then
  cp -r src out/src
  SRC=out/src
  SAI=Chesslizer-teste.apk
  MAIS=(--rename-manifest-package br.chesslizer.teste)
  M=out/src/br/chesslizer/app/MainActivity.java
  sed -i 's/web = new WebView(this);/WebView.setWebContentsDebuggingEnabled(true); &/' $M
  grep -q setWebContentsDebuggingEnabled $M
fi

# manifesto com o número da versão
CODIGO=$(node ../versao.js codigo)
VERSAO=$(node ../versao.js)
sed -e "s/android:label=\"Chesslizer\"/android:label=\"Chesslizer${TESTE:+ teste}\"/" \
  -e 's/android:name="\.MainActivity"/android:name="br.chesslizer.app.MainActivity"/' \
  -e "s/android:versionCode=\"0\"/android:versionCode=\"$CODIGO\"/" \
  -e "s/android:versionName=\"0\"/android:versionName=\"$VERSAO\"/" \
  AndroidManifest.xml > out/AndroidManifest.xml

# Java
javac -nowarn --release 8 -cp "$J" -d out/cls $(find $SRC -name '*.java') 2>&1 |
  { grep -v -i -E 'picked up|warning|^$' || true; }
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/cls

# pacote e assinatura
aapt package -f -M out/AndroidManifest.xml "${MAIS[@]}" -S res -A out/assets -I "$J" -0 arsc -F out/raw.apk
(cd out && aapt add raw.apk classes.dex > /dev/null)
zipalign -f -p 4 out/raw.apk out/al.apk
apksigner sign --ks chave.jks --ks-pass file:senha.txt --min-sdk-version 24 --out ../$SAI out/al.apk

# conferência
apksigner verify -v --min-sdk-version 24 ../$SAI 2>&1 | { grep -E 'Verif|v[123]|ERR' || true; }
aapt dump badging ../$SAI | sed -n 1,12p
ls -la ../$SAI
zipalign -c -p 4 ../$SAI && echo alinhado
