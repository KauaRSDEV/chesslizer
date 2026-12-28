cd /caminho/do/chesslizer/test; export SITE=/tmp/apkx/assets/; rm -f z_*.log
for i in 1 2 3 5 6 7 8; do rm -rf /home/tester/.config; timeout 400 python3 elo$i.py > z_elo$i.log 2>&1; done
rm -rf /home/tester/.config; timeout 400 python3 elo4.py > z_elo4.log 2>&1
rm -rf /home/tester/.config /home/tester/*.mp4; timeout 500 python3 elo9.py > z_elo9.log 2>&1
timeout 500 python3 learnui.py > z_learn.log 2>&1
python3 bot45.py 4 0 527 1 > z_b4.log 2>&1; python3 bot45.py 5 0 84 1 > z_b5.log 2>&1
echo fim > z_fim.log
