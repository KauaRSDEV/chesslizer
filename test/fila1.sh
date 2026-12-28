cd /caminho/do/chesslizer/test
python3 p123.py 3 330 500 1 > r_p3.log 2>&1
python3 real.py 95 vid2 > r_v2.log 2>&1
AVISO=0 python3 p123.py 2 195 262 1 > r_p2q.log 2>&1
python3 real.py 62 vid > r_v1.log 2>&1
echo fim > r_fila.log
