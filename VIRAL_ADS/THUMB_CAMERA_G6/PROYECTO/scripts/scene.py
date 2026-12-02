"""Escena 3D 'KICKFLIP 1/1000'. Uso: blender -b -P scene.py -- SEG(action|hero) F0 F1 SCALE SAMPLES OUTDIR"""
import bpy, math, random, sys, os
from mathutils import Vector, Quaternion, Euler
argv=sys.argv[sys.argv.index("--")+1:]
SEG,F0,F1,SCALE,SAMPLES,OUT=argv[0],int(argv[1]),int(argv[2]),float(argv[3]),int(argv[4]),argv[5]
TEX=os.path.abspath(os.path.join(os.path.dirname(__file__),"..","tex"))+"/"
FPS=30; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def sstep(a,b,x):
    t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
def sin_(m,k,v):
    try: m.inputs[k].default_value=v
    except Exception as e: pass
def mat(name,col,rough=.5,metal=0,**kw):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    sin_(b,"Base Color",(*col,1)); sin_(b,"Roughness",rough); sin_(b,"Metallic",metal)
    for k,v in kw.items(): sin_(b,k.replace("_"," "),v)
    return m
def img_mat(name,path,rough=.35,emit=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes["Principled BSDF"]
    t=nt.nodes.new("ShaderNodeTexImage"); t.image=bpy.data.images.load(path); t.image.colorspace_settings.name="sRGB"
    nt.links.new(t.outputs["Color"],b.inputs["Base Color"]); sin_(b,"Roughness",rough)
    if emit:
        nt.links.new(t.outputs["Color"],b.inputs["Emission Color"]); sin_(b,"Emission Strength",emit); sin_(b,"Base Color",(0,0,0,1))
    return m
def put(o,m):
    o.data.materials.clear(); o.data.materials.append(m); return o
def cube(name,size,loc,m,bevel=0.0,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name; o.scale=size; o.rotation_euler=rot
    if bevel:
        bpy.ops.object.transform_apply(scale=True); md=o.modifiers.new("b","BEVEL"); md.width=bevel; md.segments=4; md.limit_method='ANGLE'
    put(o,m); bpy.ops.object.shade_smooth()
    if parent: o.parent=parent
    return o
def cyl(name,r,d,loc,m,rot=(0,0,0),parent=None,v=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,location=loc,rotation=rot,vertices=v); o=bpy.context.object; o.name=name
    put(o,m); bpy.ops.object.shade_smooth()
    if parent: o.parent=parent
    return o
def torus(name,R,r,loc,m,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,rotation=rot,major_segments=40,minor_segments=12); o=bpy.context.object; o.name=name
    put(o,m); bpy.ops.object.shade_smooth()
    if parent: o.parent=parent
    return o
def plane(name,w,h,loc,rot,m,parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.name=name; o.scale=(w,h,1); put(o,m)
    if parent: o.parent=parent
    return o
# ---------- materiales
M_ground=mat("ground",(.1,.1,.1),.8)
nt=M_ground.node_tree; n=nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=40; n.inputs["Detail"].default_value=10
bp=nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=.35; nt.links.new(n.outputs["Fac"],bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"],nt.nodes["Principled BSDF"].inputs["Normal"])
cr=nt.nodes.new("ShaderNodeMix"); cr.data_type='RGBA'; cr.inputs["A"].default_value=(.05,.05,.055,1); cr.inputs["B"].default_value=(.16,.15,.14,1); nt.links.new(n.outputs["Fac"],cr.inputs["Factor"]); nt.links.new(cr.outputs["Result"],nt.nodes["Principled BSDF"].inputs["Base Color"])
M_black=mat("blackplastic",(.015,.015,.017),.35); M_metal=mat("metal",(.8,.8,.82),.28,1)
M_glass=mat("lens",(.03,.01,.16),.04,.4,Coat_Weight=1,Coat_Roughness=.02,Specular_IOR_Level=1)
M_deck=mat("deck",(.55,.03,.02),.4); M_grip=mat("grip",(.02,.02,.02),.95)
M_wheel=mat("wheel",(.95,.72,.05),.4); M_steel=mat("steel",(.7,.72,.75),.22,1)
M_flash=mat("flashwin",(.04,.04,.05),.1,Emission_Color=(1,1,1),Emission_Strength=0.0)
M_btn=mat("btn",(.02,.02,.02),.3)
# ---------- cámara de producto (medidas tomadas de las capturas originales)
import bmesh
CW,CH,CD=4.5,2.05,1.3; FW,FH=CW-.16,CH-.16
SPEC={"yellow":dict(lens=(.59,.60),slot=(.15,.17,.12,.08)),"red":dict(lens=(.555,.64),slot=(.1335,.185,.113,.07)),
      "blue":dict(lens=(.53,.62),slot=(.1225,.27,.115,.06)),"green":dict(lens=(.57,.62),slot=(.15,.17,.12,.08))}
BODYC={"yellow":(.92,.62,.012),"red":(.76,.022,.012),"blue":(.016,.06,.58),"green":(.2,.6,.03)}
def lathe(name,prof,m,loc,seg=72):
    me=bpy.data.meshes.new(name); bm=bmesh.new(); rings=[]
    for (r,d) in prof:
        if r==0: rings.append([bm.verts.new((0,-d,0))])
        else: rings.append([bm.verts.new((r*math.cos(2*math.pi*i/seg),-d,r*math.sin(2*math.pi*i/seg))) for i in range(seg)])
    for A,B in zip(rings,rings[1:]):
        for i in range(seg):
            j=(i+1)%seg
            if len(A)==1: f=(A[0],B[j],B[i])
            elif len(B)==1: f=(A[i],A[j],B[0])
            else: f=(A[i],A[j],B[j],B[i])
            bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); o.location=loc; put(o,m)
    for p in me.polygons: p.use_smooth=True
    return o
M_barrel=mat("barrel",(.012,.012,.014),.22,.2,Specular_IOR_Level=.8)
M_lensglass=mat("lensglass",(.01,.005,.05),.05,.55,Coat_Weight=1,Coat_Roughness=.02,Emission_Color=(.35,.1,.9,1),Emission_Strength=.025)
def make_camera(color,x=0,y=0,z=0,yaw=0):
    sp=SPEC[color]; root=bpy.data.objects.new("cam_"+color,None); sc.collection.objects.link(root); root.location=(x,y,z); root.rotation_euler=(0,0,yaw)
    bm_=mat("b"+color,BODYC[color],.34,Specular_IOR_Level=.5,Coat_Weight=.25,Coat_Roughness=.2)
    cube("body",(CW,CD,CH),(0,0,0),bm_,bevel=.09,parent=root)
    def tex(n,rough=.38): return img_mat(n+color,TEX+f"{n}_{color}.png",rough)
    plane("front",FW,FH,(0,-CD/2-.003,0),(math.pi/2,0,0),tex("front"),root)
    plane("top",FW,CD-.16,(0,0,CH/2+.003),(0,0,0),tex("top"),root)
    plane("end",CD-.16,FH,(CW/2+.003,0,0),(math.pi/2,0,math.pi/2),tex("end"),root)
    plane("rear",FW,FH,(0,CD/2+.003,0),(math.pi/2,0,math.pi),img_mat("rear"+color,TEX+f"rear_{color}.png",.2,emit=0.9),root)
    # objetivo: barril negro que sobresale y cristal HUNDIDO en su interior
    lx=(sp["lens"][0]-.5)*FW; lz=(.5-sp["lens"][1])*FH; fy_=-CD/2
    barrel=[(.50,.0),(.50,.20),(.485,.265),(.45,.285),(.415,.285),(.395,.24),(.39,.05),(.33,.04),(.325,.05)]
    lathe("barrel",barrel,M_barrel,(lx,fy_,lz),72).parent=root
    glass=[(0,.10),(.08,.098),(.16,.09),(.24,.075),(.325,.05)]
    lathe("lensglass",glass,M_lensglass,(lx,fy_,lz),72).parent=root
    ring=[(.325,.05),(.34,.06),(.39,.075)]
    lathe("ringsteel",ring,M_steel,(lx,fy_,lz),72).parent=root
    cx,cy,w,h=sp["slot"]; fl=plane("flash",w*FW*.96,h*FH*.9,((cx-.5)*FW,-CD/2-.006,(.5-cy)*FH),(math.pi/2,0,0),M_flash.copy(),root)
    # botones superiores con collar del color del cuerpo
    for bx,rc,rd in((-.78,.29,.21),(-.04,.25,.18)):
        cyl("collar",rc,.10,(bx,.1,CH/2+.03),bm_,(0,0,0),root); cyl("dome",rd,.13,(bx,.1,CH/2+.09),M_btn,(0,0,0),root)
    # pestaña plana con agujero (llavero) y cadena
    tab=cube("tab",(.56,.5,.5),(-CW/2-.18,-CD/2+.25,0),bm_,.08,parent=root)
    hole=cyl("hole",.12,1.0,(-CW/2-.28,-CD/2+.25,0),M_black,(math.pi/2,0,0),None,24)
    md=tab.modifiers.new("h","BOOLEAN"); md.operation='DIFFERENCE'; md.object=hole
    bpy.context.view_layer.objects.active=tab; bpy.ops.object.modifier_apply(modifier="b"); bpy.ops.object.modifier_apply(modifier="h"); bpy.data.objects.remove(hole)
    for i in range(4):
        lk=torus("link",.13,.032,(-CW/2-.28-.2*i-.05,-CD/2+.25,-.12*i*i*.35),M_steel,(0 if i%2==0 else math.pi/2,0,0),root); lk.scale=(1.4,1,1)
    root["flash_obj"]=fl.name
    return root
# ---------- tabla de dedos
def make_board():
    root=bpy.data.objects.new("board",None); sc.collection.objects.link(root)
    cube("deck",(9.6,3,.28),(0,0,0),M_deck,.08,parent=root)
    for s in(-1,1):
        cube("tail",(1.8,3,.28),(s*5.0,0,.12),M_deck,.08,(0,-s*math.radians(18),0),root)
        cube("tgrip",(1.78,2.9,.03),(s*5.0,0,.28),M_grip,0,(0,-s*math.radians(18),0),root)
    cube("grip",(9.6,2.9,.03),(0,0,.155),M_grip,parent=root)
    for s in(-1,1):
        cube("truck",(1.0,2.6,.22),(s*2.9,0,-.25),M_steel,.06,parent=root)
        cyl("axle",.12,3.4,(s*2.9,0,-.45),M_metal,(math.pi/2,0,0),root,16)
    ws=[]
    for sx in(-1,1):
        for sy in(-1,1):
            w=cyl("wheel",.46,.5,(sx*2.9,sy*1.6,-.45),M_wheel,(math.pi/2,0,0),root); ws.append(w)
    return root,ws
# ---------- entorno
bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,0)); put(bpy.context.object,M_ground)
ramp=cube("ramp",(9.4,6,.3),(-2,0,2.15),mat("ramp",(.75,.77,.8),.3,1),.05,(0,-math.radians(30),0))
for i,x in enumerate([-3,3]): pass
def light(name,kind,loc,energy,col,size=10,target=(0,0,3)):
    ld=bpy.data.lights.new(name,kind); ld.energy=energy; ld.color=col
    if kind=='AREA': ld.size=size
    o=bpy.data.objects.new(name,ld); sc.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
key=light("key",'AREA',(-14,-14,16),16000,(1,.62,.32),14,(4,0,3))
rim=light("rim",'AREA',(18,12,12),14000,(.35,.55,1),12,(4,0,4))
fill=light("fill",'AREA',(0,-30,10),2500,(.8,.85,1),20,(4,0,3))
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes["Background"]; bg.inputs[0].default_value=(.012,.016,.03,1); bg.inputs[1].default_value=1
# bokeh de fondo
for i in range(22):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.35,location=(random.uniform(-30,40),random.uniform(35,55),random.uniform(1,22)),segments=12,ring_count=8)
    m=mat("bk",(1,1,1),.5,Emission_Color=random.choice([(1,.5,.2,1),(.3,.6,1,1),(1,.8,.5,1)]),Emission_Strength=12); put(bpy.context.object,m)
# grava
gr=[]
for i in range(90):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(.05,.16),subdivisions=1,location=(random.uniform(-20,20),random.uniform(-7,7),.05))
    o=bpy.context.object; o.scale=(1,random.uniform(.7,1.2),random.uniform(.5,.9)); put(o,mat("gr",(.18,.17,.16),.8)); gr.append(o)
# ---------- cámara de render
rc_data=bpy.data.cameras.new("rc"); rc=bpy.data.objects.new("rc",rc_data); sc.collection.objects.link(rc); sc.camera=rc
rc_data.sensor_fit='HORIZONTAL'; rc_data.sensor_width=36; rc_data.dof.use_dof=True; rc_data.dof.aperture_fstop=2.4
def aim(o,pos,tgt,lens,fd=None):
    o.location=pos; o.rotation_euler=(Vector(tgt)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); o.data.lens=lens
    o.data.dof.focus_distance=fd if fd else (Vector(tgt)-Vector(pos)).length
    for p in("location","rotation_euler"): o.keyframe_insert(p)
    o.data.keyframe_insert("lens"); o.data.dof.keyframe_insert("focus_distance")
def key_obj(o,mode="euler"):
    o.keyframe_insert("location")
    if mode=="euler": o.keyframe_insert("rotation_euler")
    else: o.keyframe_insert("rotation_quaternion")
# ---------- render settings
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SAMPLES; sc.cycles.use_denoising=True
try: sc.cycles.denoiser='OPENIMAGEDENOISE'
except: pass
sc.cycles.max_bounces=6; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03
sc.render.resolution_x=int(1080*SCALE); sc.render.resolution_y=int(1920*SCALE); sc.render.resolution_percentage=100
sc.render.fps=FPS; sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.35
sc.view_settings.view_transform='Standard'
sc.view_settings.exposure=-0.6
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB'
sc.frame_start=F0; sc.frame_end=F1; sc.frame_step=int(os.environ.get('STEP','1')); sc.render.filepath=OUT+"/f_"
# ============ ACCIÓN
TF=4.143; TL=3.143
def tau(t):
    if t<2.4: return t
    if t<5.3: return 2.4+(TF-2.4)*(t-2.4)/2.9
    return TF
def board_pose(ta):
    if ta<2.0: x=-16+3*ta+ta*ta
    elif ta<TL: x=-6+7*(ta-2.0)
    else: x=2+7*(ta-TL)
    h=max(0,min((x+6)*math.tan(math.radians(30)),8*math.tan(math.radians(30)))) if x<=2 else 8*math.tan(math.radians(30))
    z=1.05+h
    pitch=-math.radians(30)*sstep(-6.6,-5,x) if x<2 else 0
    if x>=2:
        s=ta-TL; vz=4.04-4.04*s; z=1.05+h+4.04*s-2.02*s*s
        pitch=-math.radians(30)*(1-s)*.8
    u=max(0,min(1,(ta-TL)/1.0)); yaw=2*math.pi*sstep(0,1,u)*0.5+2*math.pi*0.5*u
    roll=math.radians(14)*math.sin(math.pi*u)
    return x,z,pitch,roll,yaw
if SEG=="action":
    board,wheels=make_board(); cam=make_camera("yellow",0,0,1.22); cam.parent=board
    board.rotation_mode='QUATERNION'
    # partículas de polvo balísticas desde el borde de la rampa
    ps=[]
    for i in range(38):
        bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(.04,.11),subdivisions=1); o=bpy.context.object; put(o,mat("dust",(.5,.46,.4),.9))
        ps.append((o,random.uniform(-1.2,1.5),random.uniform(1.5,6.0),random.uniform(.3,1.8),random.uniform(-1.4,1.4)))
    flash=bpy.data.objects[cam["flash_obj"]]; fmat=flash.data.materials[0]
    fl_light=light("flashL",'AREA',(0,0,0),0,(1,.97,.9),2.5,(0,-20,0)); fl_light.parent=cam; fl_light.location=(-1.5,-1.1,.6); fl_light.rotation_euler=(math.pi/2,0,0)
    rot_acc=0
    for f in range(F0,F1+1):
        t=f/FPS; ta=tau(t); sc.frame_set(f)
        x,z,pitch,roll,yaw=board_pose(ta)
        board.location=(x,0,z)
        q=Quaternion((0,1,0),pitch)@Quaternion((1,0,0),roll)@Quaternion((0,0,1),yaw); board.rotation_quaternion=q; key_obj(board,"q")
        rot_wheel=-(x if ta<TL else 2)/0.46
        for w_ in wheels: w_.rotation_euler=(math.pi/2,rot_wheel,0); w_.keyframe_insert("rotation_euler")
        for (o,vx,vz,vy,sd) in ps:
            s=max(0,ta-TL+0.15); o.location=(2+vx+2.0*s*1.0+ sd*s*.3, vy*sd*s*.5, 1.05+4.6+vz*s*.5-.5*3*s*s*0.5); o.keyframe_insert("location")
            o.hide_render=(ta<TL-.2); o.keyframe_insert("hide_render")
        # flash
        ff=(t-5.3)*FPS; pw=0.0
        if 0<=ff<3: pw=1.0
        elif 3<=ff<20: pw=math.exp(-(ff-3)/4)
        fmat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value=60*pw; fmat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].keyframe_insert("default_value")
        fl_light.data.energy=60000*pw; fl_light.data.keyframe_insert("energy")
        # cámara de render
        if t<5.3:
            k=sstep(0,5.3,t); tgt=Vector((x*.85-1.5, 0, z*.55+1.2+k*1.2)); pos=Vector((tgt.x-2+lerp(0,-4,k),-lerp(15,19,k),lerp(1.4,3.4,k)))
            if t<2: pos.z=lerp(.9,1.4,t/2); pos.y=-lerp(11,15,t/2)
            lens=lerp(75,58,k)
        else:
            u=sstep(5.3,9.0,t); a=math.radians(lerp(0,150,u)); R=lerp(18,12.5,u); C=Vector((9,0,6.2+1.2))
            pos=C+Vector((math.sin(a)*R,-math.cos(a)*R,lerp(2.5,4,u))); tgt=C+Vector((0,0,-.4)); lens=lerp(62,85,u)
        aim(rc,pos,tgt,lens)
elif SEG=="hero":
    ramp.hide_render=True
    rows=[("yellow",-1.9,0,-.25),("red",2.0,2.8,.35),("blue",-1.8,5.8,-.2),("green",2.1,8.9,.3)]
    cams=[make_camera(c,x,y,1.02,yaw=yw) for c,x,y,yw in rows]
    ys=cams[0]
    for f in range(F0,F1+1):
        t=f/FPS; sc.frame_set(f)
        yaw=-.25+math.pi*sstep(.4,2.0,t)+math.pi*sstep(3.0,4.2,t)
        ys.rotation_euler=(0,0,yaw); ys.keyframe_insert("rotation_euler")
        # flash fotográfico al final del giro
        for c in cams:
            fm=bpy.data.objects[c["flash_obj"]].data.materials[0]
        cx,cy=-1.9,0
        if t<3.0:
            u=sstep(0,3.0,t); tgt=Vector((cx+.4,0,1.15)); pos=Vector((cx+lerp(1.8,-1.0,u),-lerp(13,15,u),lerp(2.4,3.4,u))); lens=lerp(85,75,u)
        else:
            u=sstep(3.0,5.4,t); tgt=Vector((lerp(cx+.4,0,u),lerp(0,4.3,u),lerp(1.15,.8,u))); pos=Vector((lerp(cx-1,0,u),-lerp(11,24,u),lerp(3.4,15,u))); lens=lerp(75,62,u)
        if os.environ.get('CHECK')=='red': pos=Vector((-.6,-4.6,4.2)); tgt=Vector((2.0,2.8,1.0)); lens=105
        aim(rc,pos,tgt,lens)
bpy.ops.render.render(animation=True)
