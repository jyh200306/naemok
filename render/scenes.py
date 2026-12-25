import bpy, math, sys, random
from mathutils import Vector
which, W, H, S = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); OUT = sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def hexc(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def mat(name,col,rough=.45,metal=0,emit=0,coat=0,trans=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=hexc(col); b.inputs['Emission Strength'].default_value=emit
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    if trans: b.inputs['Transmission Weight'].default_value=trans
    return m
def fin(o,m,bev=0,seg=5,parent=None,smooth=True):
    o.data.materials.append(m)
    if bev:
        x=o.modifiers.new('b','BEVEL'); x.width=bev; x.segments=seg; x.limit_method='ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
        w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True
    if parent: o.parent=parent
    return o
def box(m,size,loc,bev=.02,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return fin(o,m,bev,parent=parent)
def cyl(m,r,d,loc,bev=.01,rot=(0,0,0),parent=None,v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,location=loc,rotation=rot,vertices=v); return fin(bpy.context.object,m,bev,parent=parent)
def plate(m,w,h,t,r,loc=(0,0,0),rot=(0,0,0),parent=None,bev=.012,hole=None):  # rounded card, thickness along z
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=t/2; cu.bevel_depth=bev; cu.bevel_resolution=4
    def loop(pts):
        s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,q in zip(s.points,pts): p.co=(*q,0,1)
    pts=[]
    for cx,cy,a in [(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]:
        for i in range(17): t2=math.radians(a+90*i/16); pts.append((cx+r*math.cos(t2),cy+r*math.sin(t2)))
    loop(pts)
    if hole:
        hx,hy,hw,hh=hole; q=[]; rr=min(hw,hh)/2
        for cx,cy,a in [(hx+hw/2-rr,hy+hh/2-rr,0),(hx-hw/2+rr,hy+hh/2-rr,90),(hx-hw/2+rr,hy-hh/2+rr,180),(hx+hw/2-rr,hy-hh/2+rr,270)]:
            for i in range(13): t2=math.radians(a+90*i/12); q.append((cx+rr*math.cos(t2),cy+rr*math.sin(t2)))
        loop(q[::-1])
    o=bpy.data.objects.new('plate',cu); sc.collection.objects.link(o); o.data.materials.append(m); o.location=loc; o.rotation_euler=rot
    if parent: o.parent=parent
    return o
def empty(loc=(0,0,0),rot=(0,0,0),scale=1):
    o=bpy.data.objects.new('e',None); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(scale,)*3; return o
def tube(m,pts,r,parent=None,flat=None):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; s=cu.splines.new('NURBS'); s.points.add(len(pts)-1); s.order_u=4; s.use_endpoint_u=True
    for p,q in zip(s.points,pts): p.co=(*q,1)
    cu.resolution_u=24
    if flat: cu.extrude=flat; cu.bevel_depth=r; cu.bevel_resolution=2
    else: cu.bevel_depth=r; cu.bevel_resolution=8
    o=bpy.data.objects.new('t',cu); sc.collection.objects.link(o); o.data.materials.append(m)
    if parent: o.parent=parent
    return o
def cyc(col,back=6,rough=.75):
    pr=[(-14,0),(back-2,0)]+[(back-2+2*math.sin(math.radians(a)),2-2*math.cos(math.radians(a))) for a in range(6,90,6)]+[(back,2),(back,16)]
    vs=[];fs=[]
    for i,(y,z) in enumerate(pr): vs+=[(-24,y,z),(24,y,z)]; 
    for i in range(len(pr)-1): fs.append((2*i,2*i+1,2*i+3,2*i+2))
    me=bpy.data.meshes.new('cyc'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('cyc',me); sc.collection.objects.link(o); me.materials.append(mat('cyc',col,rough))
    for p in me.polygons: p.use_smooth=True
def area(loc,to,size,power,col='#ffffff',sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=hexc(col)[:3]
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def cam(loc,to,lens,fs=None,focus=None,sy=0):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); c.lens=lens; c.shift_y=sy; o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.camera=o
    if fs: c.dof.use_dof=True; c.dof.aperture_fstop=fs; c.dof.focus_distance=(Vector(focus or to)-Vector(loc)).length
def world(col,s):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=hexc(col); b.inputs[1].default_value=s

brass=mat('brass','#d9a441',.22,1); steel=mat('steel','#c9ced6',.2,1); cobalt=mat('cobalt','#0a5be0',.35,coat=.6); white=mat('white','#f6f6f4',.5); ink=mat('ink','#15181c',.4,coat=.3)
yellow=mat('yellow','#ffd21f',.4,coat=.4); coral=mat('coral','#ff6a4d',.45,coat=.3); glass=mat('glass','#26364a',.08,coat=1); warm=mat('warm','#ffd48a',.4,emit=2.2); concrete=mat('conc','#e9e6e0',.7); brick=mat('brick','#c9603f',.8)

def key(m,loc,rot,s=1,tag=None):  # stands along +z, bow on top
    e=empty(loc,rot,s)
    bpy.ops.mesh.primitive_torus_add(major_radius=.42,minor_radius=.11,major_segments=96,minor_segments=24,location=(0,0,2.35),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(1,1,.75); fin(o,m,parent=e)
    cyl(m,.11,1.75,(0,0,1.05),.02,parent=e); cyl(m,.17,.1,(0,0,1.84),.03,parent=e); cyl(m,.15,.07,(0,0,1.68),.025,parent=e)
    box(m,(.42,.11,.2),(.24,0,.42),.02,parent=e); box(m,(.3,.11,.16),(.18,0,.7),.02,parent=e); box(m,(.12,.11,.1),(.4,0,.28),.015,parent=e)
    return e
def coin(m,loc,rot=(0,0,0),r=.36,t=.075):
    e=empty(loc,rot); cyl(m,r,t,(0,0,0),.014,parent=e); 
    for z in (t/2,-t/2):
        bpy.ops.mesh.primitive_torus_add(major_radius=r*.86,minor_radius=.014,major_segments=96,minor_segments=10,location=(0,0,z)); fin(bpy.context.object,m,parent=e)
    box(m,(r*.62,r*.16,.02),(0,r*.16,t/2),.006,parent=e); box(m,(r*.62,r*.16,.02),(0,-r*.16,t/2),.006,parent=e)
    return e
def stack(m,x,y,n,seed=1):
    random.seed(seed)
    for i in range(n): coin(m,(x+random.uniform(-.025,.025),y+random.uniform(-.025,.025),.04+i*.078),(0,0,random.uniform(0,6)))
def card(m,stripe,loc,rot,s=1):  # transit card in xy plane
    e=empty(loc,rot,s); plate(m,2.14,1.35,.03,.13,parent=e)
    plate(brass,.3,.24,.012,.05,(-.68,.12,.028),parent=e,bev=.004)
    for i in range(3):
        a=[( .55+(.16+.12*i)*math.cos(t),.12+(.16+.12*i)*math.sin(t),.032) for t in [math.radians(x) for x in range(-45,46,10)]]; tube(stripe,a,.018,parent=e)
    plate(stripe,.7,.06,.008,.03,(-.5,-.42,.03),parent=e,bev=.002); return e
def building(loc,rot,s=1,floors=4,cols=3,body=None):
    e=empty(loc,rot,s); body=body or white; w=cols*.62+.3; h=floors*.72+.35; d=1.5
    box(body,(w,d,h),(0,0,h/2+.08),.035,parent=e); box(concrete,(w+.5,d+.5,.1),(0,0,.05),.03,parent=e); box(ink,(w+.06,d+.06,.09),(0,0,h+.11),.02,parent=e)
    random.seed(7)
    for f in range(floors):
        for c in range(cols):
            x=-w/2+.46+c*.62; z=.5+f*.72
            if f==0 and c==1: box(cobalt,(.36,.05,.6),(x,-d/2,.38),.012,parent=e); cyl(brass,.022,.05,(x+.12,-d/2-.04,.38),.004,(math.pi/2,0,0),e); box(yellow,(.6,.3,.05),(x,-d/2-.15,.76),.015,parent=e); continue
            lit=(f,c) in [(2,2),(1,0),(3,1)]
            box(ink,(.42,.05,.44),(x,-d/2,z),.01,parent=e); box(warm if lit else glass,(.36,.05,.38),(x,-d/2-.012,z),.004,parent=e); box(ink,(.018,.06,.38),(x,-d/2-.014,z),.002,parent=e)
            box(concrete,(.5,.12,.04),(x,-d/2-.05,z-.25),.01,parent=e)
        for c in range(2):
            y=-d/2+.45+c*.62; z=.5+f*.72; box(glass,(.05,.34,.38),(w/2,y,z),.005,parent=e); box(glass,(.05,.34,.38),(-w/2,y,z),.005,parent=e)
    cyl(steel,.14,.26,(-w*.27,.2,h+.28),.02,parent=e); box(concrete,(.5,.5,.3),(w*.22,.2,h+.28),.02,parent=e)
    return e
def tree(x,y,s=1):
    g=mat('leaf','#3f8f62',.8); cyl(mat('trunk','#7b573c',.8),.05*s,.5*s,(x,y,.25*s))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=.36*s,location=(x,y,.78*s)); fin(bpy.context.object,g)

if which=='hero':
    cyc('#e9eff5',7); world('#f1f6fb',.75)
    building((2.35,.8,0),(0,0,math.radians(-24)),1.12); building((4.75,2.5,0),(0,0,math.radians(-24)),1.0,3,2,brick)
    tree(.62,.35,1.0); tree(4.55,-.1,.85)
    key(brass,(1.0,-1.25,-.06),(math.radians(-7),math.radians(13),math.radians(-14)),.86)
    card(cobalt,white,(3.35,-1.55,.53),(math.radians(68),0,math.radians(-20)),.82)
    stack(brass,2.1,-1.75,4,3); stack(brass,2.75,-2.15,2,5); coin(brass,(1.75,-2.45,.05),(0,0,.4))
    area((-5,-4,7),(2,0,1),2.2,950,'#fff0dc'); area((7,-6,5),(2,0,1),6,260,'#dfeaff'); area((2,5,8),(2.5,1,1),4,260)
    cam((.55,-11.2,3.0),(.62,0,1.62),44,4.5,(2,-.9,1))
elif which=='home':
    cyc('#bfe0fb',4); world('#eef5fb',.5)
    building((-.75,1.0,0),(0,0,math.radians(-22)),.98,3,3); building((1.5,2.1,0),(0,0,math.radians(-22)),.86,3,2,brick); tree(1.05,.35,.9); tree(-2.35,.6,.8)
    key(brass,(1.75,-1.35,.13),(math.radians(-90),0,math.radians(64)),.92)
    area((-4,-4,6),(0,0,0),1.6,620,'#fff1df'); area((5,-3,4),(0,0,0),5,170); cam((.1,-9.6,4.5),(.1,.6,1.05),50,5.6,(0,-.6,.5),-.105)
elif which=='job':
    cyc('#ffc9c4',4); world('#fff3f1',.5)
    e=empty((.1,0,1.25),(math.radians(82),0,math.radians(-14))); plate(white,1.55,2.15,.07,.16,parent=e,hole=(0,.9,.36,.1)); plate(cobalt,1.55,.5,.012,.02,(0,.42,.045),parent=e,bev=.003)
    cyl(coral,.3,.03,(0,.06,.07),.008,parent=e); cyl(white,.12,.03,(0,.13,.09),.008,parent=e); plate(white,.36,.17,.02,.08,(0,-.08,.088),parent=e,bev=.004)
    plate(ink,.8,.09,.01,.04,(0,-.45,.045),parent=e,bev=.002); plate(mat('gr','#aeb6bf',.6),.55,.06,.01,.03,(0,-.63,.045),parent=e,bev=.002); plate(mat('gr2','#aeb6bf',.6),.95,.06,.01,.03,(0,-.8,.045),parent=e,bev=.002)
    tube(cobalt,[(.02,.13,2.15),(-.25,.25,2.55),(-1.1,.7,2.5),(-1.9,.6,1.4),(-1.8,.1,.3),(-1.2,-.3,.12),(-.3,-.75,.12),(.8,-1.0,.12),(1.7,-.6,.12),(2.0,.3,.2),(1.5,1.0,1.2),(.7,.7,2.4),(.12,.13,2.15)],.012,flat=.085)
    box(steel,(.16,.08,.3),(.08,.13,2.17),.025); 
    e=empty((1.95,-1.35,0),(0,0,math.radians(-24))); box(ink,(1.15,.42,.8),(0,0,.42),.09,parent=e); tube(ink,[(-.22,0,.8),(-.22,0,1.05),(.22,0,1.05),(.22,0,.8)],.04,parent=e); box(brass,(.17,.06,.12),(0,-.21,.5),.02,parent=e); box(mat('i2','#23282e',.5),(1.17,.44,.05),(0,0,.5),.01,parent=e)
    area((-4,-4,5.5),(0,0,1),1.8,560,'#fff3e8'); area((5,-3,3),(0,0,1),5,150); cam((.25,-8.4,3.0),(.12,0,1.18),50,5.6,(0,0,1.2),-.12)
elif which=='career':
    cyc('#bdebd3',4); world('#f0faf5',.5)
    e=empty((-.35,.3,0),(0,0,math.radians(16))); al=mat('al','#d5d9de',.32,1)
    plate(al,3.0,2.0,.07,.12,(0,0,.07),parent=e); plate(mat('kb','#22262b',.6),2.5,.95,.01,.05,(0,.3,.115),parent=e,bev=.002); plate(mat('tp','#c3c8ce',.35,1),1.0,.62,.006,.05,(0,-.6,.116),parent=e,bev=.002)
    for r in range(5):
        for c in range(12): plate(mat('k','#343a41',.5) if r+c==0 else bpy.data.materials['k'],.17,.145,.012,.025,(-1.13+c*.205,.66-r*.18,.13),parent=e,bev=.004)
    s=empty((0,1.0,.1),(math.radians(76),0,0)); s.parent=e; plate(al,3.0,2.0,.04,.12,(0,1.0,0),parent=s); plate(ink,2.9,1.9,.01,.08,(0,1.0,.03),parent=s,bev=.002); plate(mat('scr','#eaf2ff',.4,emit=.55),2.76,1.74,.006,.05,(0,1.0,.04),parent=s,bev=.001)
    se=lambda n,c,k=.6: mat(n,c,.4,emit=k)
    plate(se('s1','#0a5be0'),.8,1.2,.004,.06,(-.85,1.05,.05),parent=s,bev=.001)
    for i,wd in enumerate([1.2,1.45,.9]): plate(se('s2%d'%i,'#9db4d6'),wd,.11,.004,.05,(-.25+wd/2,1.5-i*.27,.05),parent=s,bev=.001)
    plate(se('s3','#ffd21f'),.62,.24,.004,.11,(.06,.55,.05),parent=s,bev=.001)
    b=empty((2.15,-.75,0),(0,0,math.radians(-14))); box(coral,(1.05,1.45,.13),(0,0,.07),.03,parent=b); box(white,(1.0,1.4,.09),(.03,0,.07),.01,parent=b); plate(white,.55,.2,.006,.03,(0,.35,.137),parent=b,bev=.002)
    p=empty((2.2,-.85,.21),(0,math.radians(90),math.radians(38))); cyl(yellow,.055,1.15,(0,0,0),.006,parent=p,v=6); bpy.ops.mesh.primitive_cone_add(radius1=.055,radius2=.008,depth=.16,location=(0,0,.655)); fin(bpy.context.object,mat('wd','#eac79b',.7),parent=p); cyl(coral,.056,.1,(0,0,-.62),.01,parent=p)
    m=empty((-2.35,-.55,0)); cyl(white,.36,.66,(0,0,.34),.05,parent=m); cyl(mat('cof','#3b2316',.25),.31,.02,(0,0,.665),.003,parent=m); bpy.ops.mesh.primitive_torus_add(major_radius=.2,minor_radius=.05,location=(-.38,0,.34),rotation=(math.pi/2,0,0)); fin(bpy.context.object,white,parent=m)
    area((-4,-4,5.5),(0,0,.5),1.8,560,'#fff5e8'); area((5,-3,3.5),(0,0,1),5,160); cam((.1,-8.2,4.2),(.0,.35,.85),50,5.6,(0,0,.5),-.13)
elif which=='money':
    cyc('#d6c9fb',4); world('#f6f3fd',.5)
    card(cobalt,white,(-.55,.55,1.02),(math.radians(74),0,math.radians(16)),1.3)
    stack(brass,1.45,.35,9,2); stack(brass,1.05,-.45,5,4); stack(brass,1.95,-.4,3,6); coin(brass,(-.3,-.95,.4),(math.radians(80),0,math.radians(-22))); coin(brass,(.35,-1.15,.05),(0,0,.5))
    area((-4,-4,5.5),(0,0,1),1.7,560,'#fff1df'); area((5,-3,3),(0,0,1),5,150); cam((.2,-8.0,3.1),(.3,0,.8),50,5.6,(0,0,.6),-.13)
sc.render.engine='CYCLES'; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.04; sc.cycles.max_bounces=6
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.6 if which=='hero' else .95
sc.render.image_settings.file_format='PNG'; sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
