import sys,torch,numpy as np,onnx,os; sys.path.insert(0,'olho'); from letra import *; from onnx import helper as h,numpy_helper as nh,TensorProto as T
n=Letra(); n.load_state_dict(torch.load('olho/letra.pt')); n.eval(); N=[];I=[];cur='x'
for k,b in enumerate(n.f):
    c,bn=b[0],b[1]; g=(bn.weight/torch.sqrt(bn.running_var+bn.eps)).detach(); I+=[nh.from_array((c.weight.detach()*g[:,None,None,None]).numpy(),f'w{k}'),nh.from_array((bn.bias.detach()-bn.running_mean*g).numpy(),f'b{k}')]; N+=[h.make_node('Conv',[cur,f'w{k}',f'b{k}'],[f'c{k}'],kernel_shape=[3,3],strides=list(c.stride),pads=[1]*4),h.make_node('Relu',[f'c{k}'],[f'r{k}'])]; cur=f'r{k}'
a,b=n.o[2],n.o[4]; I+=[nh.from_array(x.detach().numpy(),m) for x,m in ((a.weight,'wa'),(a.bias,'ba'),(b.weight,'wb'),(b.bias,'bb'))]
N+=[h.make_node('Flatten',[cur],['fl'],axis=1),h.make_node('Gemm',['fl','wa','ba'],['g'],transB=1),h.make_node('Relu',['g'],['h']),h.make_node('Gemm',['h','wb','bb'],['y'],transB=1)]
G=h.make_graph(N,'letra',[h.make_tensor_value_info('x',T.FLOAT,['n',1,LH,LW])],[h.make_tensor_value_info('y',T.FLOAT,['n',16])],I); M_=h.make_model(G,opset_imports=[h.make_opsetid('',17)]); M_.ir_version=8; onnx.checker.check_model(M_); onnx.save(M_,'olho/letra.onnx')
import onnxruntime as o; x=torch.randn(4,1,LH,LW); y=o.InferenceSession('olho/letra.onnx').run(None,{'x':x.numpy()})[0]; print('dif',abs(y-n.o(n.f(x)).detach().numpy()).max(),os.path.getsize('olho/letra.onnx')>>10,'KB')
