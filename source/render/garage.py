"""Models a two-car garage and renders the pictures the site uses.
Units are feet. The door plane is y=0, the room runs to y=22.
Run: python garage.py <shot> <out.png> [scale] [samples]   (needs: pip install bpy)"""
import bpy, math, random, sys
from mathutils import Vector
R=random.Random(7)
S=bpy.context.scene

# ---------- materials ----------
M={}
def mat(name,col,rough=.5,metal=0,noise=None,emit=0,coat=0,alpha=1):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True
    n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    c=(*col,1); b.inputs['Base Color'].default_value=c
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    if noise:                       # (scale, colour swing, bump, stretch)
        sc,sw,bu,st=noise
        tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st
        nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=sc; nz.inputs['Detail'].default_value=8
        l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],nz.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7
        r.color_ramp.elements[0].color=(*[max(0,x*(1-sw)) for x in col],1); r.color_ramp.elements[1].color=(*[min(1,x*(1+sw)) for x in col],1)
        l.new(nz.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
        if bu:
            bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bu; bp.inputs['Distance'].default_value=.02
            l.new(nz.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    M[name]=m; return m
def lib():
    mat('galv',(.62,.64,.66),.34,.95,(9,.16,0,(1,1,1)))
    mat('spring',(.19,.195,.205),.36,.9,(30,.25,0,(1,1,1)))
    mat('springnew',(.5,.52,.54),.3,.95)
    mat('dark',(.03,.032,.036),.45); mat('rubber',(.015,.015,.016),.8)
    mat('steelw',(.78,.79,.78),.5,0,(60,.03,.1,(1,1,1))); mat('foam',(.86,.8,.6),.95,0,(40,.08,.6,(1,1,1)))
    mat('red',(.72,.02,.02),.35,0,coat=.4); mat('redrope',(.6,.03,.03),.8)
    mat('wall',(.74,.73,.70),.9,0,(3,.02,.05,(1,1,1))); mat('ceil',(.8,.8,.78),.95)
    mat('floor',(.34,.33,.315),.36,0,(5,.10,.06,(1,1,1)))
    mat('ply',(.55,.36,.19),.6,0,(3,.3,.1,(1,1,14))); mat('wood',(.50,.32,.17),.55,0,(4,.28,.1,(1,12,1)))
    mat('white',(.82,.82,.80),.4); mat('grey',(.2,.21,.22),.5); mat('silver',(.75,.76,.78),.25,.9)
    mat('blue',(.03,.16,.62),.35); mat('tote',(.10,.12,.15),.45); mat('yellow',(.85,.55,.03),.4)
    mat('green',(.03,.9,.2),.3,0,None,14); mat('ledr',(1,.05,.02),.3,0,None,14); mat('ledoff',(.1,.02,.02),.3)
    mat('lamp',(1,.93,.82),.3,0,None,9); mat('card',(.52,.36,.21),.85,0,(6,.1,0,(1,1,1)))
    mat('drive',(.75,.74,.70),.9,0,None,.55); mat('day',(.70,.82,.95),.9,0,None,1.1)
    mat('chrome',(.85,.85,.86),.12,1); mat('black',(.01,.01,.01),.3,coat=.3); mat('nylon',(.86,.86,.84),.4)
PART={}
def reg(o,part):
    if part: PART.setdefault(part,[]).append(o)
    return o
# ---------- shapes ----------
def link(o): S.collection.objects.link(o); return o
def box(c,s,m,bev=.012,part=None,rot=None):
    x,y,z=[v/2 for v in s]
    me=bpy.data.meshes.new('b'); V=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)]
    me.from_pydata(V,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); me.update()
    o=link(bpy.data.objects.new('b',me)); o.location=c
    if rot: o.rotation_euler=rot
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=min(bev,min(s)*.4); b.segments=2
    me.materials.append(M[m]); return reg(o,part)
def tube(pts,r,m,part=None,cyc=False,res=5,caps=True):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=caps
    sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1); sp.use_cyclic_u=cyc; sp.use_smooth=True
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    o=link(bpy.data.objects.new('t',cu)); cu.materials.append(M[m]); return reg(o,part)
def cyl(a,b,r,m,part=None,seg=28,bev=.008):
    a,b=Vector(a),Vector(b); d=b-a; L=d.length
    me=bpy.data.meshes.new('c'); V=[];F=[]
    for z in(-L/2,L/2):
        for i in range(seg): t=2*math.pi*i/seg; V.append((r*math.cos(t),r*math.sin(t),z))
    for i in range(seg): j=(i+1)%seg; F.append((i,j,seg+j,seg+i))
    F+= [tuple(range(seg))[::-1],tuple(range(seg,2*seg))]
    me.from_pydata(V,[],F); me.update()
    for p in me.polygons: p.use_smooth=len(p.vertices)==4
    o=link(bpy.data.objects.new('c',me)); o.location=(a+b)/2; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')
    if bev:
        bb=o.modifiers.new('b','BEVEL'); bb.width=min(bev,r*.4,L*.3); bb.segments=2; bb.limit_method='ANGLE'
    me.materials.append(M[m]); return reg(o,part)
def coil(x0,x1,y,z,rad,wire,m,part,stretch=1.0,per=22):
    n=max(1,(abs(x1-x0))/(wire*2*1.03*stretch)); N=int(n*per); pts=[]
    for i in range(N+1):
        t=i/N; a=2*math.pi*n*t; pts.append((x0+(x1-x0)*t,y+rad*math.cos(a),z+rad*math.sin(a)))
    return tube(pts,wire,m,part,res=3)
# ---------- door hardware ----------
Z=7.92; Y=.62
def torsion(broken=False,part='spring'):
    cyl((-8.75,Y,Z),(8.75,Y,Z),.045,'galv','shaft')
    box((0,.34,Z),(.5,.06,.95),'galv',part='shaft'); box((0,.5,Z),(.42,.3,.05),'galv',part='shaft')
    for s in(-1,1):
        a,b=.30*s,3.35*s
        if broken and s==-1:
            coil(a,1.55*s,Y,Z,.135,.019,'spring',part); coil(1.78*s,b-.1*s,Y,Z,.135,.019,'spring',part)
        else: coil(a,b,Y,Z,.135,.019,'spring',part)
        for x,c in((a-.1*s,'galv'),(b+(.0 if not(broken and s==-1) else -.1)*s,'galv')):
            cyl((x,Y,Z),(x+.14*s,Y,Z),.158,c,part); 
        cyl((b+.14*s,Y,Z),(b+.32*s,Y,Z),.1,'red' if s==1 else 'dark',part)
        for k in range(4):
            t=k*math.pi/2+.5; cyl((b+.23*s,Y,Z),(b+.23*s,Y+.13*math.cos(t),Z+.13*math.sin(t)),.018,'galv',part)
        box((8.62*s,.36,Z-.02),(.05,.62,.7),'galv',part='shaft'); box((8.62*s,.09,Z-.05),(.3,.05,.9),'galv',part='shaft')
        for k in range(7): cyl((8.18*s+.035*k*s,Y,Z),(8.18*s+.035*k*s+.022*s,Y,Z),.185+.004*(k%2),'silver','cable')
        cyl((8.12*s,Y,Z),(8.44*s,Y,Z),.165,'silver','cable')
def cables(snapped=False):
    for s in(-1,1):
        x=8.27*s
        if snapped and s==-1:
            p=[(x,Y-.18,Z)]
            for i in range(1,60):
                t=i/59; p.append((x+.35*math.sin(t*9)*t,Y-.18+.5*t*abs(math.sin(t*6)),Z-3.4*t+.35*math.sin(t*13)*t))
            tube(p,.018,'galv','cable')
        else: tube([(x,Y-.18,Z),(x,.42,.25)],.016,'galv','cable')
def track(s,part='track'):
    x=8.34*s; r=1.2; pts=[(x,.42,.18),(x,.42,3)]; pts+=[(x,.42,6.35)]
    for i in range(1,17):
        a=i/16*math.pi/2; pts.append((x,.42+r*(1-math.cos(a)),6.35+r*math.sin(a)))
    pts+=[(x,6,7.55),(x,10.2,7.55)]
    # open channel swept from a C profile
    cu=bpy.data.curves.new('pr','CURVE'); cu.dimensions='2D'; sp=cu.splines.new('POLY')
    P=[(-.045,-.09),(.05,-.09),(.05,.09),(-.045,.09),(-.045,.075),(.035,.075),(.035,-.075),(-.045,-.075)]
    sp.points.add(len(P)-1); sp.use_cyclic_u=True
    for p,q in zip(sp.points,P): p.co=(q[0]*s,q[1],0,1)
    pr=link(bpy.data.objects.new('pr',cu)); pr.hide_render=True; pr.location=(0,0,-90)
    c2=bpy.data.curves.new('tr','CURVE'); c2.dimensions='3D'; c2.twist_mode='Z_UP'; sp=c2.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    c2.bevel_mode='OBJECT'; c2.bevel_object=pr; c2.use_fill_caps=True
    o=link(bpy.data.objects.new('tr',c2)); c2.materials.append(M['galv']); reg(o,part)
    box((8.5*s,.2,3.2),(.06,.36,6.2),'galv',part=part)
    for z in(.9,2.6,4.3,5.9): box((8.43*s,.3,z),(.16,.2,.22),'galv',part=part)
    for y in(9.9,):
        box((8.42*s,y,8.55),(.05,.13,2.0),'galv',part=part); box((8.42*s,y-.7,8.6),(.045,.09,2.3),'galv',part=part,rot=(.65,0,0))
def section(z0,tilt=0,top=False,bot=False,y=.17,h=1.75,part='door'):
    g=[]
    zc=z0+h/2
    g.append(box((0,y,zc),(16.05,.15,h-.012),'steelw',.02,part))
    for x in(-7.9,-4,0,4,7.9): g.append(box((x,y+.095,zc),(.26 if abs(x)<7 else .22,.05,h-.03),'galv',.008,part))
    for x0 in(-4,0,4,):pass
    for a,b in((-7.75,-4.2),(-3.8,-.2),(.2,3.8),(4.2,7.75)):
        g.append(box(((a+b)/2,y+.083,zc),(b-a-.12,.012,h-.32),'steelw',.006,part))
    if top or bot:
        zz=z0+h-.2 if top else z0+.25
        g.append(box((0,y+.17,zz),(15.9,.16,.05),'galv',.006,part)); g.append(box((0,y+.24,zz+.09),(15.9,.035,.22),'galv',.006,part)); g.append(box((0,y+.13,zz-.07),(15.9,.03,.2),'galv',.006,part))
    if bot: g.append(box((0,y,z0-.03),(16,.17,.09),'rubber',.03,'seal'))
    return g
def rollers():
    for s in(-1,1):
        for z in(.22,1.75,3.5,5.25,6.8):
            cyl((7.7*s,.42,z),(8.3*s,.42,z),.018,'galv','roller'); cyl((8.29*s,.42,z),(8.37*s,.42,z),.077,'nylon','roller')
            box((7.86*s,.33,z),(.24,.12,.26),'galv',part='roller')
    for z in(1.75,3.5,5.25):
        for x in(-4,0,4):
            box((x,.31,z+.1),(.22,.03,.2),'galv',part='hinge'); box((x,.31,z-.1),(.22,.03,.2),'galv',part='hinge'); cyl((x-.11,.335,z),(x+.11,.335,z),.022,'galv','hinge')
    for s in(-1,1): box((7.75*s,.31,.28),(.42,.05,.34),'red',part='cable')
def opener(ymotor=9):
    box((0,ymotor/2+.1,8.18),(.09,ymotor-1.0,.12),'galv',part='opener'); box((0,.3,8.18),(.28,.1,.34),'galv',part='opener')
    tube([(-.03,.6,8.25),(-.03,ymotor-.6,8.25)],.012,'rubber','opener'); tube([(.03,.6,8.25),(.03,ymotor-.6,8.25)],.012,'rubber','opener')
    box((0,ymotor+.05,8.1),(1.05,1.35,.62),'grey',.08,'opener'); box((0,ymotor+.05,7.79),(.86,1.1,.08),'lamp',.03,'opener')
    box((0,ymotor-.66,8.1),(.7,.03,.34),'dark',.02,'opener')
    for s in(-1,1): box((.45*s,ymotor+.1,8.95),(.12,.04,1.1),'galv',part='opener')
    box((0,1.5,8.07),(.22,.45,.12),'dark',.02,'opener'); tube([(0,1.4,8.0),(0,1.1,7.5),(0,.75,7.05),(0,.42,6.75)],.03,'galv','opener')
    tube([(0,1.62,8.0),(.01,1.63,7.3),(0,1.62,6.72)],.013,'redrope','release'); box((0,1.62,6.6),(.42,.1,.13),'red',.045,'release')
    box((0,.33,6.72),(.3,.06,.4),'galv',part='opener')
def eyes(bad=False):
    for s in(-1,1):
        rz=.5 if(bad and s==1) else 0
        box((8.05*s,.72,.42),(.05,.3,.18),'galv',part='eye'); box((7.93*s,.86,.45),(.2,.17,.26),'dark',.03,'eye',rot=(0,rz*.5,rz))
        box((8.24*s,.66,.40),(.03,.46,.2),'galv',.004,'eye'); box((8.05*s,.80,.305),(.41,.24,.022),'galv',.004,'eye'); cyl((8.21*s,.78,.42),(8.27*s,.78,.42),.03,'galv','eye')   # bracket back to the track
        cyl((7.83*s,.86,.47),(7.80*s,.86,.47),.055,'red' if s<0 else 'black','eye')
        cyl((7.93*s,.95,.53),(7.93*s,.965,.53),.022,'ledoff' if(bad and s==1) else('green' if s==1 else 'ledr'),'eye')
        tube([(8.05*s,.9,.4),(8.3*s,.95,.5),(8.6*s,.7,1.6),(8.62*s,.6,5),(8.62*s,.6,7)],.012,'white','eye')
# ---------- room ----------
def room(depth=22,front=True,back=True):
    w=11.5; h=9.6
    box((0,depth/2,-.05),(2*w,depth,.1),'floor',0); box((0,depth/2,h+.05),(2*w,depth,.1),'ceil',0)
    for s in(-1,1): box(((w+.1)*s,depth/2,h/2),(.2,depth,h),'wall',0); box((w*s-.03*s,depth/2,.18),(.04,depth,.36),'white',.01)
    if back: box((0,depth+.1,h/2),(2*w,.2,h),'wall',0)
    if front:
        for s in(-1,1): box((9.85*s,-.1,h/2),(3.4,.4,h),'wall',0); box((8.27*s,.03,3.55),(.3,.16,7.1),'white',.01)
        box((0,-.1,8.33),(16.3,.4,2.56),'wall',0); box((0,.06,7.9),(17.6,.09,.95),'wood',.01); box((0,.05,7.1),(16.6,.13,.16),'white',.01)
def shelf(x,y,wid,dep,hs,along='y',load=True):
    for i in range(4 if hs>5 else 3):
        z=.4+i*(hs-.5)/(3 if hs>5 else 2); s=(dep,wid,.06) if along=='y' else (wid,dep,.06); box((x,y,z),s,'ply',.01)
        if not load: continue
        t=-wid/2+.4
        while t<wid/2-.5:
            b=R.choice(['tote','card','blue','tote','white','card','can','can']); q=R.uniform(.75,1.35); hh=R.uniform(.55,1.15); d=dep*.8
            if t+q>wid/2: break
            if b=='can':
                for k in range(3):
                    p=t+.2+k*.42
                    if p<wid/2-.2:
                        c=(x,y+p,z) if along=='y' else (x+p,y,z); r=R.choice(['silver','white','blue','silver']); cyl((c[0],c[1],z+.03),(c[0],c[1],z+.6),.18,r)
                q=1.25
            else:
                c=(x,y+t+q/2,z+.03+hh/2) if along=='y' else (x+t+q/2,y,z+.03+hh/2); s=(d,q,hh) if along=='y' else (q,d,hh); box(c,s,b,.03)
                if b in('tote','blue'):
                    s2=(d+.06,q+.06,.08) if along=='y' else (q+.06,d+.06,.08); box((c[0],c[1],c[2]+hh/2),s2,'grey' if b=='tote' else 'white',.02)
            t+=q+.12
    for a in(-1,1):
        for b in(-1,1):
            p=(x+b*dep*.46,y+a*wid*.48) if along=='y' else (x+a*wid*.48,y+b*dep*.46); box((p[0],p[1],hs/2),(.1,.1,hs),'grey',.005)
def bench(y=21.0,x=-1.5):
    box((x,y,3.05),(7.6,1.9,.16),'ply',.02)
    for a in(-3.6,3.6): box((x+a,y,1.5),(.3,1.7,3.0),'wood',.02)
    box((x,y+.1,.7),(7.0,1.6,.08),'ply'); 
    for k in range(4): box((x-1.9,y-.55,.95+.5*k),(2.6,1.0,.44),'red',.03); box((x-1.9,y-1.08,1.08+.5*k),(2.0,.05,.05),'silver',.01)
    for k,(c,w) in enumerate((('tote',1.4),('card',1.2),('blue',1.1))): box((x+.8+k*1.3-.3,y,1.15),(w*.85,1.2,.8),c,.03)
    box((x,21.93,5.35),(7.6,.06,3.0),'ply',.01)
    for i in range(13):                                # hanging tools
        px=x-3.4+i*.56; k=i%5; L=R.uniform(.9,1.6)
        if k==0: cyl((px,21.85,6.4),(px,21.85,6.4-L),.045,'wood'); box((px,21.82,6.45),(.42,.13,.16),'dark',.02)
        elif k==1: box((px,21.85,6.0-.1),(.1,.04,L),'silver',.02); cyl((px,21.9,6.5),(px,21.8,6.5),.13,'silver')
        elif k==2: cyl((px,21.85,6.5),(px,21.85,6.05),.07,'red'); cyl((px,21.85,6.05),(px,21.85,5.4),.022,'silver')
        elif k==3: cyl((px,21.85,6.5),(px,21.85,6.0),.07,'yellow'); cyl((px,21.85,6.0),(px,21.85,5.3),.022,'silver')
        else: box((px,21.85,6.2),(.3,.04,.6),'silver',.01); box((px,21.85,6.62),(.34,.1,.22),'wood',.03)
    box((x+2.4,y-.2,3.45),(.9,.7,.6),'yellow',.06); box((x+2.4,y-.2,3.9),(.5,.12,.12),'dark',.03)
    box((x-2.7,y+.1,3.6),(1.1,.6,.9),'dark',.04); cyl((x-.4,y,3.13),(x-.4,y,3.75),.16,'silver'); cyl((x+.1,y+.2,3.13),(x+.1,y+.2,3.6),.13,'white')
def bike(x,y,rot,col='blue'):
    e=bpy.data.objects.new('bk',None); link(e); n0=set(bpy.data.objects)
    def ring(cx,cz,r,w,m): tube([(cx+r*math.cos(2*math.pi*i/60),0,cz+r*math.sin(2*math.pi*i/60)) for i in range(60)],w,m,cyc=True)
    for cx in(-1.75,1.75):
        ring(cx,1.12,1.06,.065,'rubber'); ring(cx,1.12,.98,.03,'silver'); cyl((cx,-.12,1.12),(cx,.12,1.12),.05,'silver')
        for i in range(14): a=i/14*2*math.pi; tube([(cx,0,1.12),(cx+.97*math.cos(a),0,1.12+.97*math.sin(a))],.005,'silver')
    A,B,C,D=(-1.75,0,1.12),(-.35,0,.98),(-.75,0,2.55),(1.25,0,2.45)
    for p,q in((A,B),(A,C),(B,C),(C,D),(B,D),(D,(1.75,0,1.12))): cyl(p,q,.055,col)
    cyl(C,(-.85,0,2.95),.035,'silver'); box((-.9,0,3.02),(.85,.32,.12),'dark',.05); cyl(D,(1.15,0,3.0),.04,'silver'); cyl((1.15,-.75,3.02),(1.15,.75,3.02),.04,'dark')
    ring(-.35,.98,.28,.03,'silver')
    for o in set(bpy.data.objects)-n0: o.parent=e
    e.location=(x,y,0); e.rotation_euler=(.06,0,rot)
def ladder(x,y):
    for s in(-1,1): box((x,y+.55*s,4),(.12,.22,8),'yellow',.02,rot=(0,.14,0))
    for k in range(8): cyl((x+(k*1.0-3.4)*.14,y-.5,.6+k),(x+(k*1.0-3.4)*.14,y+.5,.6+k),.05,'silver')
def light(loc,size,e,col=(1,.95,.88),rot=(0,0,0),vis=False):
    d=bpy.data.lights.new('a','AREA'); d.shape='RECTANGLE'; d.size,d.size_y=size; d.energy=e; d.color=col
    o=link(bpy.data.objects.new('a',d)); o.location=loc; o.rotation_euler=rot; o.visible_camera=vis; return o
def cam(loc,look,lens,w,h,shift=(0,0)):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.shift_x,c.shift_y=shift; o=link(bpy.data.objects.new('c',c)); o.location=loc
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.camera=o; S.render.resolution_x=w; S.render.resolution_y=h; return o
def world(col,st):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=st
def render(out,scale=1,spp=96,exposure=0):
    r=S.render; r.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.max_bounces=6; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    r.resolution_percentage=int(scale*100); S.view_settings.exposure=exposure; r.filepath=out; r.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
def fresh():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; M.clear(); PART.clear(); lib()
def flat_ids(parts):
    """White on black mask of the given parts, everything else hidden behind holdout-black."""
    e=bpy.data.materials.new('E'); e.use_nodes=True; n=e.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); em=n.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(1,1,1,1); n.links.new(em.outputs[0],o.inputs[0])
    k=bpy.data.materials.new('K'); k.use_nodes=True; n=k.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); em=n.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(0,0,0,1); n.links.new(em.outputs[0],o.inputs[0])
    on=set(); [on.update(PART.get(p,[])) for p in parts]
    for ob in bpy.data.objects:
        if ob.type in('MESH','CURVE') and ob.data.materials: ob.data.materials[0]=e if ob in on else k
        if ob.type=='LIGHT': ob.hide_render=True
    S.world.node_tree.nodes['Background'].inputs[1].default_value=0; S.view_settings.view_transform='Raw'
# ---------- shots ----------
def inside(kind='ok'):
    fresh(); room(); 
    broken=kind=='spring'; crooked=kind=='cable'
    torsion(broken); cables(crooked); [track(s) for s in(-1,1)]; rollers(); opener(); eyes(kind=='eye')
    lift=0
    for i in range(4): section(.09+i*1.752,top=i==3,bot=i==0)
    if crooked:
        e=link(bpy.data.objects.new('e',None)); 
        for p in('door','roller','hinge','seal'):
            for o in PART.get(p,[]): o.parent=e
        e.rotation_euler=(0,math.radians(-3.4),0); e.location=(0,0,.62)
    shelf(-10.65,5.6,5.6,1.4,6.2); bike(10.45,5.4,math.pi/2-.04,'blue'); bins()
    box((11.42,1.35,4.6),(.05,.28,.46),'white',.03,'button'); cyl((11.4,1.35,4.66),(11.36,1.35,4.66),.075,'grey','button')
    light((0,5.2,9.4),(7,.6),430,(1,.96,.90)); light((-5,13,9.4),(5,.6),210,(1,.96,.90)); light((6,13,9.4),(5,.6),170,(1,.96,.90)); light((-9,17,7),(5,5),130,(.8,.88,1),rot=(math.radians(62),0,math.radians(-28)))
    box((0,-9,-.12),(60,18,.1),'drive',0); box((0,-18,8),(60,.1,20),'day',0)
    world((.7,.8,1),.10); S.view_settings.look='AgX - Medium High Contrast'
    if kind!='setup': cam((1.9,16.2,5.0),(.1,0,4.55),23.5,1500,1000)
def bins():
    for x,c in((-9.75,'tote'),(9.55,'green2')):
        pass
    cyl((9.35,1.15,0),(9.35,1.15,2.5),.62,'silver'); cyl((9.35,1.15,2.5),(9.35,1.15,2.62),.68,'silver')
    for i,(x,z) in enumerate(((-9.2,5.4),(-9.0,5.7),(-8.85,5.2))):
        cyl((x-.35,.45,.1),(x,.14,z),.045,'wood'); box((x-.35,.5,.16),(.75,.12,.4),['red','dark','silver'][i],.04)
# ---------- close-ups ----------
def close(kind):
    if kind=='springbroken': inside('spring'); cam((-1.0,3.1,7.35),(-1.85,.6,7.92),46,1500,1000)
    elif kind=='springs': inside('ok'); cam((2.2,3.6,7.2),(.5,.6,7.9),34,1500,1000)
    elif kind=='opener': inside('ok'); cam((2.9,5.7,6.7),(.05,9.0,8.02),32,1500,1000)
    elif kind=='eye': inside('ok'); cam((-6.35,2.6,.95),(-7.95,.72,.62),42,1500,1000)
    elif kind=='drum': inside('ok'); cam((-6.5,3.0,6.7),(-8.0,.5,7.5),36,1500,1000)
    light((S.camera.location.x+1.5,S.camera.location.y+1.2,S.camera.location.z+1.0),(1.4,1.4),34 if kind!='eye' else 14,rot=(math.radians(55),0,math.radians(150)))
    S.camera.data.dof.use_dof=True; S.camera.data.dof.aperture_fstop=.32
    S.camera.data.dof.focus_distance={'springbroken':2.75,'springs':3.6,'opener':4.2,'eye':2.45,'drum':3.0}[kind]
def cutaway():
    """Three door sections, cut to show what is inside each one."""
    fresh(); W=2.9
    box((0,1.5,-.05),(60,30,.1),'wall',0); box((0,-7,5),(60,.1,24),'wall',0)
    for n,c in (('wall',(.02,.085,.62,1)),('foam',(.90,.60,.20,1))):   # plain colours: blue backdrop, golden foam
        t=M[n].node_tree; i=t.nodes['Principled BSDF'].inputs['Base Color']; [t.links.remove(l) for l in list(i.links)]; i.default_value=c
    for i,(t,layers) in enumerate(((.10,'s'),(.12,'sfv'),(.19,'sfb'))):
        x=(1-i)*3.35; T=[.42,.5,.62][i]
        def slab(x0,x1,y0,y1,m,b=.008): box(((x0+x1)/2,(y0+y1)/2,1.0),(x1-x0,y1-y0,2.0),m,b)
        a=x-W/2
        slab(a,a+W,0,.03,'steelw')                                       # outer skin
        for z in(.02,1.98): box((x,T*.35,z),(W,T*.7,.03),'steelw',.006)   # rolled edges
        for px in(0,1):                                                  # raised panels
            cx=a+.78+px*1.36; box((cx,-.012,1.0),(1.12,.05,1.45),'steelw',.03); box((cx,-.035,1.0),(.86,.05,1.18),'steelw',.035)
        if i>0: slab(a,a+W*.62,.03,T-.03,'foam',.004)
        if i==1: slab(a,a+W*.36,T-.03,T-.015,'white',.004)
        if i==2: slab(a,a+W*.36,T-.03,T,'steelw')
        if i==0:
            for sx in(a+.08,x,a+W-.08): box((sx,.2,1.0),(.16,.34,1.94),'galv',.008)
    return
def sections():
    cutaway(); 
    for o in list(bpy.data.objects): o.rotation_euler.z+=0
    light((-6,9,8),(6,5),1500,(1,.97,.92),rot=(math.radians(-48),0,math.radians(-150)),vis=False); light((7,8,5),(4,5),420,(.85,.92,1),rot=(math.radians(-60),0,math.radians(150)))
    light((0,2,10),(9,6),500); world((1,1,1),.35); cam((-4.4,12.4,4.9),(-.42,.2,.95),47,1500,860)
def openview():
    """From the driveway, through the farmhouse opening. Matches the photo's camera."""
    fresh(); room(); torsion(); [track(s) for s in(-1,1)]; opener()
    bench(); shelf(-10.6,13,8,1.5,6.8); shelf(8.0,21.1,5.2,1.5,6.8,'x'); bike(6.9,15.5,.22,'red'); ladder(10.9,9); 
    box((-7.2,20.9,1.3),(2.2,2.0,2.6),'white',.08)
    light((0,8,9.45),(6,1.4),900); light((-5,15,9.45),(5,1.2),760); light((5,15,9.45),(5,1.2),760)
    light((0,-14,9),(30,14),1500,(.88,.94,1),rot=(math.radians(-62),0,0)); world((.8,.88,1),.35)
    c=cam((4.6,-38,5),(4.6,0,5),24,2400,1601)
    S.render.use_border=True; S.render.use_crop_to_border=True
if __name__=='__main__':
    a=sys.argv[1:]; shot,out=a[0],a[1]; sc=float(a[2]) if len(a)>2 else 1; spp=int(a[3]) if len(a)>3 else 96
    if shot.startswith('inside'):
        k=(shot.split('-')+['ok'])[1]; inside(k); render(out,sc,spp,.35)
        for p in a[4:]:
            pass
    elif shot=='masks':
        for p in ('spring','cable','track','roller','opener','eye','seal','release','door'):
            inside('ok'); flat_ids([p]+(['shaft'] if p=='spring' else ['hinge'] if p=='roller' else [])); render(f'{out}-{p}.png',sc,8)
    elif shot.startswith('c-'): close(shot[2:]); render(out,sc,spp,.95)
    elif shot=='sections': sections(); render(out,sc,spp,.75)
    elif shot=='open': openview(); render(out,sc,spp,.2)
