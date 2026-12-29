#!/bin/bash
# leitura quadro a quadro das partidas filmadas, com cada rede e cada passo. uso: bateria.sh [rede]
cd /caminho/do/chesslizer

quadros() {
  # uma parte da partida: <passo> <rede> <parte> [estrito]
  env PASSO=$1 $4 node olho/segue_t.js $2 $3 -quieto |
    sed -E 's/parte ([0-9]): ([0-9]+)\/([0-9]+).*, ([0-9]+) registrados, dúvidas ([0-9]+).*/\1:\2\/\3(\4)d\5/' |
    cut -c1-24
}

for n in ${1:-P5 H1 H12 H1p H12p}; do
  for v in "1 " "2 " "3 " "1 1" "3 1"; do
    set -- $v
    L=""
    for p in 1 2 3 4 5; do
      [ -f p$p/$n.npy ] || continue
      # o modo estrito só interessa nas partes 4 e 5
      [ -n "$2" ] && [ $p -lt 4 ] && continue
      L="$L$(quadros $1 $n $p ${2:+STRICT=1}) "
    done
    echo "$n passo $1 ${2:+strict }$L"
  done
done
