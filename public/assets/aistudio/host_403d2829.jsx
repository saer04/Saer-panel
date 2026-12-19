function gbrPick(){var f=File.openDialog("FFX preset","*.ffx");return f?encodeURIComponent(f.fsName):""}
var EX={
BOUNCE:"n=0; if(numKeys>0){n=nearestKey(time).index; if(key(n).time>time)n--;}\nif(n>0){t=time-key(n).time; v=velocityAtTime(key(n).time-thisComp.frameDuration/10); value+v*0.05*Math.sin(3*t*2*Math.PI)/Math.exp(5*t)}else value",
TASTY:"n=0; if(numKeys>0){n=nearestKey(time).index; if(key(n).time>time)n--;}\nif(n>0){t=time-key(n).time; v=velocityAtTime(key(n).time-thisComp.frameDuration/10); value+v*0.09*Math.sin(2.5*t*2*Math.PI)/Math.exp(4*t)}else value"};
function tr(l,n){return l.property("ADBE Transform Group").property(n)}
function put(p,v,t){if(p.numKeys)p.setValueAtTime(t,v);else p.setValue(v)}
function noExpr(g){for(var i=1;i<=g.numProperties;i++){var p=g.property(i);if(p.propertyType===PropertyType.PROPERTY){if(p.canSetExpression&&p.expression!=="")p.expression=""}else noExpr(p)}}
function anchor(c,l,top){var r=l.sourceRectAtTime(c.time,false),a=tr(l,"ADBE Anchor Point"),p=tr(l,"ADBE Position");
 if(a.numKeys||p.numKeys||p.dimensionsSeparated)throw new Error("Anchor/Position с ключами или раздельный: пропущено");
 var o=a.value,n=[r.left+r.width/2,r.top+(top?0:r.height/2)];if(o.length>2)n.push(o[2]);
 var s=tr(l,"ADBE Scale").value,g=tr(l,"ADBE Rotate Z").value*Math.PI/180,x=(n[0]-o[0])*s[0]/100,y=(n[1]-o[1])*s[1]/100,v=p.value;
 v[0]+=x*Math.cos(g)-y*Math.sin(g);v[1]+=x*Math.sin(g)+y*Math.cos(g);a.setValue(n);p.setValue(v)}
function act(c,k,L){var i,l;
 if(k==="cam"){var cam=c.layers.addCamera("Camera",[c.width/2,c.height/2]),n=c.layers.addNull();n.name="CAM CTRL";n.threeDLayer=true;cam.parent=n;return}
 if(k==="adj"){l=c.layers.addSolid([1,1,1],"Adjustment",c.width,c.height,c.pixelAspect,c.duration);l.adjustmentLayer=true;if(L.length){l.moveBefore(L[0]);l.inPoint=L[0].inPoint;l.outPoint=L[0].outPoint}return}
 if(!L.length)throw new Error("Выбери слой");
 if(k==="preEach"||k==="preAll"){var ids=[];for(i=0;i<L.length;i++)ids.push(L[i].index);
  if(k==="preAll")c.layers.precompose(ids,"Precomp "+new Date().getTime(),true);else for(i=0;i<ids.length;i++)c.layers.precompose([ids[i]],c.layer(ids[i]).name+" comp",true);return}
 if(k==="nul"){var m=c.layers.addNull(),x=0,y=0,z=false;for(i=0;i<L.length;i++){var q=tr(L[i],"ADBE Position").value;x+=q[0];y+=q[1];if(L[i].threeDLayer)z=true}
  m.threeDLayer=z;tr(m,"ADBE Position").setValue(z?[x/L.length,y/L.length,0]:[x/L.length,y/L.length]);m.moveBefore(L[0]);for(i=0;i<L.length;i++)L[i].parent=m;return}
 for(i=0;i<L.length;i++){l=L[i];
  if(k==="noexpr")noExpr(l);
  if(k==="dup"&&l.source instanceof CompItem)l.replaceSource(l.source.duplicate(),false);
  if(k==="flip"){var s=tr(l,"ADBE Scale"),v;if(s.numKeys){for(var j=1;j<=s.numKeys;j++){v=s.keyValue(j);v[0]*=-1;s.setValueAtKey(j,v)}}else{v=s.value;v[0]*=-1;s.setValue(v)}}
  if(k==="anchorUp")anchor(c,l,true);
  if(k==="anchorMid")anchor(c,l,false);
  if(k==="center"){anchor(c,l,false);var p=tr(l,"ADBE Position"),w=p.value;w[0]=c.width/2;w[1]=c.height/2;put(p,w,c.time)}
  if(k==="letters"&&l instanceof TextLayer){var A=l.property("ADBE Text Properties").property("ADBE Text Animators");A.addProperty("ADBE Text Animator");var a=A.numProperties;
   A.property(a).property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);A.property(a).property("ADBE Text Selectors").addProperty("ADBE Text Selector");
   var st=A.property(a).property("ADBE Text Selectors").property(1).property("ADBE Text Percent Start");st.setValueAtTime(c.time,0);st.setValueAtTime(c.time+1,100)}
 }}
function gbrRun(type,val){var open=false;try{
 type=decodeURIComponent(type);val=decodeURIComponent(val);var c=app.project.activeItem;
 if(!(c instanceof CompItem))throw new Error("Открой композицию");
 var L=c.selectedLayers,P=c.selectedProperties,i;app.beginUndoGroup("GBR");open=true;
 if(type==="act")act(c,val,L);
 else if(type==="script")eval(val);
 else if(type==="solid"){var h=parseInt(val.replace("#",""),16),b=c.layers.addSolid([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],"BG",c.width,c.height,c.pixelAspect,c.duration);b.moveToEnd()}
 else{if(!L.length)throw new Error("Выбери слой");
  if(type==="expr"){var code=EX[val]||val,done=0;for(i=0;i<P.length;i++)if(P[i].propertyType===PropertyType.PROPERTY&&P[i].canSetExpression){P[i].expression=code;done++}
   if(!done)for(i=0;i<L.length;i++)tr(L[i],val.indexOf("random")>-1?"ADBE Opacity":"ADBE Position").expression=code}
  else for(i=0;i<L.length;i++){
   if(type==="preset"){for(var j=1;j<=c.numLayers;j++)c.layer(j).selected=false;L[i].selected=true;L[i].applyPreset(new File(val))}
   else{var e=L[i].property("ADBE Effect Parade").addProperty(val);
    if(val==="ADBE Posterize Time")e.property(1).setValue(12);
    if(val==="ADBE Echo"){e.property(1).setValue(-0.033);e.property(2).setValue(5);e.property(4).setValue(0.7)}}}}
 return "ok";
}catch(err){return encodeURIComponent("Ошибка: "+err.message)}finally{if(open)app.endUndoGroup()}}
