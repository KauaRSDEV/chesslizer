import sys,torch,torch.nn as nn,numpy as np
sys.path.insert(0,'/caminho/do/chesslizer/olho')
from treina import Net
class X(nn.Module):
    def __init__(s,n):
        super().__init__()
        s.n=n
    def forward(s,x):
        e=s.n.e(s.n.f(x.permute(0,3,1,2)))
        return e,s.n.o(e)
n=Net()
n.load_state_dict(torch.load('olho/net_v6.pt'))
n.eval()
m=X(n)
import onnx
from onnx import helper as h,numpy_helper as nh,TensorProto as T
# escreve o onnx à mão: conv+bn fundidos, relu, gemm
N=[]
I=[]
cur='t0'
N.append(h.make_node('Transpose',['x'],['t0'],perm=[0,3,1,2]))
k=0
for b in n.f:
    c,bn=b[0],b[1]
    g=(bn.weight/torch.sqrt(bn.running_var+bn.eps)).detach()
    w=(c.weight.detach()*g[:,None,None,None]).numpy()
    bb=(bn.bias.detach()-bn.running_mean*g).numpy()
    k+=1
    I+= [nh.from_array(w,f'w{k}'),nh.from_array(bb,f'b{k}')]
    p=c.padding[0]
    N+= [h.make_node('Conv',[cur,f'w{k}',f'b{k}'],[f'c{k}'],kernel_shape=list(c.kernel_size),strides=list(c.stride),pads=[p]*4),h.make_node('Relu',[f'c{k}'],[f'r{k}'])]
    cur=f'r{k}'
fc=n.e[2]
I+=[nh.from_array(fc.weight.detach().numpy(),'wf'),nh.from_array(fc.bias.detach().numpy(),'bf'),nh.from_array(n.o.weight.detach().numpy(),'wo'),nh.from_array(n.o.bias.detach().numpy(),'bo')]
N+=[h.make_node('Flatten',[cur],['fl'],axis=1),h.make_node('Gemm',['fl','wf','bf'],['g1'],transB=1),h.make_node('Relu',['g1'],['e']),h.make_node('Gemm',['e','wo','bo'],['l'],transB=1)]
from recorte import PW,PH
G=h.make_graph(N,'olho',[h.make_tensor_value_info('x',T.FLOAT,['n',PH,PW,5])],[h.make_tensor_value_info('e',T.FLOAT,['n',64]),h.make_tensor_value_info('l',T.FLOAT,['n',13])],I)
M=h.make_model(G,opset_imports=[h.make_opsetid('',17)])
M.ir_version=8
onnx.checker.check_model(M)
onnx.save(M,'olho/eye.onnx')
import onnxruntime as o,os
s=o.InferenceSession('olho/eye.onnx')
x=np.random.randn(8,PH,PW,5).astype(np.float32)
a=s.run(None,{'x':x})
with torch.no_grad():
    b=m(torch.tensor(x))
print('dif',abs(a[0]-b[0].numpy()).max(),abs(a[1]-b[1].numpy()).max(),os.path.getsize('olho/eye.onnx')//1024,'KB')
