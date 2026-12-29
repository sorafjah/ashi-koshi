import json,struct,io,sys,numpy as np
from PIL import Image,ImageDraw
def load(p):
    d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);return j,d[28+n:]
TY={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};CN={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
j,B=load('/home/user/ashi-koshi/model/ojisan.glb')
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(TY[a['componentType']]);c=CN[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',c*t.itemsize)
    r=np.stack([np.frombuffer(B,t,c,o+k*s) for k in range(a['count'])]);return r
P=j['meshes'][0]['primitives'][0];A=P['attributes'];uv=acc(A['TEXCOORD_0']);J=acc(A['JOINTS_0']).astype(int);W=acc(A['WEIGHTS_0']).astype(float);ix=acc(P['indices']).reshape(-1,3);pos=acc(A['POSITION'])
jn=[j['nodes'][k]['name'] for k in j['skins'][0]['joints']]
def wt(names):
    ids=[jn.index(n) for n in names];return (W*np.isin(J,ids)).sum(1)/W.sum(1)
imgs={}
for im in j['images']:
    v=j['bufferViews'][im['bufferView']];imgs[im['name']]=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
c=imgs['t_color'];print(c.size,{k:v.size for k,v in imgs.items()})
hw=wt(['handL','handR','fingL','fingR']);tri=(hw[ix]>.5).all(1);print('hand tris',tri.sum(),'y',pos[hw>.5][:,1].min(),pos[hw>.5][:,1].max(),'x',np.abs(pos[hw>.5][:,0]).min(),np.abs(pos[hw>.5][:,0]).max())
c.save('col.png')
def mask(tr,size):
    m=Image.new('L',size,0);dr=ImageDraw.Draw(m)
    for t in ix[tr]:dr.polygon([tuple(uv[k]*size) for k in t],fill=255,outline=255)
    return m
mask(tri,c.size).save('mask.png')
# 手袋の黒を はだの色に。そで口の白は残す。かげの つき方は 元の絵から 少しもらう
from PIL import ImageFilter
col=np.array(c).astype(float);L=col@[.3,.59,.11]
face=np.array(c.crop((150,700,330,880))).reshape(-1,3).astype(float);fl=face@[.3,.59,.11];skin=np.median(face[fl>110],0);print('skin',skin)
m=np.array(mask(tri,c.size).filter(ImageFilter.MaxFilter(5)))>0
m&=L<90
med=np.median(L[m]);k=np.clip(1+(L-med)/90,.78,1.18)[...,None]
rng=np.random.default_rng(1);noise=np.array(Image.fromarray((rng.random((256,256))*255).astype(np.uint8)).resize(c.size,Image.BICUBIC)).astype(float)/255-.5
out=np.where(m[...,None],np.clip(skin*k+noise[...,None]*10,0,255),col)
Image.fromarray(out.astype(np.uint8)).save('/home/user/ashi-koshi/tools/ojisan_color.jpg',quality=90)
o=imgs['t_orm'];oa=np.array(o).astype(float);ms=np.array(Image.fromarray((m*255).astype(np.uint8)).resize(o.size))>100
fo=np.array(o.crop((75,350,165,440))).reshape(-1,3).astype(float);val=np.median(fo,0);print('orm face',val,'glove',np.median(oa[ms],0))
oa[ms]=val;Image.fromarray(oa.astype(np.uint8)).save('/home/user/ashi-koshi/tools/ojisan_orm.jpg',quality=90)
