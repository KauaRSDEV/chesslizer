import onnx, numpy as np, onnxruntime as ort, chess, random, time, os
from onnx import numpy_helper, TensorProto
from onnxruntime.quantization import quantize_dynamic, QuantType
P='/home/claude/terceiros/mpf/public/maia3/maia3_simplified.onnx'
O='/caminho/do/chesslizer/maia/'
os.makedirs(O,exist_ok=True)
m=onnx.load(P)
print([(n.op_type,[a.i for a in n.attribute if a.name=='to']) for n in m.graph.node if n.op_type=='Cast'])
# 1) fp32: troca os pesos e os Cast de fp16
for i in m.graph.initializer:
    if i.data_type==TensorProto.FLOAT16:
        i.CopyFrom(numpy_helper.from_array(numpy_helper.to_array(i).astype(np.float32),i.name))
for n in m.graph.node:
    for a in n.attribute:
        if n.op_type=='Cast' and a.name=='to' and a.i==TensorProto.FLOAT16:
            a.i=TensorProto.FLOAT
        if a.type==onnx.AttributeProto.TENSOR and a.t.data_type==TensorProto.FLOAT16:
            a.t.CopyFrom(numpy_helper.from_array(numpy_helper.to_array(a.t).astype(np.float32),a.t.name))
del m.graph.value_info[:]
onnx.save(m,O+'fp32.onnx')
quantize_dynamic(O+'fp32.onnx',O+'int8.onnx',weight_type=QuantType.QInt8,per_channel=True,op_types_to_quantize=['MatMul','Gemm'])
quantize_dynamic(O+'fp32.onnx',O+'int8b.onnx',weight_type=QuantType.QInt8,per_channel=False,op_types_to_quantize=['MatMul','Gemm'])
o=ort.SessionOptions()
o.intra_op_num_threads=1
S={k:ort.InferenceSession(f,o,providers=['CPUExecutionProvider']) for k,f in dict(fp16=P,fp32=O+'fp32.onnx',int8=O+'int8.onnx',int8b=O+'int8b.onnx').items()}
for f in os.listdir(O):
    print(f, os.path.getsize(O+f)/1e6)
def tok(b):
    b=b if b.turn else b.mirror()
    t=np.zeros((1,64,12),np.float32)
    for s,p in b.piece_map().items():
        t[0,s,(p.piece_type-1)+(0 if p.color else 6)]=1
    return b,t
rng=random.Random(3)
pos=[]
while len(pos)<150:
    b=chess.Board()
    for _ in range(rng.randint(0,60)):
        if b.is_game_over():
            break
        bb,t=tok(b)
        l=S['fp16'].run(['logits_move'],{'tokens':t,'elo_self':np.array([1500],np.float32),'elo_oppo':np.array([1500],np.float32)})[0][0]
        lm=list(bb.legal_moves)
        ix=[m.from_square*64+m.to_square if not m.promotion else 4096+chess.square_file(m.from_square)*32+chess.square_file(m.to_square)*4+{5:0,4:1,3:2,2:3}[m.promotion] for m in lm]
        p=np.exp(l[ix]-l[ix].max())
        p/=p.sum()
        k=rng.choices(range(len(lm)),p)[0]
        mv=lm[k]
        if not b.turn:
            mv=chess.Move(chess.square_mirror(mv.from_square),chess.square_mirror(mv.to_square),mv.promotion)
        b.push(mv)
    if not b.is_game_over():
        pos.append(b.copy())
def pol(k,b,e):
    bb,t=tok(b)
    l=S[k].run(['logits_move'],{'tokens':t,'elo_self':np.array([e],np.float32),'elo_oppo':np.array([e],np.float32)})[0][0]
    ix=[m.from_square*64+m.to_square if not m.promotion else 4096+chess.square_file(m.from_square)*32+chess.square_file(m.to_square)*4+{5:0,4:1,3:2,2:3}[m.promotion] for m in bb.legal_moves]
    p=np.exp(l[ix]-l[ix].max())
    return p/p.sum()
for k in S:
    t=time.time()
    kl=[]
    top=[]
    tv=[]
    for i,b in enumerate(pos):
        e=[600,1000,1500,2000,2500][i%5]
        q=pol(k,b,e)
        r=pol('fp16',b,e)
        kl.append((r*np.log((r+1e-9)/(q+1e-9))).sum())
        top.append(q.argmax()==r.argmax())
        tv.append(abs(q-r).sum()/2)
    t=time.time()
    [pol(k,b,1500) for b in pos[:20]]
    print(k,'KL %.4f  mesmo favorito %.3f  distância média %.3f  %.0f ms'%(np.mean(kl),np.mean(top),np.mean(tv),(time.time()-t)*50))
