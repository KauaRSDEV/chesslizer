cd /caminho/do/chesslizer/test; export SITE=/tmp/apkx/assets/; rm -f f_*.log
FIM=60 python3 p123.py 1 2 526 1 > f_p1.log 2>&1 &
(python3 p123.py 3 1 332 1 > f_p3.log 2>&1; python3 p123.py 2 225 526 1 > f_p2.log 2>&1) &
wait; echo fim > f_fim.log
