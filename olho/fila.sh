cd /caminho/do/chesslizer
(while pgrep -f "b_treina.py a_velho" >/dev/null; do sleep 3; done; python3 olho/b_treina.py c_largo largo partes=1,2,3 passos=5000 lr=2.2e-3 > olho/l_c.log 2>&1) &
(while pgrep -f "b_treina.py b_aug" >/dev/null; do sleep 3; done; python3 olho/b_treina.py d_p4 partes=1,2,3,4 passos=3000 ini=olho/n_b_aug.pt lr=1e-3 > olho/l_d.log 2>&1) &
wait
