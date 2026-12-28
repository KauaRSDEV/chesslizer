cd /caminho/do/chesslizer/test; export SITE=/tmp/apkx/assets/; rm -f g_*.log
(python3 bot45.py 4 0 527 1 > g_b4.log 2>&1; python3 bot45.py 5 0 84 1 > g_b5.log 2>&1; python3 p123.py 2 225 526 1 > g_p2.log 2>&1) &
(python3 p123.py 3 330 500 1 > g_p3.log 2>&1; python3 cam3d.py 45 3 puz > g_puz.log 2>&1; python3 cam3d.py 50 5 pos > g_pos.log 2>&1; python3 real.py 95 vid2 > g_v2.log 2>&1; python3 real.py 62 vid > g_v1.log 2>&1) &
wait; echo fim > g_fim.log
