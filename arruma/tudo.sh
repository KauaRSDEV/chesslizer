#!/bin/bash
# npm run arruma: deixa todo o código no mesmo formato, uma instrução por linha, sem mudar o que ele faz
set -e
cd "$(dirname "$0")/.."
procura() {
  find . -name "$1" -not -path './node_modules/*' -not -path './ferramentas/*' -not -path './site/*' -not -path './pcapp/pc/*' \
    -not -path './pcapp/nucleo/*' -not -path './apk/out/*' -not -name 'three.module.js'
}
node arruma/js.js $(procura '*.js')
node arruma/css.js $(procura '*.css')
node arruma/java.js $(procura '*.java')
python3 -W ignore arruma/python.py $(procura '*.py')
