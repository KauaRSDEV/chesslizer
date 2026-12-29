import sys
sys.path.insert(0,'olho')
from grade import *
from onnx import helper as h,numpy_helper as nh,TensorProto as T
import onnx,onnxruntime as o
def ex(src,dst):
    n=G()
    n.load_state_dict(torch.load(src))
    n.eval()
    N_=[]
    I=[]
    cur='x'
    for k,b in enumerate(n.f):
        c,bn=b[0],b[1]
        g=(bn.weight/torch.sqrt(bn.running_var+bn.eps)).detach()
        w=(c.weight.detach()*g[:,None,None,None]).contiguous().numpy()
        bb=(bn.bias.detach()-bn.running_mean*g).numpy()
        p=c.padding[0]
        I+=[nh.from_array(w,f'w{k}'),nh.from_array(bb,f'b{k}')]
        N_+=[h.make_node('Conv',[cur,f'w{k}',f'b{k}'],[f'c{k}'],kernel_shape=list(c.kernel_size),strides=list(c.stride),pads=[p]*4),h.make_node('Relu',[f'c{k}'],[f'r{k}'])]
        cur=f'r{k}'
    for a,l in (('1',n.o[1]),('2',n.o[3])):
        I+=[nh.from_array(l.weight.detach().numpy(),'w'+a+'f'),nh.from_array(l.bias.detach().numpy(),'b'+a+'f')]
    N_+=[h.make_node('Flatten',[cur],['fl'],axis=1),h.make_node('Gemm',['fl','w1f','b1f'],['g1'],transB=1),h.make_node('Relu',['g1'],['g2']),h.make_node('Gemm',['g2','w2f','b2f'],['y'],transB=1)]
    M=h.make_model(h.make_graph(N_,'malha',[h.make_tensor_value_info('x',T.FLOAT,['n',3,128,128])],[h.make_tensor_value_info('y',T.FLOAT,['n',9])],I),opset_imports=[h.make_opsetid('',17)])
    M.ir_version=8
    onnx.checker.check_model(M)
    onnx.save(M,dst)
    x=np.random.randn(2,3,128,128).astype(np.float32)
    with torch.no_grad():
        print(dst,abs(o.InferenceSession(dst).run(None,{'x':x})[0]-n(torch.tensor(x)).numpy()).max())
s=sys.argv[1] if len(sys.argv)>1 else ''
ex(f'olho/gA{s}.pt','olho/grossa.onnx')
ex(f'olho/gB{s}.pt','olho/fina.onnx')
