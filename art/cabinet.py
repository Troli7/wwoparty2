"""Run: blender --background --factory-startup --python art/cabinet.py"""
import bpy, bmesh, os, math
from math import sin, cos, pi, tau
from mathutils import Vector as V, Euler

assert bpy.app.background, "Run this generator in an isolated background process."
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(ROOT, 'public','models')
os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
studio = bpy.context.scene
studio.name="WWO · Cabinet"
materials = {}
def color(name, hex, metal=0, glow=0):
    m=bpy.data.materials.new('WWO | '+name)
    m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    rgb=tuple(((hex>>k & 255)/255)**2.2 for k in (16,8,0))+(1,)
    p.inputs['Base Color'].default_value=rgb
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=.36 if metal else .6
    if glow:
        p.inputs['Emission Color'].default_value=rgb
        p.inputs['Emission Strength'].default_value=glow
    materials[name]=m
    return name
gold=color('Burnished brass',0xe99931,.32)
light=color('Champagne',0xffda73,.25)
dark=color('Patina',0x783c23,.28)
red=color('Crimson velvet',0xb91940)
plum=color('Burgundy',0x62102d)
ink=color('Obsidian',0x121221,.22)
steel=color('Steel blue',0x384359,.38)
wood=color('Rosewood',0x753120)
pale=color('Ivory',0xffedb5)
gem=color('Ice glass',0x39e9ff,.12,2.1)
eye=color('Amber flame',0xff7d22,.05,3)
fold=color('Midnight silk',0x2d2447)
void=color('Void',0x05040b)
# Geometry is designed in Blender coordinates, looking toward -Y.
verts=[]; faces=[]; mats=[]
def shape(c, v, f):
    start=len(verts)
    verts.extend(v)
    faces.extend(tuple(i+start for i in face) for face in f)
    mats.extend([c]*len(f))
def loft(c,rings,cap=True):
    n=len(rings[0]); end=n*(len(rings)-1)
    f=[(j+i,j+(i+1)%n,j+n+(i+1)%n,j+n+i) for j in range(0,end,n) for i in range(n)]
    if cap:f.extend([tuple(reversed(range(n))),tuple(range(end,end+n))])
    shape(c,[p for row in rings for p in row],f)
def box(c,x,y,z,w,d,h,tilt=(0,0,0),b=.015):
    r=Euler(tilt).to_matrix(); a=w/2; e=d/2; l=h/2
    b=min(b,a*.7,e*.7,l*.7)
    rows=[]
    for t,k in [(-l,b),(-l+b,0),(l-b,0),(l,b)]:
        rows.append([V((x,y,z))+r@V((u*(1-k/a),v*(1-k/e),t)) for u,v in [(-a+b,-e),(a-b,-e),(a,-e+b),(a,e-b),(a-b,e),(-a+b,e),(-a,e-b),(-a,-e+b)]])
    loft(c,rows)
def lathe(c,x,y,z,profile,n=12,rot=(0,0,0),scale=(1,1)):
    r=Euler(rot).to_matrix()
    loft(c,[[V((x,y,z))+r@V((rad*cos(tau*i/n)*scale[0],rad*sin(tau*i/n)*scale[1],h)) for i in range(n)] for h,rad in profile])
def rod(c,a,b,r,r2=None,n=8):
    a=V(a); b=V(b); axis=(b-a).normalized()
    u=axis.orthogonal().normalized(); v=axis.cross(u)
    loft(c,[[o+w*(u*cos(tau*i/n)+v*sin(tau*i/n)) for i in range(n)] for o,w in [(a,r),(b,r if r2 is None else r2)]])
def orb(c,x,y,z,r,scale=(1,1,1)):
    lathe(c,x,y,z,[(r*scale[2]*sin(i*pi/6),r*max(.04,cos(i*pi/6))) for i in range(-3,4)],8,scale=scale)
def finish(name,offset):
    mesh=bpy.data.meshes.new('WWO · '+name)
    mesh.from_pydata(verts,[],faces)
    keys=list(dict.fromkeys(mats))
    for k in keys:mesh.materials.append(materials[k])
    for p,k in zip(mesh.polygons,mats):p.material_index=keys.index(k)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()
    obj=bpy.data.objects.new('WWO · '+name,mesh); studio.collection.objects.link(obj)
    obj.location.x=offset
    verts.clear();faces.clear();mats.clear()
    return obj

# Velvet throne, stepped gold rails, diamond buttoning and crown.
for a in (-1,1):
    for b in (-1,1):
        lathe(dark,a*.39,b*.33,0,[(0,.069),(.05,.074),(.15,.038),(.39,.062),(.48,.085)],8)
        lathe(light,a*.39,b*.33,0,[(.04,.075),(.065,.078),(.095,.049)],8)
    box(gold,a*.414,.32,1.02,.083,.086,1.14,(0,-a*.03,0))
    orb(light,a*.399,.32,1.61,.079)
    box(gold,a*.444,-.05,.80,.107,.74,.075)
    rod(gold,(a*.443,-.289,.46),(a*.443,-.32,.81),.036,.051)
    orb(light,a*.443,-.372,.804,.062)
box(dark,0,0,.443,.965,.846,.105)
box(light,0,0,.476,.97,.855,.038)
box(red,0,-.013,.544,.89,.77,.13,b=.058)
box(gold,0,.33,1.05,.818,.125,.997,b=.056)
box(red,0,.252,1.05,.718,.11,.909,b=.05)
for i in range(-2,3):
    for j in range(-2,3):
        if (i+j)%2==0:orb(light,i*.132,.188,1.06+j*.164,.022)
for i in range(-2,3):
    h=.17 if i==0 else .109 if abs(i)==2 else .072
    lathe(gold,i*.143,.322,1.505,[(0,.113),(h,.019)],5)
    orb(light,i*.143,.322,1.505+h,.031)
box(light,0,.218,1.52,.144,.065,.144,(0,pi/4,0))
box(plum,0,.178,1.52,.091,.027,.091,(0,pi/4,0))
finish("throne",-3.0)

# Gramophone with fluted double-walled petal horn and winding handle.
for z,w,h,c in [(.065,1.19,.126,dark),(.145,1.128,.045,light),(.288,1.06,.265,wood),(.428,1.16,.045,gold),(.485,1.205,.07,dark)]:
    box(c,0,0,z,w,w*.81,h)
for a in (-1,1):
    for b in (-1,1):box(gold,a*.491,b*.388,.29,.098,.104,.262)
box(gold,0,-.434,.282,.37,.025,.119)
box(ink,0,-.457,.285,.255,.029,.056)
lathe(ink,-.085,-.016,.516,[(0,.404),(.032,.404)],32)
lathe(gold,-.085,-.016,.546,[(0,.118),(.014,.118)],16)
rod(light,(-.085,-.016,.55),(-.085,-.016,.606),.022)
rod(gold,(.52,0,.278),(.71,0,.278),.03)
rod(gold,(.71,0,.278),(.71,-.214,.202),.026)
rod(ink,(.69,-.214,.202),(.886,-.214,.202),.043)
pts=[(.31,.353,.516),(.31,.353,.806),(.246,.415,1.01),(.052,.396,1.134),(-.092,.296,1.143)]
for a,b in zip(pts,pts[1:]):rod(gold,a,b,.079,.084,12);orb(light,*b,.081)
rod(light,(.315,.331,.651),(.16,-.176,.609),.02)
rod(gold,(.16,-.176,.609),(.16,-.176,.556),.044)
axis=V((-.21,-.74,.64)).normalized();u=V((1,-.284,0)).normalized();v=axis.cross(u).normalized()
def horn(i,j,inside):
    a=tau*i/32
    d,r=[(0,.085),(.22,.122),(.44,.248),(.59,.463),(.682,.634),(.72,.68)][j]
    f=1-.063*(i%2)*(j/5)**2
    return V(pts[-1])+d*axis+(r*f-.021*inside)*(u*cos(a)+v*sin(a))
for i in range(32):
    for j in range(5):
        for k in (0,1):
            c=light if j==4 else (dark if j<2 and k else gold if (i+k)%2 else light)
            shape(c,[horn(i,j,k),horn(i+1,j,k),horn(i+1,j+1,k),horn(i,j+1,k)],[(0,1,2,3) if k==0 else (3,2,1,0)])
    rod(light,horn(i,5,0),horn(i+1,5,0),.021,n=6)
rod(ink,pts[-1],V(pts[-1])+axis*.077,.08)
finish("gramophone",-1.45)

# Hooded magistrate, gold stole, layered cowl, hidden face.
lathe(fold,0,0,0,[(0,.62),(.19,.62),(.67,.79),(.91,.67),(1.05,.34)],12,scale=(1,.66))
for a in (-1,1):
    rod(ink,(a*.52,.015,.852),(a*.815,-.24,.242),.298,.229,10)
    rod(gold,(a*.788,-.214,.289),(a*.816,-.24,.221),.238,.243,10)
    orb(ink,a*.805,-.283,.166,.172)
    rod(plum,(a*.55,-.26,.928),(a*.25,-.441,.022),.111,.128)
    rod(light,(a*.49,-.359,.924),(a*.16,-.489,.021),.025,.032)
    for i in range(5):orb(gold,a*(.088+i*.078),-.537+i*.023,.601+.024*i**1.55,.041)
lathe(ink,0,0,.817,[(0,.592),(.251,.63),(.651,.576),(.87,.421),(1.117,.067),(1.125,.022)],10)
lathe(fold,0,0,.9,[(0,.635),(.32,.649),(.65,.548),(.8,.456),(1.044,.098)],10,scale=(1.03,1))
orb(void,0,-.409,1.278,.534,(.90,.529,.946))
arc=[(-.465,-.51,1.002),(-.467,-.573,1.357),(-.319,-.578,1.589),(0,-.565,1.785),(.319,-.578,1.589),(.467,-.573,1.357),(.465,-.51,1.002)]
for a,b in zip(arc,arc[1:]):
    rod(ink,a,b,.084,.085)
    rod(gold,V(a)+V((0,-.084,0)),V(b)+V((0,-.084,0)),.023)
for a in (-1,1):
    box(eye,a*.178,-.678,1.321,.187,.041,.045,(0,-a*.245,0))
    rod(gold,(a*.47,-.542,1.01),(0,-.645,.759),.039,.044)
box(light,0,-.652,.759,.186,.06,.186,(0,pi/4,0))
box(plum,0,-.69,.759,.101,.039,.101,(0,pi/4,0))
finish("judge",.5)
# Gavel head aligned with vertical strike, handle extends left.
rod(wood,(-.641,0,.25),(.411,0,.25),.061,.043,12)
for x in [-.63,-.377,.243]:rod(gold,(x,0,.25),(x+.035,0,.25),.069)
lathe(wood,.422,0,0,[(0,.169),(.041,.183),(.138,.146),(.25,.136),(.359,.146),(.464,.183),(.5,.169)])
for z in [.047,.398]:
    lathe(gold,.422,0,z,[(0,.181),(.021,.187),(.051,.171)])
lathe(light,.422,0,.211,[(0,.155),(.077,.155)])
finish("gavel",2.32)

# Crossbow. +Y becomes -Z in glTF.
box(wood,0,0,.187,.165,1.445,.157,b=.031)
box(steel,0,.152,.27,.15,1.142,.038)
box(ink,0,-.582,.192,.197,.297,.213,b=.04)
box(gold,0,.488,.218,.36,.225,.134)
for a in (-1,1):
    pts=[(.102,.53,.213),(.387,.595,.219),(.641,.516,.203),(.921,.273,.173),(.967,.173,.162)]
    for i,(l,r) in enumerate(zip(pts,pts[1:])):
        p=(a*l[0],*l[1:]);q=(a*r[0],*r[1:])
        rod(steel,p,q,.084-i*.013,.07-i*.013)
        rod(gold,V(p)+V((0,0,.061-i*.009)),V(q)+V((0,0,.052-i*.009)),.018)
        orb(light,*q,.051-i*.004)
    rod(pale,(a*.966,.17,.184),(0,-.337,.284),.008)
    rod(gold,(a*.076,-.484,.315),(a*.076,-.484,.394),.021)
    orb(gem,a*.076,-.484,.397,.014)
    for i in range(4):box(gold,a*.079,-.114+i*.124,.206,.035,.037,.155)
rod(wood,(0,-.264,.307),(0,.818,.307),.024)
rod(gem,(0,.716,.307),(0,.963,.307),.051,.002,5)
box(gem,0,-.526,.306,.05,.109,.032)
for i in range(3):box(gold,0,-.621+i*.06,.299,.168,.02,.025)
finish("crossbow",4.0)

objects=list(studio.objects)
layer=studio.view_layers[0]
layer.update()
for obj in objects:
    for other in objects:other.select_set(other==obj,view_layer=layer)
    layer.objects.active=obj
    old_x=obj.location.x
    obj.location.x=0;layer.update()
    name=obj.name.split(' · ')[1].split('.')[0]
    dest=os.path.join(out,name+'.glb')
    result=bpy.ops.export_scene.gltf(filepath=dest,use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False,check_existing=False)
    assert os.path.isfile(dest), (name,result)
    print(name,len(obj.data.polygons),os.path.getsize(dest))
    obj.location.x=old_x
layer.update()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','WWO-Cabinet.blend'),compress=True,check_existing=False)
print('Saved cabinet',studio.name)

