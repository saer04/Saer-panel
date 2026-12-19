import { SaerProfile } from '../types/saer';

export function generateManifestXml(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<ExtensionManifest Version="7.0" ExtensionBundleId="com.saer.panel" ExtensionBundleVersion="2.0.0">
  <ExtensionList>
    <Extension Id="com.saer.panel.main" Version="2.0.0"/>
  </ExtensionList>
  <ExecutionEnvironment>
    <HostList>
      <Host Name="AEFT" Version="[15.0,99.9]"/>
    </HostList>
    <LocaleList>
      <Locale Code="All"/>
    </LocaleList>
    <RequiredRuntimeList>
      <RequiredRuntime Name="CSXS" Version="9.0"/>
    </RequiredRuntimeList>
  </ExecutionEnvironment>
  <DispatchInfoList>
    <Extension Id="com.saer.panel.main">
      <DispatchInfo>
        <Resources>
          <MainPath>./index.html</MainPath>
          <ScriptPath>./host.jsx</ScriptPath>
        </Resources>
        <Lifecycle>
          <AutoVisible>true</AutoVisible>
        </Lifecycle>
        <UI>
          <Type>Panel</Type>
          <Menu>Saer Panel</Menu>
          <Geometry>
            <Size>
              <Width>340</Width>
              <Height>620</Height>
            </Size>
            <MinSize>
              <Width>240</Width>
              <Height>260</Height>
            </MinSize>
          </Geometry>
        </UI>
      </DispatchInfo>
    </Extension>
  </DispatchInfoList>
</ExtensionManifest>`;
}

export function generateHostJsx(): string {
  return `/* Saer Panel Host Engine v2.1 - Windows & ExtendScript ES3 */
var SAER_HOST_VER = 12;

function saerL(lang, ru, en) {
  return lang === "en" ? en : ru;
}

function saerPick(kind) {
  var title = "Выбери файл";
  var filter = "*.*";
  if (kind === "preset") { title = "FFX preset"; filter = "*.ffx"; }
  else if (kind === "precomp") { title = "AEP прекомпоз"; filter = "*.aep"; }
  else if (kind === "model3d") { title = "3D-модель (.glb, .gltf, .obj)"; filter = "*.glb;*.gltf;*.obj"; }
  else if (kind === "script") { title = "Scriptlet (.jsx / .jsxbin)"; filter = "*.jsx;*.jsxbin"; }
  var f = File.openDialog(title, filter);
  return f ? encodeURIComponent(f.fsName) : "";
}

function saerSaveText(defaultName, encodedText) {
  try {
    var name = decodeURIComponent(defaultName || "export.saer");
    var txt = decodeURIComponent(encodedText || "");
    var f = new File(Folder.desktop.fsName + "/" + name).saveDlg("Save Saer Panel file");
    if (!f) return "cancel";
    f.encoding = "UTF-8";
    if (!f.open("w")) return encodeURIComponent("ERR:Failed to open file for writing");
    f.write(txt);
    f.close();
    return encodeURIComponent("OK|" + f.fsName);
  } catch (e) {
    return encodeURIComponent("ERR:" + e.message);
  }
}

function saerReadBase64(filePath) {
  var f = new File(decodeURIComponent(filePath));
  if (!f.exists) return "";
  f.encoding = "BINARY";
  if (!f.open("r")) return "";
  var raw = f.read();
  f.close();
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var out = [];
  var i = 0, len = raw.length;
  while (i < len) {
    var c1 = raw.charCodeAt(i++) & 255;
    if (i === len) {
      out.push(chars.charAt(c1 >> 2), chars.charAt((c1 & 3) << 4), "==");
      break;
    }
    var c2 = raw.charCodeAt(i++) & 255;
    if (i === len) {
      out.push(chars.charAt(c1 >> 2), chars.charAt(((c1 & 3) << 4) | ((c2 & 240) >> 4)), chars.charAt((c2 & 15) << 2), "=");
      break;
    }
    var c3 = raw.charCodeAt(i++) & 255;
    out.push(
      chars.charAt(c1 >> 2),
      chars.charAt(((c1 & 3) << 4) | ((c2 & 240) >> 4)),
      chars.charAt(((c2 & 15) << 2) | ((c3 & 192) >> 6)),
      chars.charAt(c3 & 63)
    );
  }
  return out.join("");
}

function saerDecodeB64ToFile(b64, targetFile) {
  var map = {};
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var i;
  for (i = 0; i < chars.length; i++) map[chars.charAt(i)] = i;
  var clean = b64.replace(/[^A-Za-z0-9+\\/=]/g, "");
  var bytes = [];
  for (i = 0; i < clean.length; i += 4) {
    var e1 = map[clean.charAt(i)];
    var e2 = map[clean.charAt(i + 1)];
    var e3 = map[clean.charAt(i + 2)];
    var e4 = map[clean.charAt(i + 3)];
    var c1 = (e1 << 2) | (e2 >> 4);
    bytes.push(String.fromCharCode(c1));
    if (clean.charAt(i + 2) !== "=" && e3 !== undefined) {
      var c2 = ((e2 & 15) << 4) | (e3 >> 2);
      bytes.push(String.fromCharCode(c2));
    }
    if (clean.charAt(i + 3) !== "=" && e4 !== undefined) {
      var c3 = ((e3 & 3) << 6) | e4;
      bytes.push(String.fromCharCode(c3));
    }
  }
  targetFile.encoding = "BINARY";
  if (!targetFile.open("w")) throw new Error("Write error: " + targetFile.fsName);
  targetFile.write(bytes.join(""));
  targetFile.close();
  return targetFile;
}

function saerSafeName(str) {
  return (str || "default").replace(/[\\\\\\/:*?"<>|\\s]+/g, "_");
}

function saerResolveAsset(val, b64, profileName, lang) {
  var direct = new File(val);
  if (direct.exists) return direct;
  var cleanProf = saerSafeName(profileName);
  var folder = new Folder(Folder.userData.fsName + "/Saer_Assets/" + cleanProf);
  if (!folder.exists) folder.create();
  var fileName = val.replace(/^.*[\\\\\\/]/, "");
  var cached = new File(folder.fsName + "/" + fileName);
  if (cached.exists) return cached;
  if (b64 && b64.length > 0) {
    return saerDecodeB64ToFile(b64, cached);
  }
  throw new Error(saerL(lang, "Файл не найден: ", "File not found: ") + fileName);
}

function saerGetAssetFolder() {
  var i, root = app.project.rootFolder;
  for (i = 1; i <= root.numItems; i++) {
    if (root.item(i) instanceof FolderItem && root.item(i).name === "Saer_Assets") {
      return root.item(i);
    }
  }
  return app.project.items.addFolder("Saer_Assets");
}

function saerSaveSelectedPrecomp(lang) {
  var c = app.project.activeItem;
  if (!(c instanceof CompItem)) return encodeURIComponent("ERR:" + saerL(lang, "Открой композицию", "Open a composition"));
  var L = c.selectedLayers;
  if (!L.length || !(L[0].source instanceof CompItem)) {
    return encodeURIComponent("ERR:" + saerL(lang, "Выдели слой-прекомпоз", "Select a precomp layer"));
  }
  var compName = L[0].source.name;
  var outFolder = new Folder(Folder.userData.fsName + "/Saer_Assets/precomps");
  if (!outFolder.exists) outFolder.create();
  var safeName = saerSafeName(compName) + ".aep";
  var target = new File(outFolder.fsName + "/" + safeName);
  var origFile = app.project.file;
  app.project.save(target);
  if (origFile && origFile.exists) {
    try { app.project.save(origFile); } catch (ignore) {}
  }
  return encodeURIComponent("OK|" + target.fsName + "|" + compName);
}

function saerListEffects() {
  try {
    var out = [];
    var seen = {};
    var arr = app.effects;
    for (var i = 0; i < arr.length; i++) {
      var ef = arr[i];
      if (!ef || !ef.matchName) continue;
      if (!ef.category || ef.category === "") continue;
      if (seen[ef.matchName]) continue;
      seen[ef.matchName] = true;
      var dn = (ef.displayName || ef.matchName).replace(/[\\r\\n|]+/g, " ");
      var mn = ef.matchName.replace(/[\\r\\n|]+/g, " ");
      var cat = (ef.category || "").replace(/[\\r\\n|]+/g, " ");
      out.push(dn + "|" + mn + "|" + cat);
    }
    return encodeURIComponent(out.join("\\n"));
  } catch (e) {
    return "";
  }
}

function saerGrabSelectedEffect(lang) {
  try {
    var c = app.project.activeItem;
    if (!(c instanceof CompItem)) return encodeURIComponent("ERR:" + saerL(lang, "Открой композицию", "Open a composition"));
    var fx = null;
    var sp = c.selectedProperties;
    for (var i = 0; i < sp.length; i++) {
      var p = sp[i];
      if (p.isEffect) { fx = p; break; }
      if (p.parentProperty && p.parentProperty.isEffect) { fx = p.parentProperty; break; }
    }
    if (!fx && c.selectedLayers.length > 0) {
      var parade = c.selectedLayers[0].property("ADBE Effect Parade");
      if (parade && parade.numProperties > 0) {
        fx = parade.property(parade.numProperties);
      }
    }
    if (!fx) return encodeURIComponent("ERR:" + saerL(lang, "Выдели эффект на слое в AE", "Select an effect on a layer in AE"));
    return encodeURIComponent("OK|" + fx.name + "|" + fx.matchName);
  } catch (e) {
    return encodeURIComponent("ERR:" + e.message);
  }
}

function saerGrabSelectedExpr(lang) {
  try {
    var c = app.project.activeItem;
    if (!(c instanceof CompItem)) return encodeURIComponent("ERR:" + saerL(lang, "Открой композицию", "Open a composition"));
    var sp = c.selectedProperties;
    var target = null;
    var firstProp = null;
    for (var i = 0; i < sp.length; i++) {
      var p = sp[i];
      if (p.propertyType === PropertyType.PROPERTY) {
        if (!firstProp) firstProp = p;
        if (p.canSetExpression && p.expression && p.expression !== "") {
          target = p;
          break;
        }
      }
    }
    if (!target && firstProp && firstProp.numKeys >= 2) {
      var eIn = firstProp.keyInTemporalEase(1)[0];
      var eOut = firstProp.keyOutTemporalEase(1)[0];
      var infIn = Math.round(eIn.influence || 33);
      var infOut = Math.round(eOut.influence || 33);
      return encodeURIComponent("OK|" + firstProp.name + " Ease|// Keyframe Ease " + infIn + "/" + infOut + "\\nvalue;");
    }
    if (!target) {
      return encodeURIComponent("ERR:" + saerL(lang, "Выдели свойство с Expression в AE", "Select a property with an Expression in AE"));
    }
    return encodeURIComponent("OK|" + target.name + "|" + target.expression);
  } catch (e) {
    return encodeURIComponent("ERR:" + e.message);
  }
}

var saerCopiedEase = null;

function saerFindEffectMatchName(query) {
  var q = (query || "").replace(/^\\s+|\\s+$/g, "").toLowerCase();
  if (!q) return null;
  var arr = app.effects;
  var i, ef, partial = null;
  for (i = 0; i < arr.length; i++) {
    ef = arr[i];
    if (!ef || !ef.matchName) continue;
    var mn = ef.matchName.toLowerCase();
    var dn = (ef.displayName || "").toLowerCase();
    if (mn === q || dn === q) return ef.matchName;
    if (!partial && (mn.indexOf(q) >= 0 || dn.indexOf(q) >= 0)) {
      if (ef.category && ef.category !== "") partial = ef.matchName;
    }
  }
  return partial;
}

var EX = {
  BOUNCE: "// Saer Bounce\\namp = 0.05;\\nfreq = 3.0;\\ndecay = 5.0;\\nn = 0;\\nif (numKeys > 0) {\\n  n = nearestKey(time).index;\\n  if (key(n).time > time) n--;\\n}\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }",
  TASTY: "// Saer TASTY Bounce\\namp = 0.09;\\nfreq = 2.5;\\ndecay = 4.0;\\nn = 0;\\nif (numKeys > 0) {\\n  n = nearestKey(time).index;\\n  if (key(n).time > time) n--;\\n}\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }",
  BOUNCE_SOFT: "// Saer Soft Bounce\\namp = 0.03;\\nfreq = 2.0;\\ndecay = 6.0;\\nn = 0;\\nif (numKeys > 0) {\\n  n = nearestKey(time).index;\\n  if (key(n).time > time) n--;\\n}\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }"
};

function saerIsNumericProp(p) {
  if (!p || p.propertyType !== PropertyType.PROPERTY || !p.canSetExpression) return false;
  try {
    var vt = p.propertyValueType;
    if (vt === PropertyValueType.SHAPE || vt === PropertyValueType.TEXT_DOCUMENT || vt === PropertyValueType.MARKER || vt === PropertyValueType.NO_VALUE || vt === PropertyValueType.CUSTOM_VALUE || vt === PropertyValueType.LAYER_INDEX || vt === PropertyValueType.MASK_INDEX) {
      return false;
    }
  } catch (e) {}
  return true;
}

function saerApplyExprInGroup(g, code, onlyKeyed) {
  var count = 0;
  for (var i = 1; i <= g.numProperties; i++) {
    var p = g.property(i);
    if (p.propertyType === PropertyType.PROPERTY) {
      if (saerIsNumericProp(p) && (!onlyKeyed || p.numKeys > 0)) {
        try { p.expression = code; count++; } catch (e) {}
      }
    } else {
      count += saerApplyExprInGroup(p, code, onlyKeyed);
    }
  }
  return count;
}

function tr(l, n) { return l.property("ADBE Transform Group").property(n); }
function put(p, v, t) { if (p.numKeys) p.setValueAtTime(t, v); else p.setValue(v); }

function noExpr(g) {
  for (var i = 1; i <= g.numProperties; i++) {
    var p = g.property(i);
    if (p.propertyType === PropertyType.PROPERTY) {
      if (p.canSetExpression && p.expression !== "") p.expression = "";
    } else {
      noExpr(p);
    }
  }
}

function anchorPointMove(c, l, rx, ry, lang) {
  var r = l.sourceRectAtTime(c.time, false);
  var a = tr(l, "ADBE Anchor Point");
  var p = tr(l, "ADBE Position");
  if (a.numKeys || p.numKeys || p.dimensionsSeparated) {
    throw new Error(saerL(lang, "Anchor/Position с ключами или раздельный: пропущено", "Anchor/Position has keys or separated dimensions"));
  }
  var o = a.value;
  var n = [r.left + r.width * rx, r.top + r.height * ry];
  if (o.length > 2) n.push(o[2]);
  var s = tr(l, "ADBE Scale").value;
  var g = tr(l, "ADBE Rotate Z").value * Math.PI / 180;
  var x = (n[0] - o[0]) * s[0] / 100;
  var y = (n[1] - o[1]) * s[1] / 100;
  var v = p.value;
  v[0] += x * Math.cos(g) - y * Math.sin(g);
  v[1] += x * Math.sin(g) + y * Math.cos(g);
  a.setValue(n);
  p.setValue(v);
}

function findEndMarkerTime(l, fallbackDuration) {
  var m = l.property("ADBE Marker");
  if (m && m.numKeys > 0) {
    for (var i = 1; i <= m.numKeys; i++) {
      var cm = m.keyValue(i).comment.toLowerCase();
      if (cm === "конец" || cm === "end") {
        return m.keyTime(i);
      }
    }
  }
  return Math.min(l.outPoint, l.inPoint + fallbackDuration);
}

function applyTextAnimation(c, l, mode, lang) {
  if (!(l instanceof TextLayer)) throw new Error(saerL(lang, "Выбери текстовый слой", "Select a text layer"));
  var A = l.property("ADBE Text Properties").property("ADBE Text Animators");
  var endT = findEndMarkerTime(l, 0.7);
  var startT = l.inPoint;
  if (endT <= startT) endT = startT + 0.6;

  if (mode === "flickerText" || mode === "flickerFast" || mode === "flickerOut") {
    A.addProperty("ADBE Text Animator");
    var aIdx = A.numProperties;
    A.property(aIdx).name = "Saer Flicker";
    var aProps = A.property(aIdx).property("ADBE Text Animator Properties");
    aProps.addProperty("ADBE Text Opacity").setValue(0);
    A.property(aIdx).property("ADBE Text Selectors").addProperty("ADBE Text Selector");
    var fps = mode === "flickerFast" ? 24 : 12;
    var expr;
    if (mode === "flickerOut") {
      expr = "posterizeTime(" + fps + "); var endT=outPoint; try{var m=thisLayer.marker; for(var i=1;i<=m.numKeys;i++){var cm=m.key(i).comment.toLowerCase(); if(cm=='конец'||cm=='end'){endT=m.key(i).time;break;}}}catch(e){}; (time>=endT && random()<0.65) ? 0 : 100;";
    } else {
      expr = "posterizeTime(" + fps + "); var endT=inPoint+0.6; try{var m=thisLayer.marker; for(var i=1;i<=m.numKeys;i++){var cm=m.key(i).comment.toLowerCase(); if(cm=='конец'||cm=='end'){endT=m.key(i).time;break;}}}catch(e){}; (time<endT && random()<0.5) ? 0 : 100;";
    }
    A.property(aIdx).property("ADBE Text Animator Properties").property("ADBE Text Opacity").expression = expr;
    return;
  }

  var dirX = 0, dirY = 0;
  var dist = mode === "echoUpLong" ? 180 : 90;
  if (mode === "echoUp" || mode === "echoUpLong") dirY = dist;
  else if (mode === "echoDown") dirY = -dist;
  else if (mode === "echoRight") dirX = -dist;
  else if (mode === "echoLeft") dirX = dist;

  A.addProperty("ADBE Text Animator");
  var eIdx = A.numProperties;
  A.property(eIdx).name = "Saer " + mode;
  var props = A.property(eIdx).property("ADBE Text Animator Properties");
  props.addProperty("ADBE Text Position").setValue([dirX, dirY]);
  props.addProperty("ADBE Text Opacity").setValue(0);
  A.property(eIdx).property("ADBE Text Selectors").addProperty("ADBE Text Selector");
  var st = A.property(eIdx).property("ADBE Text Selectors").property(1).property("ADBE Text Percent Start");
  st.setValueAtTime(startT, 0);
  st.setValueAtTime(endT, 100);
  var easeIn = new KeyframeEase(0, 75);
  var easeOut = new KeyframeEase(0, 20);
  st.setTemporalEaseAtKey(1, [easeOut], [easeIn]);
  st.setTemporalEaseAtKey(2, [easeIn], [easeOut]);

  var echo = l.property("ADBE Effect Parade").addProperty("ADBE Echo");
  echo.property(1).setValue(-0.025);
  echo.property(2).setValue(mode === "echoUpLong" ? 8 : 4);
  echo.property(4).setValue(0.65);
}

function applyEaseSelected(c, inInf, outInf, isLinear) {
  var props = c.selectedProperties;
  var easeIn = new KeyframeEase(0, inInf);
  var easeOut = new KeyframeEase(0, outInf);
  for (var i = 0; i < props.length; i++) {
    var p = props[i];
    if (p.propertyType === PropertyType.PROPERTY && p.selectedKeys && p.selectedKeys.length > 0) {
      for (var k = 0; k < p.selectedKeys.length; k++) {
        var idx = p.selectedKeys[k];
        if (isLinear) {
          p.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        } else {
          var dims = p.keyInTemporalEase(idx).length;
          var arrIn = [], arrOut = [];
          for (var d = 0; d < dims; d++) { arrIn.push(easeIn); arrOut.push(easeOut); }
          p.setTemporalEaseAtKey(idx, arrIn, arrOut);
        }
      }
    }
  }
}

function act(c, k, L, lang) {
  var i, l;
  if (k === "cam" || k === "camDof") {
    var cx = c.width / 2;
    var cy = c.height / 2;
    var zoom30 = (30 / 36) * c.width;
    var cam = c.layers.addCamera("Camera", [cx, cy]);
    cam.autoOrient = AutoOrientType.CAMERA_OR_POINT_OF_INTEREST;
    var camOpts = cam.property("ADBE Camera Options Group");
    camOpts.property("ADBE Camera Zoom").setValue(zoom30);
    if (k === "camDof") {
      camOpts.property("ADBE Camera Depth of Field").setValue(1);
      camOpts.property("ADBE Camera Focus Distance").setValue(zoom30);
      camOpts.property("ADBE Camera Aperture").setValue(35);
    } else {
      camOpts.property("ADBE Camera Depth of Field").setValue(0);
    }
    var n = c.layers.addNull();
    n.name = "CAM CTRL";
    try { n.moveToBeginning(); } catch (mvCamErr) {}
    n.threeDLayer = true;
    n.inPoint = 0;
    n.outPoint = c.duration;
    tr(n, "ADBE Anchor Point").setValue([50, 50, 0]);
    tr(n, "ADBE Position").setValue([cx, cy, 0]);
    tr(n, "ADBE Orientation").setValue([0, 0, 0]);
    tr(n, "ADBE Rotate X").setValue(0);
    tr(n, "ADBE Rotate Y").setValue(0);
    tr(n, "ADBE Rotate Z").setValue(0);

    tr(cam, "ADBE Orientation").setValue([0, 0, 0]);
    tr(cam, "ADBE Rotate X").setValue(0);
    tr(cam, "ADBE Rotate Y").setValue(0);
    tr(cam, "ADBE Rotate Z").setValue(0);
    cam.parent = n;
    var ap = tr(n, "ADBE Anchor Point").value;
    tr(cam, "ADBE Anchor Point").setValue([ap[0], ap[1], 0]);
    tr(cam, "ADBE Position").setValue([ap[0], ap[1], -zoom30]);
    return;
  }
  if (k === "adj" || k === "adjFull") {
    l = c.layers.addSolid([1, 1, 1], "Adjustment", c.width, c.height, c.pixelAspect, c.duration);
    l.adjustmentLayer = true;
    if (L.length && k !== "adjFull") {
      l.moveBefore(L[0]);
      l.inPoint = L[0].inPoint;
      l.outPoint = L[0].outPoint;
    }
    return;
  }
  if (k === "nul" || k === "nulSel" || k === "nulCam") {
    var m = c.layers.addNull();
    var cxN = c.width / 2;
    var cyN = c.height / 2;
    m.threeDLayer = true;
    m.inPoint = 0;
    m.outPoint = c.duration;
    tr(m, "ADBE Anchor Point").setValue([50, 50, 0]);
    tr(m, "ADBE Orientation").setValue([0, 0, 0]);
    tr(m, "ADBE Rotate X").setValue(0);
    tr(m, "ADBE Rotate Y").setValue(0);
    tr(m, "ADBE Rotate Z").setValue(0);

    if (k === "nulCam") {
      m.name = "CAM ORBIT NULL";
      tr(m, "ADBE Position").setValue([cxN, cyN, 0]);
      try { m.moveToBeginning(); } catch (mvTopErr) {}
      var targetCam = null;
      for (i = 0; i < L.length; i++) {
        if (L[i] instanceof CameraLayer) { targetCam = L[i]; break; }
      }
      if (!targetCam && c.activeCamera) targetCam = c.activeCamera;
      if (!targetCam) {
        for (i = 1; i <= c.numLayers; i++) {
          if (c.layer(i) instanceof CameraLayer) { targetCam = c.layer(i); break; }
        }
      }
      if (targetCam) {
        try { targetCam.setParentWithJump(m); } catch (pErr) { targetCam.parent = m; }
      }
      return;
    }

    var topSel = null;
    if (L.length > 0) {
      topSel = L[0];
      for (i = 1; i < L.length; i++) {
        if (L[i].index < topSel.index) topSel = L[i];
      }
    }

    if (k === "nulSel" && L.length > 0) {
      m.name = "Null Selection";
      var sx = 0, sy = 0, minInN = L[0].inPoint, maxOutN = L[0].outPoint;
      for (i = 0; i < L.length; i++) {
        var q = tr(L[i], "ADBE Position").value;
        sx += q[0]; sy += q[1];
        if (L[i].inPoint < minInN) minInN = L[i].inPoint;
        if (L[i].outPoint > maxOutN) maxOutN = L[i].outPoint;
      }
      m.inPoint = minInN;
      m.outPoint = maxOutN;
      tr(m, "ADBE Position").setValue([sx / L.length, sy / L.length, 0]);
      try { m.moveBefore(topSel); } catch (mvSelErr) {}
      for (i = 0; i < L.length; i++) {
        try { L[i].setParentWithJump(m); } catch (ep1) { L[i].parent = m; }
      }
      return;
    }

    m.name = "Null CTRL";
    tr(m, "ADBE Position").setValue([cxN, cyN, 0]);
    if (L.length > 0) {
      try { m.moveBefore(topSel); } catch (mvNullErr) {}
      for (i = 0; i < L.length; i++) {
        try { L[i].setParentWithJump(m); } catch (ep2) { L[i].parent = m; }
      }
    }
    return;
  }
  if (k === "switchAdv3d") {
    try { c.renderer = "ADBE Advanced 3D"; } catch (rAdv) { try { c.renderer = "Advanced 3D"; } catch (rAdv2) {} }
    return;
  }
  if (k === "switchClassic3d") {
    try { c.renderer = "ADBE Classic 3D"; } catch (rCls) { try { c.renderer = "Classic 3D"; } catch (rCls2) {} }
    return;
  }
  if (k === "workArea" || k === "workAreaReset") {
    if (k === "workAreaReset" || !L.length) {
      c.workAreaStart = 0;
      c.workAreaDuration = c.duration;
      return;
    }
    var waMin = L[0].inPoint, waMax = L[0].outPoint;
    for (i = 1; i < L.length; i++) {
      if (L[i].inPoint < waMin) waMin = L[i].inPoint;
      if (L[i].outPoint > waMax) waMax = L[i].outPoint;
    }
    if (waMin < 0) waMin = 0;
    if (waMax > c.duration) waMax = c.duration;
    c.workAreaStart = waMin;
    c.workAreaDuration = Math.max(c.frameDuration, waMax - waMin);
    return;
  }
  if (k === "addRender") {
    var rqItem = app.project.renderQueue.items.add(c);
    try { rqItem.render = true; } catch (eRq) {}
    return;
  }
  if (k === "saveFrame") {
    var safeCompNm = String(c.name || "Comp").replace(/[\\\\\\/:*?"<>|]+/g, "_");
    var fDef = new File(Folder.desktop.fsName + "/" + safeCompNm + ".png");
    var fPng = fDef.saveDlg(saerL(lang, "Сохранить кадр PNG", "Save Frame PNG"), "PNG:*.png");
    if (fPng) {
      if (!/\\.png$/i.test(fPng.fsName)) fPng = new File(fPng.fsName + ".png");
      c.saveFrameToPng(c.time, fPng);
    }
    return;
  }
  if (k === "tidyProject") {
    var rootItems = [];
    for (i = 1; i <= app.project.numItems; i++) {
      var pItm = app.project.item(i);
      if (pItm.parentFolder === app.project.rootFolder) rootItems.push(pItm);
    }
    var ensureFld = function(nm) {
      for (var fi = 1; fi <= app.project.numItems; fi++) {
        var fIt = app.project.item(fi);
        if (fIt instanceof FolderItem && fIt.name === nm && fIt.parentFolder === app.project.rootFolder) return fIt;
      }
      return app.project.items.addFolder(nm);
    };
    var fComps = null, fFoot = null, fAudio = null, fSolids = null;
    for (i = 0; i < rootItems.length; i++) {
      var ri = rootItems[i];
      if (ri instanceof FolderItem || ri === c) continue;
      if (ri instanceof CompItem) {
        if (!fComps) fComps = ensureFld("_Precomps");
        ri.parentFolder = fComps;
      } else if (ri instanceof FootageItem) {
        if (ri.mainSource instanceof SolidSource) {
          if (!fSolids) fSolids = ensureFld("_Solids");
          ri.parentFolder = fSolids;
        } else if (!ri.hasVideo && ri.hasAudio) {
          if (!fAudio) fAudio = ensureFld("_Audio");
          ri.parentFolder = fAudio;
        } else {
          if (!fFoot) fFoot = ensureFld("_Footage");
          ri.parentFolder = fFoot;
        }
      }
    }
    return;
  }
  if (k === "mirrorKeys" || k === "cloneKeys") {
    var kProps = c.selectedProperties;
    var kDone = 0;
    for (i = 0; i < kProps.length; i++) {
      var kp = kProps[i];
      if (kp.propertyType !== PropertyType.PROPERTY || !kp.selectedKeys || kp.selectedKeys.length === 0) continue;
      var ks = [];
      for (var kj = 0; kj < kp.selectedKeys.length; kj++) ks.push(kp.selectedKeys[kj]);
      ks.sort(function(a, b) { return a - b; });
      if (k === "mirrorKeys" && ks.length < 2) continue;
      var snaps = [];
      for (kj = 0; kj < ks.length; kj++) {
        var idxK = ks[kj];
        var sObj = {
          time: kp.keyTime(idxK),
          val: kp.keyValue(idxK),
          inType: null, outType: null, inEase: null, outEase: null
        };
        try {
          sObj.inType = kp.keyInInterpolationType(idxK);
          sObj.outType = kp.keyOutInterpolationType(idxK);
          sObj.inEase = kp.keyInTemporalEase(idxK);
          sObj.outEase = kp.keyOutTemporalEase(idxK);
        } catch (eKS) {}
        snaps.push(sObj);
      }
      if (k === "mirrorKeys") {
        for (kj = 0; kj < ks.length; kj++) {
          var dstIdx = ks[kj];
          var srcSnap = snaps[snaps.length - 1 - kj];
          try { kp.setValueAtKey(dstIdx, srcSnap.val); } catch (eMV) {}
          try {
            if (srcSnap.outType !== null && srcSnap.inType !== null) {
              kp.setInterpolationTypeAtKey(dstIdx, srcSnap.outType, srcSnap.inType);
            }
            if (srcSnap.outEase && srcSnap.inEase) {
              var revIn = [], revOut = [];
              for (var d1 = 0; d1 < srcSnap.outEase.length; d1++) {
                revIn.push(new KeyframeEase(-srcSnap.outEase[d1].speed, Math.max(0.1, Math.min(100, srcSnap.outEase[d1].influence))));
              }
              for (var d2 = 0; d2 < srcSnap.inEase.length; d2++) {
                revOut.push(new KeyframeEase(-srcSnap.inEase[d2].speed, Math.max(0.1, Math.min(100, srcSnap.inEase[d2].influence))));
              }
              kp.setTemporalEaseAtKey(dstIdx, revIn, revOut);
            }
          } catch (eME) {}
        }
        kDone++;
      } else {
        var baseKT = snaps[0].time;
        for (kj = 0; kj < snaps.length; kj++) {
          var cs = snaps[kj];
          var newT = c.time + (cs.time - baseKT);
          var newIdx = kp.addKey(newT);
          try { kp.setValueAtKey(newIdx, cs.val); } catch (eCV) {}
          try {
            if (cs.inType !== null && cs.outType !== null) kp.setInterpolationTypeAtKey(newIdx, cs.inType, cs.outType);
            if (cs.inEase && cs.outEase) kp.setTemporalEaseAtKey(newIdx, cs.inEase, cs.outEase);
          } catch (eCE) {}
        }
        kDone++;
      }
    }
    if (!kDone) {
      throw new Error(k === "mirrorKeys"
        ? saerL(lang, "Выдели от 2 ключей на свойстве", "Select at least 2 keyframes")
        : saerL(lang, "Выдели ключи для копирования", "Select keyframes to clone"));
    }
    return;
  }
  if (k === "easeCopy") {
    var cProps = c.selectedProperties;
    var copiedOk = false;
    for (i = 0; i < cProps.length; i++) {
      var cp = cProps[i];
      if (cp.propertyType === PropertyType.PROPERTY && cp.selectedKeys && cp.selectedKeys.length > 0) {
        var ck = cp.selectedKeys[0];
        saerCopiedEase = {
          inEase: cp.keyInTemporalEase(ck),
          outEase: cp.keyOutTemporalEase(ck),
          inType: cp.keyInInterpolationType(ck),
          outType: cp.keyOutInterpolationType(ck)
        };
        copiedOk = true;
        break;
      }
    }
    if (!copiedOk) throw new Error(saerL(lang, "Выдели ключ на таймлайне AE", "Select a keyframe on the timeline"));
    return;
  }
  if (k === "easePaste") {
    if (!saerCopiedEase) throw new Error(saerL(lang, "Сначала скопируй Ease (Copy Ease)", "Copy Ease first"));
    var pProps = c.selectedProperties;
    var pastedCount = 0;
    for (i = 0; i < pProps.length; i++) {
      var pp = pProps[i];
      if (pp.propertyType === PropertyType.PROPERTY && pp.selectedKeys && pp.selectedKeys.length > 0) {
        for (var pk = 0; pk < pp.selectedKeys.length; pk++) {
          var pidx = pp.selectedKeys[pk];
          try { pp.setInterpolationTypeAtKey(pidx, saerCopiedEase.inType, saerCopiedEase.outType); } catch (eIt) {}
          try {
            var dimLen = pp.keyInTemporalEase(pidx).length;
            var inArr = [], outArr = [];
            for (var dd = 0; dd < dimLen; dd++) {
              var srcIn = saerCopiedEase.inEase[Math.min(dd, saerCopiedEase.inEase.length - 1)];
              var srcOut = saerCopiedEase.outEase[Math.min(dd, saerCopiedEase.outEase.length - 1)];
              inArr.push(new KeyframeEase(srcIn.speed, Math.max(0.1, Math.min(100, srcIn.influence))));
              outArr.push(new KeyframeEase(srcOut.speed, Math.max(0.1, Math.min(100, srcOut.influence))));
            }
            pp.setTemporalEaseAtKey(pidx, inArr, outArr);
            pastedCount++;
          } catch (eTe) {}
        }
      }
    }
    if (!pastedCount) throw new Error(saerL(lang, "Выдели ключи для вставки Ease", "Select keyframes to paste Ease"));
    return;
  }
  if (k === "ease75") { applyEaseSelected(c, 75, 75, false); return; }
  if (k === "easeSnapIn") { applyEaseSelected(c, 85, 15, false); return; }
  if (k === "easeSmoothOut") { applyEaseSelected(c, 15, 85, false); return; }
  if (k === "easeExpo") { applyEaseSelected(c, 88, 12, false); return; }
  if (k === "easeLinear") { applyEaseSelected(c, 33, 33, true); return; }

  if (!L.length) throw new Error(saerL(lang, "Выбери слой", "Select a layer"));

  if (k === "staggerSeq") {
    var curEnd = L[0].inPoint;
    for (i = 0; i < L.length; i++) {
      var seqDur = L[i].outPoint - L[i].inPoint;
      L[i].startTime += (curEnd - L[i].inPoint);
      curEnd = L[i].inPoint + seqDur;
    }
    return;
  }
  if (k === "stagger2" || k === "stagger4" || k === "stagger8") {
    var step = k === "stagger2" ? 2 : (k === "stagger8" ? 8 : 4);
    var fd = c.frameDuration;
    for (i = 0; i < L.length; i++) {
      L[i].startTime += i * step * fd;
    }
    return;
  }
  if (k === "toggleMB") {
    c.motionBlur = true;
    var targetMB = !L[0].motionBlur;
    for (i = 0; i < L.length; i++) L[i].motionBlur = targetMB;
    return;
  }
  if (k === "toggleSolo") {
    var targetSolo = !L[0].solo;
    for (i = 0; i < L.length; i++) L[i].solo = targetSolo;
    return;
  }
  if (k === "toggleLock") {
    var targetLock = !L[0].locked;
    for (i = 0; i < L.length; i++) L[i].locked = targetLock;
    return;
  }
  if (k === "reverseLayer") {
    var cmdRev = 0;
    try { cmdRev = app.findMenuCommandId("Time-Reverse Layer"); } catch (eRv1) {}
    if (!cmdRev) { try { cmdRev = app.findMenuCommandId("Обратить слой по времени"); } catch (eRv2) {} }
    if (!cmdRev) cmdRev = 2135;
    try {
      app.executeCommand(cmdRev);
    } catch (eRv3) {
      for (i = 0; i < L.length; i++) {
        try {
          if (L[i].canSetTimeRemapEnabled && !L[i].timeRemapEnabled) {
            L[i].timeRemapEnabled = true;
            var trProp = L[i].property("ADBE Time Remapping");
            if (trProp && trProp.numKeys >= 2) {
              var v1 = trProp.keyValue(1), v2 = trProp.keyValue(2);
              trProp.setValueAtKey(1, v2);
              trProp.setValueAtKey(2, v1);
            }
          }
        } catch (eRv4) {}
      }
    }
    return;
  }
  if (k === "toggle3d") {
    var target3d = !L[0].threeDLayer;
    for (i = 0; i < L.length; i++) {
      try { L[i].threeDLayer = target3d; } catch (e3d) {}
    }
    return;
  }
  if (k === "split") {
    for (i = L.length - 1; i >= 0; i--) {
      var sl = L[i];
      if (c.time > sl.inPoint + c.frameDuration * 0.5 && c.time < sl.outPoint - c.frameDuration * 0.5) {
        var dupSl = sl.duplicate();
        dupSl.moveBefore(sl);
        sl.outPoint = c.time;
        dupSl.inPoint = c.time;
        sl.selected = false;
        dupSl.selected = true;
      }
    }
    return;
  }

  if (k === "preEach" || k === "preAll") {
    var ids = [];
    for (i = 0; i < L.length; i++) ids.push(L[i].index);
    if (k === "preAll") c.layers.precompose(ids, "Precomp " + new Date().getTime(), true);
    else for (i = 0; i < ids.length; i++) c.layers.precompose([ids[i]], c.layer(ids[i]).name + " comp", true);
    return;
  }
  if (k === "distributeX") {
    var dxLayers = [];
    for (i = 0; i < L.length; i++) {
      if (!(L[i] instanceof CameraLayer) && !(L[i] instanceof LightLayer)) dxLayers.push(L[i]);
    }
    if (dxLayers.length < 2) throw new Error(saerL(lang, "Выдели 2+ слоя для распределения", "Select 2+ layers to distribute"));
    dxLayers.sort(function(a, b) { return tr(a, "ADBE Position").value[0] - tr(b, "ADBE Position").value[0]; });
    var minDX = tr(dxLayers[0], "ADBE Position").value[0];
    var maxDX = tr(dxLayers[dxLayers.length - 1], "ADBE Position").value[0];
    if (Math.abs(maxDX - minDX) < 1) { minDX = c.width * 0.2; maxDX = c.width * 0.8; }
    for (i = 0; i < dxLayers.length; i++) {
      var dp = tr(dxLayers[i], "ADBE Position");
      var dv = dp.value;
      var nx = minDX + (i * (maxDX - minDX)) / (dxLayers.length - 1);
      put(dp, dxLayers[i].threeDLayer && dv.length > 2 ? [nx, dv[1], dv[2]] : [nx, dv[1]], c.time);
    }
    return;
  }

  for (i = 0; i < L.length; i++) {
    l = L[i];
    if (k === "overshootPop") {
      if (l instanceof CameraLayer || l instanceof LightLayer) continue;
      var scP = tr(l, "ADBE Scale");
      var baseSc = scP.value;
      var is3 = l.threeDLayer && baseSc.length > 2;
      var zSc = is3 ? [0, 0, 0] : [0, 0];
      var overSc = is3 ? [baseSc[0] * 1.12, baseSc[1] * 1.12, baseSc[2] * 1.12] : [baseSc[0] * 1.12, baseSc[1] * 1.12];
      var t0 = c.time, t1 = t0 + 6 * c.frameDuration, t2 = t0 + 12 * c.frameDuration;
      scP.setValueAtTime(t0, zSc);
      scP.setValueAtTime(t1, overSc);
      scP.setValueAtTime(t2, baseSc);
      var popEase = new KeyframeEase(0, 75);
      var kTimes = [t0, t1, t2];
      for (var pki = 0; pki < kTimes.length; pki++) {
        try {
          var ki = scP.nearestKeyIndex(kTimes[pki]);
          var dimsP = scP.keyInTemporalEase(ki).length;
          var eArr = [];
          for (var pd = 0; pd < dimsP; pd++) eArr.push(popEase);
          scP.setTemporalEaseAtKey(ki, eArr, eArr);
        } catch (ePop) {}
      }
    }
    if (k === "motionTile300" || k === "motionTile400" || k === "motionTile200") {
      if (l instanceof CameraLayer || l instanceof LightLayer) continue;
      var tilePct = k === "motionTile400" ? 400 : (k === "motionTile200" ? 200 : 300);
      var tParade = l.property("ADBE Effect Parade");
      if (tParade) {
        var tileFx = null;
        for (var ti = 1; ti <= tParade.numProperties; ti++) {
          if (tParade.property(ti).matchName === "ADBE Tile") { tileFx = tParade.property(ti); break; }
        }
        if (!tileFx && tParade.canAddProperty("ADBE Tile")) tileFx = tParade.addProperty("ADBE Tile");
        if (tileFx) {
          try { (tileFx.property("ADBE Tile-0004") || tileFx.property(4)).setValue(tilePct); } catch (et1) {}
          try { (tileFx.property("ADBE Tile-0005") || tileFx.property(5)).setValue(tilePct); } catch (et2) {}
          try { (tileFx.property("ADBE Tile-0006") || tileFx.property(6)).setValue(1); } catch (et3) {}
        }
      }
    }
    if (k === "alignCenter" || k === "alignX" || k === "alignY") {
      if (l instanceof CameraLayer || l instanceof LightLayer) continue;
      var pAl = tr(l, "ADBE Position");
      var pvAl = pAl.value;
      var anAl = tr(l, "ADBE Anchor Point").value;
      var scAl = tr(l, "ADBE Scale").value;
      var tx = c.width / 2, ty = c.height / 2;
      try {
        var srAl = l.sourceRectAtTime(c.time, false);
        if (srAl && srAl.width > 0 && srAl.height > 0) {
          tx = c.width / 2 - (srAl.left + srAl.width / 2 - anAl[0]) * (scAl[0] / 100);
          ty = c.height / 2 - (srAl.top + srAl.height / 2 - anAl[1]) * (scAl[1] / 100);
        }
      } catch (eAlS) {}
      var outAl = l.threeDLayer && pvAl.length > 2
        ? [k === "alignY" ? pvAl[0] : tx, k === "alignX" ? pvAl[1] : ty, pvAl[2]]
        : [k === "alignY" ? pvAl[0] : tx, k === "alignX" ? pvAl[1] : ty];
      put(pAl, outAl, c.time);
    }
    if (k === "textBox") {
      if (l instanceof CameraLayer || l instanceof LightLayer) continue;
      var sh = c.layers.addShape();
      var baseNm = String(l.name || "Layer").replace(/[\\r\\n]+/g, " ");
      if (baseNm.length > 28) baseNm = baseNm.slice(0, 28);
      sh.name = baseNm + " Box";
      var rv = sh.property("ADBE Root Vectors Group");
      if (rv && rv.canAddProperty("ADBE Vector Group")) {
        rv.addProperty("ADBE Vector Group");
        sh.property("ADBE Root Vectors Group").property(1).name = "Box";
        var vg1 = sh.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group");
        if (vg1 && vg1.canAddProperty("ADBE Vector Shape - Rect")) {
          vg1.addProperty("ADBE Vector Shape - Rect");
        }
        var vg2 = sh.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group");
        if (vg2 && vg2.canAddProperty("ADBE Vector Graphic - Fill")) {
          vg2.addProperty("ADBE Vector Graphic - Fill");
        }
      }
      var freshVecs = sh.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group");
      var rectProp = freshVecs.property("ADBE Vector Shape - Rect");
      var fillProp = freshVecs.property("ADBE Vector Graphic - Fill");
      if (rectProp) {
        var rSize = rectProp.property("ADBE Vector Rect Size");
        var rPos = rectProp.property("ADBE Vector Rect Position");
        var rRnd = rectProp.property("ADBE Vector Rect Roundness");
        if (rSize) rSize.setValue([200, 80]);
        if (rPos) rPos.setValue([0, 0]);
        if (rRnd) rRnd.setValue(18);
      }
      if (fillProp) {
        var fCol = fillProp.property("ADBE Vector Fill Color");
        if (fCol) fCol.setValue([0.09, 0.45, 0.92, 1]);
      }
      try {
        sh.threeDLayer = !!l.threeDLayer;
        var sIn = Math.min(l.inPoint, l.outPoint);
        var sOut = Math.max(l.inPoint, l.outPoint);
        if (sOut > sIn) {
          if (sIn >= sh.outPoint) { sh.outPoint = sOut; sh.inPoint = sIn; }
          else { sh.inPoint = sIn; sh.outPoint = sOut; }
        }
        sh.moveAfter(l);
        sh.parent = l;
        tr(sh, "ADBE Anchor Point").setValue(sh.threeDLayer ? [0, 0, 0] : [0, 0]);
        tr(sh, "ADBE Position").setValue(sh.threeDLayer ? [0, 0, 0] : [0, 0]);
        tr(sh, "ADBE Scale").setValue(sh.threeDLayer ? [100, 100, 100] : [100, 100]);
      } catch (eTb) {}
      var finalRect = sh.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("ADBE Vector Shape - Rect");
      if (finalRect) {
        var szProp = finalRect.property("ADBE Vector Rect Size");
        var psProp = finalRect.property("ADBE Vector Rect Position");
        if (szProp && szProp.canSetExpression) {
          szProp.expression =
            'var pad = [48, 28];\\nvar w = value[0], h = value[1];\\ntry {\\n  var t = hasParent ? parent : thisComp.layer(index - 1);\\n  if (t && t.index !== index) {\\n    var r = t.sourceRectAtTime(time, false);\\n    if (r) { w = Math.max(4, r.width + pad[0]); h = Math.max(4, r.height + pad[1]); }\\n  }\\n} catch (e) {}\\n[w, h];';
        }
        if (psProp && psProp.canSetExpression) {
          psProp.expression =
            'var px = value[0], py = value[1];\\ntry {\\n  var t = hasParent ? parent : thisComp.layer(index - 1);\\n  if (t && t.index !== index) {\\n    var r = t.sourceRectAtTime(time, false);\\n    if (r) { px = r.left + r.width / 2; py = r.top + r.height / 2; }\\n  }\\n} catch (e) {}\\n[px, py];';
        }
      }
    }
    if (k === "trackMatte" || k === "trackMatteInv") {
      var matteTarget = null;
      if (L.length > 1 && i > 0) matteTarget = L[0];
      else if (L.length === 1 && l.index > 1) matteTarget = c.layer(l.index - 1);
      if (matteTarget && matteTarget !== l) {
        var tmType = (k === "trackMatteInv") ? TrackMatteType.ALPHA_INVERTED : TrackMatteType.ALPHA;
        try {
          if (typeof l.setTrackMatte === "function") l.setTrackMatte(matteTarget, tmType);
          else l.trackMatteType = tmType;
        } catch (eTm) {
          try { l.trackMatteType = tmType; } catch (eTm2) {}
        }
      }
    }
    if (k === "cropPrecomp" && (l.source instanceof CompItem)) {
      var subC = l.source;
      if (subC.numLayers > 0) {
        var cMin = subC.layer(1).inPoint, cMax = subC.layer(1).outPoint;
        for (var cj = 2; cj <= subC.numLayers; cj++) {
          var subL = subC.layer(cj);
          if (subL.inPoint < cMin) cMin = subL.inPoint;
          if (subL.outPoint > cMax) cMax = subL.outPoint;
        }
        var newDur = Math.max(subC.frameDuration * 2, cMax - cMin);
        for (cj = 1; cj <= subC.numLayers; cj++) {
          try { subC.layer(cj).startTime -= cMin; } catch (eCp) {}
        }
        subC.duration = newDur;
        var prevIn = l.inPoint, prevOut = l.outPoint;
        l.startTime += cMin;
        try { l.inPoint = Math.max(l.startTime, prevIn); } catch (eCpIn) {}
        try { l.outPoint = Math.min(l.startTime + newDur, prevOut); } catch (eCpOut) {}
      }
    }
    if (k === "unPrecomp" && (l.source instanceof CompItem)) {
      var uSub = l.source;
      var copiedMap = {};
      var parentPairs = [];
      for (var uj = 1; uj <= uSub.numLayers; uj++) {
        var origSub = uSub.layer(uj);
        var origWasLocked = origSub.locked;
        if (origWasLocked) origSub.locked = false;
        origSub.copyToComp(c);
        if (origWasLocked) origSub.locked = true;
        var pasted = c.layer(1);
        try { pasted.moveBefore(l); } catch (eMv) {}
        try { pasted.startTime += l.startTime; } catch (eSt) {}
        copiedMap[origSub.index] = pasted;
        if (origSub.parent) parentPairs.push([pasted, origSub.parent.index]);
        else if (l.parent) { try { pasted.parent = l.parent; } catch (ePr) {} }
      }
      for (var pj = 0; pj < parentPairs.length; pj++) {
        try {
          if (copiedMap[parentPairs[pj][1]]) parentPairs[pj][0].parent = copiedMap[parentPairs[pj][1]];
        } catch (ePr2) {}
      }
      l.enabled = false;
      l.selected = false;
    }
    if (k === "markerEnd") {
      var mk = new MarkerValue("конец");
      l.property("ADBE Marker").setValueAtTime(c.time, mk);
    }
    if (k === "markerClear") {
      var mp = l.property("ADBE Marker");
      for (var mi = mp.numKeys; mi >= 1; mi--) {
        var cm = mp.keyValue(mi).comment.toLowerCase();
        if (cm === "конец" || cm === "end") mp.removeKey(mi);
      }
    }
    if (k === "noexpr") noExpr(l);
    if (k === "dup" && l.source instanceof CompItem) l.replaceSource(l.source.duplicate(), false);
    if (k === "flip" || k === "flipY") {
      var s = tr(l, "ADBE Scale"), v, axis = k === "flipY" ? 1 : 0;
      if (s.numKeys) {
        for (var j = 1; j <= s.numKeys; j++) { v = s.keyValue(j); v[axis] *= -1; s.setValueAtKey(j, v); }
      } else { v = s.value; v[axis] *= -1; s.setValue(v); }
    }
    if (k === "resetTx") {
      try {
        var pR = tr(l, "ADBE Position");
        pR.setValue(l.threeDLayer ? [c.width / 2, c.height / 2, 0] : [c.width / 2, c.height / 2]);
      } catch (rPos) {}
      try { tr(l, "ADBE Scale").setValue(l.threeDLayer ? [100, 100, 100] : [100, 100]); } catch (rSc) {}
      try { tr(l, "ADBE Rotate Z").setValue(0); } catch (rRz) {}
      try { if (l.threeDLayer) { tr(l, "ADBE Orientation").setValue([0, 0, 0]); tr(l, "ADBE Rotate X").setValue(0); tr(l, "ADBE Rotate Y").setValue(0); } } catch (r3d) {}
      try { tr(l, "ADBE Opacity").setValue(100); } catch (rOp) {}
    }
    if (k === "anchorUp") anchorPointMove(c, l, 0.5, 0, lang);
    if (k === "anchorMid") anchorPointMove(c, l, 0.5, 0.5, lang);
    if (k === "anchorDown") anchorPointMove(c, l, 0.5, 1.0, lang);
    if (k === "snapStart") l.startTime += (c.time - l.inPoint);
    if (k === "trimIn" && c.time < l.outPoint - c.frameDuration) l.inPoint = c.time;
    if (k === "trimOut" && c.time > l.inPoint + c.frameDuration) l.outPoint = c.time;
    if (k === "fadeInOut" || k === "fadeIn" || k === "fadeOut") {
      var op = tr(l, "ADBE Opacity");
      var fadeDur = Math.min(10 * c.frameDuration, Math.max(c.frameDuration, (l.outPoint - l.inPoint) * 0.4));
      if (k === "fadeInOut" || k === "fadeIn") {
        op.setValueAtTime(l.inPoint, 0);
        op.setValueAtTime(l.inPoint + fadeDur, 100);
      }
      if (k === "fadeInOut" || k === "fadeOut") {
        op.setValueAtTime(l.outPoint - fadeDur, 100);
        op.setValueAtTime(l.outPoint, 0);
      }
    }
    if (k === "fitComp" || k === "fitWidth" || k === "fitHeight") {
      var sr = l.sourceRectAtTime(c.time, false);
      var lw = (sr && sr.width > 0) ? sr.width : (l.width || c.width);
      var lh = (sr && sr.height > 0) ? sr.height : (l.height || c.height);
      var rx = (c.width / lw) * 100;
      var ry = (c.height / lh) * 100;
      var fitVal = k === "fitWidth" ? rx : (k === "fitHeight" ? ry : Math.min(rx, ry));
      var scProp = tr(l, "ADBE Scale");
      scProp.setValue(l.threeDLayer ? [fitVal, fitVal, fitVal] : [fitVal, fitVal]);
      var pFit = tr(l, "ADBE Position");
      var pv = pFit.value;
      if (l.threeDLayer && pv.length > 2) pFit.setValue([c.width / 2, c.height / 2, pv[2]]);
      else pFit.setValue([c.width / 2, c.height / 2]);
    }
    if (k === "sepDim") {
      var posProp = tr(l, "ADBE Position");
      if (posProp) posProp.dimensionsSeparated = !posProp.dimensionsSeparated;
    }
    if (k === "center") {
      anchorPointMove(c, l, 0.5, 0.5, lang);
      var p = tr(l, "ADBE Position"), w = p.value;
      w[0] = c.width / 2; w[1] = c.height / 2;
      put(p, w, c.time);
    }
    if (k === "letters" && l instanceof TextLayer) {
      var A = l.property("ADBE Text Properties").property("ADBE Text Animators");
      A.addProperty("ADBE Text Animator");
      var a = A.numProperties;
      A.property(a).property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
      A.property(a).property("ADBE Text Selectors").addProperty("ADBE Text Selector");
      var st = A.property(a).property("ADBE Text Selectors").property(1).property("ADBE Text Percent Start");
      st.setValueAtTime(c.time, 0);
      st.setValueAtTime(c.time + 1, 100);
    }
  }
}

function saerRun(type, val, assetB64, profileName, lang) {
  var open = false;
  lang = lang === "en" ? "en" : "ru";
  try {
    type = decodeURIComponent(type);
    val = decodeURIComponent(val);
    assetB64 = assetB64 ? decodeURIComponent(assetB64) : "";
    profileName = profileName ? decodeURIComponent(profileName) : "default";
    var c = app.project.activeItem;
    if (!(c instanceof CompItem)) throw new Error(saerL(lang, "Открой композицию", "Open a composition"));
    var L = c.selectedLayers, P = c.selectedProperties, i;
    app.beginUndoGroup("Saer Panel");
    open = true;

    if (type === "act") {
      act(c, val, L, lang);
    } else if (type === "script") {
      var trimmedScript = val.replace(/^\\s+|\\s+$/g, "");
      if ((assetB64 && assetB64.length > 0) || /\\.(jsx|jsxbin)$/i.test(trimmedScript)) {
        var sFile = saerResolveAsset(trimmedScript, assetB64, profileName, lang);
        $.evalFile(sFile);
      } else {
        var comp = c, layers = L, layer = L.length ? L[0] : null, props = P, time = c.time;
        if (val.indexOf("L[i]") >= 0) {
          if (!L.length) throw new Error(saerL(lang, "Выбери слой", "Select a layer"));
          for (i = 0; i < L.length; i++) {
            layer = L[i];
            eval(val);
          }
        } else {
          eval(val);
        }
      }
    } else if (type === "solid") {
      var h = parseInt(val.replace("#", ""), 16);
      var b = c.layers.addSolid([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], "BG", c.width, c.height, c.pixelAspect, c.duration);
      b.moveToEnd();
    } else if (type === "precomp") {
      var aepFile = saerResolveAsset(val, assetB64, profileName, lang);
      var io = new ImportOptions(aepFile);
      io.importAs = ImportAsType.PROJECT;
      var imported = app.project.importFile(io);
      var folder = saerGetAssetFolder();
      imported.parentFolder = folder;
      var targetComp = null;
      for (i = 1; i <= imported.numItems; i++) {
        if (imported.item(i) instanceof CompItem) {
          targetComp = imported.item(i);
          break;
        }
      }
      if (!targetComp) throw new Error(saerL(lang, "В .aep не найден прекомпоз", "No precomp found in .aep"));
      var preLayer = c.layers.add(targetComp);
      preLayer.startTime = c.time;
    } else if (type === "model3d") {
      var withCam = val.indexOf("|withCam") > -1;
      var cleanPath = val.replace("|withCam", "");
      var mFile = saerResolveAsset(cleanPath, assetB64, profileName, lang);
      if (parseFloat(app.version) < 24.0) {
        throw new Error(saerL(lang, "3D-модели (.glb/.gltf/.obj) требуют After Effects 2024+", "3D models (.glb/.gltf/.obj) require After Effects 2024+"));
      }
      try { c.renderer = "ADBE Advanced 3D"; } catch (re) { c.renderer = "Advanced 3D"; }
      var mIo = new ImportOptions(mFile);
      var mItem = app.project.importFile(mIo);
      mItem.parentFolder = saerGetAssetFolder();
      var mLayer = c.layers.add(mItem);
      tr(mLayer, "ADBE Position").setValue([c.width / 2, c.height / 2, 0]);
      if (withCam) act(c, "cam", L, lang);
    } else if (type === "textAnim") {
      if (!L.length) throw new Error(saerL(lang, "Выбери текстовый слой", "Select a text layer"));
      for (i = 0; i < L.length; i++) applyTextAnimation(c, L[i], val, lang);
    } else {
      if (!L.length) throw new Error(saerL(lang, "Выбери слой", "Select a layer"));
      if (type === "expr") {
        var code = EX[val] || val, done = 0;
        for (i = 0; i < P.length; i++) {
          if (P[i].propertyType === PropertyType.PROPERTY && P[i].canSetExpression) {
            P[i].expression = code;
            done++;
          }
        }
        if (!done && P.length > 0) {
          for (i = 0; i < P.length; i++) {
            if (P[i].propertyType !== PropertyType.PROPERTY) {
              done += saerApplyExprInGroup(P[i], code, true);
            }
          }
          if (!done) {
            for (i = 0; i < P.length; i++) {
              if (P[i].propertyType !== PropertyType.PROPERTY) {
                var cands = [];
                for (var ci = 1; ci <= P[i].numProperties; ci++) {
                  var cp = P[i].property(ci);
                  if (saerIsNumericProp(cp)) cands.push(cp);
                }
                if (cands.length === 1) {
                  cands[0].expression = code;
                  done++;
                }
              }
            }
          }
        }
        if (!done) {
          for (i = 0; i < L.length; i++) {
            var layerDone = 0;
            if (code.indexOf("nearestKey") >= 0 || code.indexOf("velocityAtTime") >= 0) {
              var tg = L[i].property("ADBE Transform Group");
              if (tg) layerDone += saerApplyExprInGroup(tg, code, true);
              var ep = L[i].property("ADBE Effect Parade");
              if (ep) layerDone += saerApplyExprInGroup(ep, code, true);
            }
            if (!layerDone) {
              var propName = val.indexOf("random") > -1 ? "ADBE Opacity" : "ADBE Position";
              var tp = tr(L[i], propName);
              if (tp && tp.canSetExpression) {
                tp.expression = code;
                layerDone++;
              } else if (propName === "ADBE Position" && tp && tp.dimensionsSeparated) {
                var px = tr(L[i], "ADBE Position_0");
                var py = tr(L[i], "ADBE Position_1");
                if (px && px.canSetExpression) { px.expression = code; layerDone++; }
                if (py && py.canSetExpression) { py.expression = code; layerDone++; }
              }
            }
            done += layerDone;
          }
        }
        if (!done) throw new Error(saerL(lang, "Выдели свойство (таймер) на слое", "Select a property (stopwatch)"));
      } else if (type === "preset") {
        var ffxFile = saerResolveAsset(val, assetB64, profileName, lang);
        for (i = 0; i < L.length; i++) {
          for (var j = 1; j <= c.numLayers; j++) c.layer(j).selected = false;
          L[i].selected = true;
          L[i].applyPreset(ffxFile);
        }
      } else {
        var parts = val.split("|");
        var rawFx = parts[0].replace(/^\\s+|\\s+$/g, "");
        var customParam = parts.length > 1 ? parseFloat(parts[1]) : null;
        var resolvedFx = rawFx;
        for (i = 0; i < L.length; i++) {
          var parade = L[i].property("ADBE Effect Parade");
          if (!parade) throw new Error(saerL(lang, "К этому слою нельзя добавить эффект", "Cannot add effect to this layer"));
          if (!parade.canAddProperty(resolvedFx)) {
            var foundFx = saerFindEffectMatchName(rawFx);
            if (foundFx && parade.canAddProperty(foundFx)) {
              resolvedFx = foundFx;
            } else {
              throw new Error(saerL(lang, "Эффект не найден в After Effects: ", "Effect not found in After Effects: ") + rawFx);
            }
          }
          var e = parade.addProperty(resolvedFx);
          if (e && resolvedFx === "ADBE Posterize Time") {
            try { e.property(1).setValue(customParam || 12); } catch (ignore1) {}
          }
          if (e && resolvedFx === "ADBE Echo") {
            try { e.property(1).setValue(-0.033); e.property(2).setValue(5); e.property(4).setValue(0.7); } catch (ignore2) {}
          }
        }
      }
    }
    return "ok";
  } catch (err) {
    return encodeURIComponent(saerL(lang, "Ошибка: ", "Error: ") + err.message);
  } finally {
    if (open) app.endUndoGroup();
  }
}

function saerGetKbMods() {
  try {
    var kb = ScriptUI.environment.keyboardState;
    return (kb.shiftKey ? "S" : "") + (kb.altKey ? "A" : "") + ((kb.ctrlKey || kb.metaKey) ? "C" : "");
  } catch (e) {
    return "";
  }
}

function saerRunSmart(type, val, b64, prof, sType, sVal, sB64, aType, aVal, aB64, cType, cVal, cB64, jsMod, lang) {
  var useShift = false, useAlt = false, useCtrl = false;
  try {
    var kb = ScriptUI.environment.keyboardState;
    if (kb) {
      useShift = !!kb.shiftKey;
      useAlt = !!kb.altKey;
      useCtrl = !!(kb.ctrlKey || kb.metaKey);
    }
  } catch (e) {}
  if (jsMod === "shift") useShift = true;
  else if (jsMod === "alt") useAlt = true;
  else if (jsMod === "ctrl") useCtrl = true;

  var used = "base";
  var rType = type, rVal = val, rB64 = b64;
  if (useShift && sVal && decodeURIComponent(sVal) !== "") {
    used = "shift"; rType = sType || type; rVal = sVal; rB64 = sB64 || "";
  } else if (useAlt && aVal && decodeURIComponent(aVal) !== "") {
    used = "alt"; rType = aType || type; rVal = aVal; rB64 = aB64 || "";
  } else if (useCtrl && cVal && decodeURIComponent(cVal) !== "") {
    used = "ctrl"; rType = cType || type; rVal = cVal; rB64 = cB64 || "";
  }
  var res = saerRun(rType, rVal, rB64, prof, lang);
  if (res === "ok") return "ok|" + used;
  return res;
}`;
}

function toAhkKey(bind: string): string {
  const parts = bind.split('+').map((p) => p.trim());
  const key = parts.pop() || '';
  let prefix = '';
  parts.forEach((m) => {
    if (m === 'Ctrl') prefix += '^';
    else if (m === 'Alt') prefix += '!';
    else if (m === 'Shift') prefix += '+';
  });
  const low = key.toLowerCase();
  if (low === 'up' || low === 'down' || low === 'left' || low === 'right') {
    return `${prefix}{${key}}`;
  }
  if (/^f\d+$/i.test(key)) return `${prefix}{${key.toUpperCase()}}`;
  if (low.startsWith('num')) return `${prefix}{Numpad${key.slice(3)}}`;
  return `${prefix}${low}`;
}

export function generateWindowsAhkScript(profiles: SaerProfile[]): string {
  const lines: string[] = [
    '; Saer Panel — Windows AutoHotkey v2 Global Binds',
    '; Позволяет вызывать бинды Saer Panel даже когда фокус находится на таймлайне After Effects',
    '#Requires AutoHotkey v2.0',
    '#SingleInstance Force',
    '',
    '#HotIf WinActive("ahk_exe AfterFX.exe")',
    '',
    '; --- Бинды переключения клиентов ---',
  ];

  profiles.forEach((p) => {
    if (p.switchBind) {
      const hk = toAhkKey(p.switchBind);
      lines.push(`${hk}:: {`);
      lines.push(`  ; Переключение на клиента: ${p.name}`);
      lines.push(`  SendInput "${hk}"`);
      lines.push('}');
    }
  });

  lines.push('');
  lines.push('; --- Бинды активного профиля (Saer Panel) ---');
  const seen = new Set<string>();
  profiles.forEach((p) => {
    p.items.forEach((it) => {
      if (it.hotkey && !seen.has(`${p.id}:${it.hotkey}`)) {
        seen.add(`${p.id}:${it.hotkey}`);
        const hk = toAhkKey(it.hotkey);
        lines.push(`; [${p.name}] ${it.name}`);
        lines.push(`${hk}:: SendInput "${hk}"`);
      }
    });
  });

  lines.push('');
  lines.push('#HotIf');
  return lines.join('\r\n');
}

export function generateCepIndexHtml(profiles: SaerProfile[]): string {
  const serializedProfiles = JSON.stringify(profiles).replace(/<\/script>/gi, '<\\/script>');
  const embeddedHostJsx = JSON.stringify(generateHostJsx()).replace(/<\/script>/gi, '<\\/script>');
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Saer Panel</title>
<style>
  :root {
    --bg: #1d1d1d;
    --header-bg: #232323;
    --surface: #2a2a2a;
    --surface-hover: #333333;
    --input-bg: #161616;
    --sub-bg: #181818;
    --border: rgba(255,255,255,0.09);
    --text: #e0e0e0;
    --muted: #8e8e8e;
    --accent: #1473e6;
    --accent-hover: #2680eb;
    --btn-highlight: inset 0 1px 0 rgba(255,255,255,0.06);
    --btn-shadow: 0 1px 2px rgba(0,0,0,0.28);
    --ico-ring: inset 0 0 0 1px rgba(255,255,255,0.1);
    --slider-track: rgba(255,255,255,0.12);
    --mod-bar: rgba(75,156,245,0.55);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; scrollbar-width: none; -ms-overflow-style: none; }
  *::-webkit-scrollbar { width: 0; height: 0; display: none; }
  html, body { height: 100%; background: var(--bg); color: var(--text); font: 12px/1.35 "Segoe UI", Tahoma, sans-serif; user-select: none; overflow: hidden; -webkit-font-smoothing: antialiased; }
  .app { display: flex; flex-direction: column; height: 100%; padding: 6px; gap: 6px; }
  .header { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; flex-shrink: 0; background: var(--header-bg); border: 1px solid var(--border); border-radius: 7px; padding: 5px 6px; box-shadow: var(--btn-highlight); }
  .app.clean.on-panel .header { background: transparent; border-color: transparent; box-shadow: none; padding: 0 2px; justify-content: flex-end; gap: 4px; }
  .app.clean.on-panel #navPills { display: none; }
  .app.clean.on-panel #quickAddBtn { background: var(--surface); border-color: var(--border); color: var(--text); padding: 3px 8px; font-size: 12px; box-shadow: var(--btn-highlight); }
  .app.clean.on-panel #quickAddBtn:hover { background: var(--accent); border-color: var(--accent-hover); color: #fff; }
  .app.clean.on-panel #settingsBtn { padding: 3px 8px; }
  .app.clean.on-panel .footer { display: none; }
  .app.icon-only .it { justify-content: center; }
  .app.icon-only .it .txt { display: none; }
  .app.icon-only .it .accent-bar { position: absolute; top: 3px; left: 3px; width: 4px; height: 4px; border-radius: 50%; }
  .profile-btn { flex: 1; display: flex; align-items: center; justify-content: space-between; background: var(--surface); border: 1px solid var(--border); color: var(--text); border-radius: 6px; padding: 4px 8px; font-weight: 600; font-size: 11px; cursor: pointer; text-align: left; min-width: 72px; box-shadow: var(--btn-highlight); transition: background .14s, border-color .14s; }
  .profile-btn span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .profile-btn:hover { background: var(--surface-hover); border-color: rgba(255,255,255,0.16); }
  .nav-pills { display: flex; gap: 2px; background: var(--input-bg); border: 1px solid var(--border); border-radius: 6px; padding: 2px; flex-shrink: 0; }
  .nav-pill { background: transparent; border: 0; color: var(--muted); border-radius: 4px; padding: 3px 8px; font-size: 10.5px; font-weight: 600; cursor: pointer; white-space: nowrap; transition: color .14s, background .14s; }
  .nav-pill:hover { color: var(--text); }
  .nav-pill.on { background: var(--accent); color: #fff; box-shadow: inset 0 1px 0 rgba(255,255,255,0.2); }
  .icon-btn { background: var(--surface); border: 1px solid var(--border); color: var(--text); border-radius: 6px; padding: 4px 8px; cursor: pointer; font-weight: 600; font-size: 11px; white-space: nowrap; flex-shrink: 0; box-shadow: var(--btn-highlight); transition: background .14s, border-color .14s, transform .12s; }
  .icon-btn:hover { background: var(--surface-hover); }
  .icon-btn:active { transform: scale(0.97); }
  .icon-btn.primary { background: var(--accent); border-color: var(--accent-hover); color: #fff; box-shadow: inset 0 1px 0 rgba(255,255,255,0.2); }
  .icon-btn.primary:hover { background: var(--accent-hover); }
  .icon-btn.danger { color: #fda4af; border-color: rgba(244,63,94,0.3); }
  input, select, textarea { background: var(--input-bg); border: 1px solid var(--border); border-radius: 6px; color: var(--text); padding: 6px 8px; font: inherit; width: 100%; outline: none; transition: border-color .14s; }
  input[type="color"] { width: 32px; height: 28px; padding: 2px; border-radius: 6px; cursor: pointer; flex-shrink: 0; }
  input[type="range"] { -webkit-appearance: none; appearance: none; width: 100%; height: 18px; padding: 0; border: 0; background: transparent; cursor: pointer; }
  input[type="range"]::-webkit-slider-runnable-track { height: 4px; border-radius: 999px; background: var(--slider-track); }
  input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 13px; height: 13px; border-radius: 50%; background: var(--accent-hover); border: 2px solid var(--bg); box-shadow: 0 0 0 1px rgba(255,255,255,0.22), 0 2px 5px rgba(0,0,0,0.4); margin-top: -4.5px; transition: transform .12s, background .12s; }
  input[type="range"]::-webkit-slider-thumb:hover { transform: scale(1.12); background: #3b93f7; }
  input[type="checkbox"] { width: auto; padding: 0; border: 0; accent-color: var(--accent); cursor: pointer; }
  input:focus, select:focus, textarea:focus { border-color: var(--accent-hover); }
  .mods { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--muted); padding: 1px 2px; flex-shrink: 0; }
  .mod-keys { display: flex; gap: 4px; }
  .mod-k { padding: 2px 6px; border-radius: 5px; border: 1px solid var(--border); background: var(--surface); font-family: Consolas, monospace; font-size: 10px; cursor: pointer; transition: background .14s, color .14s, border-color .14s; }
  .mod-k.on { background: var(--accent); color: #fff; border-color: var(--accent-hover); }
  .view { flex: 1; overflow-y: auto; min-height: 0; display: flex; flex-direction: column; gap: 6px; }
  #viewPanel { overflow: hidden; }
  .panel-tools { display: flex; flex-direction: column; gap: 5px; flex-shrink: 0; }
  .settings-bar { background: var(--sub-bg); border: 1px solid var(--border); border-radius: 8px; padding: 8px 9px; display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; box-shadow: 0 10px 24px rgba(0,0,0,0.32), var(--btn-highlight); }
  .size-row { display: flex; align-items: center; gap: 6px; }
  .size-step { width: 22px; height: 22px; padding: 0; display: grid; place-items: center; font-size: 13px; line-height: 1; }
  .chk-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; color: var(--text); cursor: pointer; padding: 1px 0; }
  .sec-bar { display: flex; align-items: center; gap: 4px; overflow-x: auto; padding-bottom: 2px; flex-shrink: 0; }
  .sec-tab { background: var(--surface); border: 1px solid var(--border); color: var(--muted); border-radius: 6px; padding: 3px 8px; font-size: 10.5px; font-weight: 600; cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: background .14s, color .14s, border-color .14s; }
  .sec-tab:hover { color: var(--text); background: var(--surface-hover); }
  .sec-tab.on { background: var(--accent); border-color: var(--accent-hover); color: #fff; }
  .grid { flex: 1; overflow-y: auto; min-height: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--btn-w, 100px), 1fr)); gap: 5px; align-content: start; padding-top: 1px; }
  .grid.grouped { display: flex; flex-direction: column; gap: 10px; }
  .sec-group { display: flex; flex-direction: column; gap: 5px; }
  .sec-hdr { display: flex; align-items: center; justify-content: space-between; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); padding: 0 2px; }
  .sec-hdr span:last-child { font-family: Consolas, monospace; opacity: 0.8; }
  .sec-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--btn-w, 100px), 1fr)); gap: 5px; align-content: start; }
  .it { position: relative; display: flex; align-items: center; gap: var(--btn-gap, 5px); min-height: var(--btn-h, 30px); background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 3px var(--btn-pad-x, 7px); color: var(--text); cursor: pointer; text-align: left; min-width: 0; box-shadow: var(--btn-highlight), var(--btn-shadow); transition: transform .14s cubic-bezier(0.16, 1, 0.3, 1), border-color .14s, background .14s, box-shadow .14s, opacity .14s; }
  .it:hover { background: var(--surface-hover); border-color: rgba(255,255,255,0.2); transform: translateY(-0.5px); }
  .it:active { transform: translateY(0) scale(0.985); }
  .it .accent-bar { width: 3px; height: 13px; border-radius: 999px; flex: none; }
  .it.has-mods::after { content: ""; position: absolute; top: 3px; right: 4px; width: 6px; height: 2px; border-radius: 1px; background: var(--mod-bar); pointer-events: none; }
  .it.mod-active { border-color: var(--accent-hover); background: rgba(20,115,230,0.22); box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 0 0 1px rgba(38,128,235,0.25); }
  .it.sel-on { border-color: var(--accent-hover); background: rgba(20,115,230,0.3); box-shadow: inset 0 0 0 1px var(--accent-hover); }
  .it .sel-chk { position: absolute; top: -4px; right: -4px; width: 14px; height: 14px; border-radius: 50%; background: var(--accent); color: #fff; font-size: 9px; font-weight: 700; display: grid; place-items: center; box-shadow: 0 1px 4px rgba(0,0,0,0.5); pointer-events: none; }
  .sel-bar { background: #121a2a; border: 1px solid rgba(38,128,235,0.45); border-radius: 7px; padding: 6px 7px; display: flex; flex-direction: column; gap: 5px; flex-shrink: 0; }
  .it.dragging { opacity: .4; transform: scale(0.96); }
  .it.drop-target { border-color: var(--accent-hover); box-shadow: 0 0 0 1px var(--accent-hover) inset; background: rgba(20,115,230,0.2); }
  .it .ico { width: var(--btn-ico, 16px); height: var(--btn-ico, 16px); border-radius: 5px; box-shadow: var(--ico-ring); display: grid; place-items: center; flex: none; overflow: hidden; transition: transform .14s cubic-bezier(0.16, 1, 0.3, 1); }
  .it:hover .ico { transform: scale(1.06); }
  .it .ico svg { width: 72%; height: 72%; display: block; }
  .it .txt { flex: 1; min-width: 0; }
  .it .lbl-row { display: flex; align-items: center; gap: 3px; min-width: 0; }
  .it .lbl { display: block; flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--btn-font, 11px); font-weight: 500; }
  .it .badge-pill { flex-shrink: 0; border-radius: 3px; padding: 0 3px; font-family: Consolas, monospace; font-size: 8.5px; font-weight: 700; text-transform: uppercase; line-height: 1.3; }
  .it .sub { display: block; font-family: Consolas, monospace; font-size: 9.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .app.clean .it .sub { display: none; }
  .field-lbl { font-size: 11px; font-weight: 600; color: var(--text); opacity: .9; }
  .adv-toggle { display: flex; align-items: center; justify-content: space-between; width: 100%; background: var(--input-bg); border: 1px solid var(--border); border-radius: 6px; padding: 6px 8px; color: var(--muted); font-size: 11px; font-weight: 600; cursor: pointer; text-align: left; }
  .adv-toggle:hover { color: var(--text); border-color: rgba(255,255,255,0.18); }
  .adv-box { background: var(--sub-bg); border: 1px solid var(--border); border-radius: 6px; padding: 7px; display: flex; flex-direction: column; gap: 5px; }
  .appear-box { background: var(--sub-bg); border: 1px solid var(--border); border-radius: 7px; padding: 7px; display: flex; flex-direction: column; gap: 6px; }
  .btn-preview { display: inline-flex; align-items: center; gap: 4px; background: var(--surface); border: 1px solid var(--border); border-radius: 5px; padding: 3px 7px; font-size: 10.5px; color: var(--text); max-width: 145px; min-width: 0; }
  .btn-preview .ico { width: 14px; height: 14px; border-radius: 4px; display: grid; place-items: center; flex: none; }
  .btn-preview .ico svg { width: 74%; height: 74%; display: block; }
  .style-pills { display: inline-flex; gap: 2px; background: var(--input-bg); border: 1px solid var(--border); border-radius: 5px; padding: 2px; }
  .style-pill { background: transparent; border: 0; color: var(--muted); border-radius: 3px; padding: 2px 6px; font-size: 10px; font-weight: 600; cursor: pointer; }
  .style-pill.on { background: var(--accent); color: #fff; }
  .icon-grid { display: grid; grid-template-columns: repeat(9, 1fr); gap: 3px; max-height: 92px; overflow-y: auto; padding-top: 2px; }
  .icon-opt { height: 24px; display: grid; place-items: center; background: var(--input-bg); border: 1px solid var(--border); border-radius: 5px; color: var(--text); cursor: pointer; font-size: 9px; font-weight: 600; padding: 0; }
  .icon-opt:hover { border-color: rgba(255,255,255,0.28); }
  .icon-opt.on { border-color: var(--accent-hover); background: rgba(20,115,230,0.32); color: #fff; }
  .icon-opt svg { width: 12px; height: 12px; display: block; }
  .lib-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; display: inline-block; }
  .lib-sw { width: 13px; height: 13px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.22); cursor: pointer; padding: 0; flex-shrink: 0; }
  .lib-sw.on { outline: 2px solid #fff; outline-offset: 1px; }
  .fx-box { background: rgba(167,139,250,0.06); border: 1px solid rgba(167,139,250,0.26); border-radius: 7px; padding: 7px; display: flex; flex-direction: column; gap: 5px; }
  .fx-list { max-height: 128px; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }
  .fx-item { display: flex; align-items: center; justify-content: space-between; gap: 6px; background: var(--surface); border: 1px solid var(--border); border-radius: 5px; padding: 4px 7px; color: var(--text); cursor: pointer; text-align: left; font-size: 11px; transition: border-color .14s, background .14s; }
  .fx-item:hover, .fx-item.on { border-color: var(--accent-hover); background: rgba(20,115,230,0.2); }
  .fx-item .fx-cat { font-size: 9.5px; color: var(--muted); font-family: Consolas, monospace; flex-shrink: 0; max-width: 95px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .expr-box { background: rgba(74,222,128,0.06); border: 1px solid rgba(74,222,128,0.26); border-radius: 7px; padding: 7px; display: flex; flex-direction: column; gap: 5px; }
  .act-box { background: rgba(56,189,248,0.06); border: 1px solid rgba(56,189,248,0.26); border-radius: 7px; padding: 7px; display: flex; flex-direction: column; gap: 5px; }
  .script-box { background: rgba(245,158,11,0.06); border: 1px solid rgba(245,158,11,0.28); border-radius: 7px; padding: 7px; display: flex; flex-direction: column; gap: 5px; }
  .card { background: var(--header-bg); border: 1px solid var(--border); border-radius: 8px; padding: 9px; display: flex; flex-direction: column; gap: 7px; box-shadow: var(--btn-highlight); }
  .row { display: flex; gap: 6px; align-items: center; }
  .row-between { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
  .lbl-sm { font-size: 11px; color: var(--muted); }
  .footer { display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; color: var(--muted); background: var(--header-bg); border: 1px solid var(--border); border-radius: 7px; padding: 4px 8px; flex-shrink: 0; }
  .err-toast { position: fixed; left: 8px; right: 8px; bottom: 8px; z-index: 95; background: #3b2611; border: 1px solid rgba(245,158,11,0.45); color: #fde68a; border-radius: 7px; padding: 5px 8px; font-size: 11px; display: none; box-shadow: 0 8px 20px rgba(0,0,0,0.5); }
  .ctx { position: fixed; z-index: 99; background: rgba(29,31,38,0.97); backdrop-filter: blur(8px); border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 4px; min-width: 210px; max-width: calc(100vw - 8px); max-height: calc(100vh - 8px); overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.28) transparent; box-shadow: 0 14px 36px rgba(0,0,0,0.62); display: none; }
  .ctx-list { max-height: 180px; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.28) transparent; }
  .ctx::-webkit-scrollbar, .ctx-list::-webkit-scrollbar { width: 5px; height: 5px; display: block; }
  .ctx::-webkit-scrollbar-thumb, .ctx-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.28); border-radius: 999px; }
  .ctx::-webkit-scrollbar-thumb:hover, .ctx-list::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.45); }
  .ctx button { display: flex; width: 100%; justify-content: space-between; align-items: center; gap: 8px; background: transparent; border: 0; color: var(--text); padding: 6px 9px; border-radius: 5px; cursor: pointer; font: inherit; text-align: left; transition: background .12s; }
  .ctx button span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ctx button:hover { background: var(--accent); color: #fff; }
  .ctx hr { border: 0; border-top: 1px solid var(--border); margin: 4px 0; }
  .hidden { display: none !important; }
  .bind-btn { flex-shrink: 0; padding: 6px 9px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 11px; box-shadow: var(--btn-highlight); }
  .bind-btn:hover { background: var(--surface-hover); }
  .bind-btn.rec { background: var(--accent); color: #fff; border-color: var(--accent-hover); }
  .quick-binds { display: flex; flex-wrap: wrap; gap: 4px; }
  .qb { background: var(--input-bg); border: 1px solid var(--border); color: var(--muted); border-radius: 5px; padding: 2px 6px; font-family: Consolas, monospace; font-size: 10px; cursor: pointer; transition: color .12s, border-color .12s; }
  .qb:hover { color: var(--text); border-color: var(--accent-hover); }
  .accent-swatches { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .accent-sw { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.22); cursor: pointer; padding: 0; background: var(--surface); display: grid; place-items: center; font-size: 10px; color: var(--muted); }
  .accent-sw.on { outline: 2px solid #fff; outline-offset: 1px; }
</style>
</head>
<body>
<div class="app on-panel" id="root">
  <!-- Header -->
  <div class="header">
    <button class="profile-btn" id="profBtn" title="Текущая библиотека — нажми для переключения">
      <span style="display:flex;align-items:center;gap:5px;min-width:0;flex:1"><span class="lib-dot hidden" id="profDot"></span><span id="profName" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">ОСНОВНАЯ</span></span>
      <span style="opacity:.6">▾</span>
    </button>
    <div class="nav-pills" id="navPills">
      <button class="nav-pill on" data-view="panel" id="navPanelPill">Кнопки</button>
      <button class="nav-pill" data-view="libs" id="navLibsPill">Библиотеки</button>
    </div>
    <button class="icon-btn primary" id="quickAddBtn" title="Добавить новую кнопку">+ Кнопка</button>
    <button class="icon-btn" id="settingsBtn" title="Настройки вида и размера">⚙</button>
  </div>

  <!-- Settings Popover -->
  <div class="settings-bar hidden" id="settingsBar">
    <div class="row-between">
      <select id="setProfSel" style="flex:1;padding:3px 6px;font-size:11px;font-weight:600"></select>
      <div class="row" style="gap:2px">
        <button type="button" class="icon-btn" id="langRuBtn" style="padding:3px 6px;font-size:10px">RU</button>
        <button type="button" class="icon-btn" id="langEnBtn" style="padding:3px 6px;font-size:10px">EN</button>
      </div>
      <button class="icon-btn" id="closeSettingsBtn" style="padding:3px 7px;font-size:10px">Готово</button>
    </div>
    <div style="border-top:1px solid var(--border);padding-top:5px;display:flex;flex-direction:column;gap:4px">
      <div class="row-between">
        <span class="lbl-sm" id="setScaleLbl">Размер кнопок</span>
        <div class="row" style="gap:4px">
          <b id="setScaleVal" style="font-family:Consolas,monospace;font-size:10.5px">100%</b>
          <button type="button" class="icon-btn" id="setScaleReset" style="padding:1px 5px;font-size:9.5px">100%</button>
        </div>
      </div>
      <div class="size-row">
        <button type="button" class="icon-btn size-step" id="setScaleMinus">−</button>
        <input type="range" id="setScaleRange" min="60" max="200" step="5" value="100" />
        <button type="button" class="icon-btn size-step" id="setScalePlus">+</button>
      </div>
    </div>
    <label class="chk-row">
      <span id="lblSections">Разбить кнопки по разделам</span>
      <input type="checkbox" id="chkSections" />
    </label>
    <label class="chk-row">
      <span id="lblIconOnly">Только иконки (без текста)</span>
      <input type="checkbox" id="chkIconOnly" />
    </label>
    <label class="chk-row">
      <span id="lblCompact">Компактный вид (скрыть поиск и вкладки)</span>
      <input type="checkbox" id="chkCompact" />
    </label>
    <div class="row-between" style="padding-top:3px;border-top:1px solid var(--border)">
      <span class="lbl-sm" id="lblTheme">Цвет панели</span>
      <select id="themeModeSel" style="width:auto;padding:3px 6px;font-size:10.5px">
        <option value="auto" id="optThemeAuto">Авто (из AE)</option>
        <option value="dark" id="optThemeDark">AE Тёмный</option>
      </select>
    </div>
  </div>

  <!-- VIEW 1: PANEL -->
  <div class="view" id="viewPanel">
    <div class="panel-tools" id="panelTools">
      <div class="row">
        <input id="q" placeholder="Поиск кнопок..." style="flex:1;min-width:0" />
        <button type="button" class="icon-btn" id="selModeBtn" title="Выделить несколько кнопок и кинуть в другую библиотеку">☑ Выбрать</button>
      </div>
      <div class="sel-bar hidden" id="selBar">
        <div class="row-between">
          <span id="selCountLbl" style="font-weight:600;color:#93c5fd;font-size:11px">Выбрано: 0</span>
          <div class="row" style="gap:3px">
            <button type="button" class="qb" id="selAllBtn">Все</button>
            <button type="button" class="qb" id="selNoneBtn">Снять</button>
            <button type="button" class="qb" id="selCancelBtn">✕</button>
          </div>
        </div>
        <div class="row">
          <select id="selDestProf" style="flex:1;padding:3px 6px;font-size:11px"></select>
          <input id="selNewLibInput" class="hidden" placeholder="Имя новой библиотеки..." style="flex:1;padding:3px 6px;font-size:11px" />
          <button type="button" class="qb" id="selNewLibBtn">+ Новая</button>
        </div>
        <div class="row">
          <button type="button" class="icon-btn primary" id="selCopyBtn" style="flex:1;padding:4px 6px">Копировать →</button>
          <button type="button" class="icon-btn" id="selMoveBtn" style="flex:1;padding:4px 6px">Перенести →</button>
        </div>
      </div>
      <div class="mods" id="modsRow">
        <span id="modHint">Клик — действие · ПКМ — профили</span>
        <div class="mod-keys">
          <span class="mod-k" id="kShift">Shift</span>
          <span class="mod-k" id="kAlt">Alt</span>
          <span class="mod-k" id="kCtrl">Ctrl</span>
        </div>
      </div>
    </div>
    <div class="sec-bar hidden" id="sectionBar"></div>
    <div class="grid" id="grid"></div>
  </div>

  <!-- VIEW 2: EMBEDDED STUDIO EDITOR -->
  <div class="view hidden" id="viewEditor">
    <div class="card">
      <div class="row-between">
        <div class="row" style="gap:6px">
          <button type="button" class="icon-btn" id="edBackBtn">← Кнопки</button>
          <strong id="edTitle">Новая кнопка</strong>
        </div>
        <button type="button" class="icon-btn" id="edResetBtn">Сбросить</button>
      </div>
      <div class="row" style="gap:6px">
        <span class="lbl-sm" id="edTargetLbl" style="white-space:nowrap">В библиотеку:</span>
        <select id="edTargetProf" style="flex:1;padding:4px 7px;font-weight:600"></select>
      </div>
      <span class="field-lbl" id="edStep1Lbl">1. Что делает кнопка?</span>
      <select id="edType">
        <option value="effect">Эффект After Effects</option>
        <option value="expr">Выражение (Expression)</option>
        <option value="preset">Пресет (.ffx)</option>
        <option value="textAnim">Текстовая анимация (Echo / Flicker)</option>
        <option value="precomp">Прекомпоз (.aep)</option>
        <option value="model3d">3D-модель (.glb / .gltf / .obj)</option>
        <option value="solid">Фон (Solid цвет)</option>
        <option value="act">Встроенное действие</option>
        <option value="script">Скриптлет (Scriptlet / JSX)</option>
      </select>
      <div class="fx-box hidden" id="edFxBox">
        <div class="row-between">
          <span class="lbl-sm" id="edFxTitle" style="color:#d8b4fe;font-weight:600">Эффекты из After Effects</span>
          <div class="row" style="gap:4px">
            <button type="button" class="icon-btn" id="edFxGrabBtn" style="padding:2px 6px;font-size:10px" title="Взять эффект с выделенного слоя в AE">Со слоя</button>
            <button type="button" class="icon-btn" id="edFxReloadBtn" style="padding:2px 6px;font-size:10px" title="Загрузить список эффектов из AE">↻ Из AE</button>
          </div>
        </div>
        <input id="edFxSearch" placeholder="Поиск эффекта в твоём AE (Glow, Blur, Optics...)" />
        <div class="fx-list" id="edFxList"></div>
      </div>
      <div class="expr-box hidden" id="edExprBox">
        <div class="row-between">
          <span class="lbl-sm" id="edExprTitle" style="color:#86efac;font-weight:600">Готовые выражения (на любой таймер/свойство):</span>
          <button type="button" class="icon-btn" id="edExprGrabBtn" style="padding:2px 6px;font-size:10px" title="Захватить выражение с выделенного свойства в AE">С таймлайна</button>
        </div>
        <div class="quick-binds" id="edExprPresets"></div>
      </div>
      <div class="act-box hidden" id="edActBox">
        <span class="lbl-sm" id="edActTitle" style="color:#7dd3fc;font-weight:600">Встроенные функции Saer:</span>
        <div class="quick-binds" id="edActPresets" style="max-height:110px;overflow-y:auto"></div>
      </div>
      <div class="script-box hidden" id="edScriptBox">
        <div class="row-between">
          <span class="lbl-sm" id="edScriptTitle" style="color:#fcd34d;font-weight:600">Скриптлет-студия (JSX / .jsxbin)</span>
          <span class="lbl-sm" style="font-family:Consolas,monospace;font-size:9.5px">comp, layers, L[i]</span>
        </div>
        <div class="quick-binds" id="edScriptPresets"></div>
      </div>
      <span class="field-lbl" id="edStep2Lbl">2. Название на кнопке</span>
      <input id="edName" placeholder="Например: Deep Glow или Старт к курсору" />
      <span class="field-lbl" id="edValLbl">3. MatchName эффекта</span>
      <div class="row">
        <input type="color" id="edColorPicker" class="hidden" value="#000000" />
        <textarea id="edVal" rows="2" placeholder="Значение, выражение или matchName эффекта"></textarea>
      </div>
      <div class="row" id="edPickRow">
        <button type="button" class="icon-btn" id="edPickFileBtn" style="flex:1">Выбрать файл в AE (.ffx/.aep/.glb)</button>
        <button type="button" class="icon-btn" id="edGrabPrecompBtn" style="flex:1">Захватить прекомпоз из AE</button>
      </div>
      <div class="appear-box" id="edAppearBox">
        <div class="row-between">
          <span class="field-lbl" id="edAppearLbl">Внешний вид: иконка и цвет</span>
          <div class="btn-preview" id="edPreviewBtn"></div>
        </div>
        <div class="row-between" style="flex-wrap:wrap;gap:5px">
          <div class="row" style="gap:4px;flex-wrap:wrap">
            <span class="lbl-sm" id="edAccentLbl">Цвет:</span>
            <div class="accent-swatches" id="edAccentSwatches"></div>
            <input type="color" id="edAccentColor" value="#2680eb" title="Свой цвет" style="width:22px;height:18px;padding:1px" />
          </div>
          <div class="style-pills hidden" id="edStylePills">
            <button type="button" class="style-pill" data-cstyle="bar" id="edStyleBar">Метка</button>
            <button type="button" class="style-pill on" data-cstyle="tint" id="edStyleTint">Фон</button>
            <button type="button" class="style-pill" data-cstyle="fill" id="edStyleFill">Яркая</button>
          </div>
        </div>
        <div class="row-between" style="gap:5px">
          <button type="button" class="qb" id="edIconToggleBtn" style="font-family:inherit;color:#93c5fd">▸ Выбрать иконку</button>
          <div class="row" style="gap:3px">
            <input id="edBadge" maxlength="6" placeholder="Бейдж" style="width:58px;padding:2px 5px;font-size:10px;font-family:Consolas,monospace" />
            <div class="row" style="gap:2px" id="edBadgePresets"></div>
          </div>
        </div>
        <div class="icon-grid hidden" id="edIconGrid"></div>
      </div>
      <button type="button" class="adv-toggle" id="edAdvToggle">
        <span id="edAdvToggleTxt">Дополнительно: клавиша, Shift/Alt/Ctrl</span>
        <span id="edAdvArrow">▸</span>
      </button>
      <div class="adv-box hidden" id="edAdvBody">
        <span class="lbl-sm" id="edHotkeyLbl">Быстрая клавиша (работает на RU и EN):</span>
        <div class="row">
          <input id="edHotkey" placeholder="Например: Ctrl+Alt+1" />
          <button type="button" class="bind-btn" id="edRecBtn">Записать</button>
        </div>
        <div class="quick-binds" id="edQuickBinds"></div>
        <span class="lbl-sm" id="edModsLbl">Другое действие при удержании Shift / Alt / Ctrl:</span>
        <input id="edShift" placeholder="Shift + клик (значение)" />
        <input id="edAlt" placeholder="Alt + клик (значение)" />
        <input id="edCtrl" placeholder="Ctrl + клик (значение)" />
      </div>
      <div class="row">
        <button type="button" class="icon-btn danger hidden" id="edDelBtn">Удалить</button>
        <button type="button" class="icon-btn primary" id="edSaveBtn" style="flex:1">Сохранить кнопку</button>
      </div>
    </div>
  </div>

  <!-- VIEW 3: EMBEDDED LIBRARIES -->
  <div class="view hidden" id="viewLibs">
    <div class="card">
      <div class="row-between">
        <strong id="libsTitle">Мои библиотеки</strong>
        <div class="row">
          <button type="button" class="icon-btn" id="libImpBtn">Загрузить .saer</button>
          <button type="button" class="icon-btn" id="libAhkBtn" title="Скачать Windows AutoHotkey скрипт">AHK</button>
        </div>
      </div>
      <div class="row">
        <input id="newProfName" placeholder="Название новой библиотеки..." />
        <button type="button" class="icon-btn primary" id="newProfBtn">Создать</button>
      </div>
    </div>
    <div id="libsList" style="display:flex;flex-direction:column;gap:6px"></div>
  </div>

  <!-- Footer -->
  <div class="footer">
    <span id="msg">Saer Panel готов</span>
    <span id="cnt" style="font-family:Consolas,monospace">0</span>
  </div>
</div>

<div class="err-toast" id="errToast"></div>
<div class="ctx" id="ctx"></div>
<input type="file" id="saerFileInput" accept=".saer,.json" style="display:none" />

<script>
(function(){
  var DEFAULT_PROFILES = ${serializedProfiles};
  var HOST_JSX_SRC = ${embeddedHostJsx};
  var FALLBACK_AE_EFFECTS = [
    ['Drop Shadow', 'ADBE Drop Shadow', 'Perspective'],
    ['Glow', 'ADBE Glo2', 'Stylize'],
    ['Gaussian Blur', 'ADBE Gaussian Blur 2', 'Blur & Sharpen'],
    ['Fast Box Blur', 'ADBE Box Blur2', 'Blur & Sharpen'],
    ['Directional Blur', 'ADBE Motion Blur', 'Blur & Sharpen'],
    ['Radial Blur', 'ADBE Radial Blur', 'Blur & Sharpen'],
    ['Posterize Time', 'ADBE Posterize Time', 'Time'],
    ['Echo', 'ADBE Echo', 'Time'],
    ['Transform', 'ADBE Geometry2', 'Distort'],
    ['Motion Tile', 'ADBE Tile', 'Stylize'],
    ['Turbulent Displace', 'ADBE Turbulent Displace', 'Distort'],
    ['Optics Compensation', 'ADBE Optics Compensation', 'Distort'],
    ['Curves', 'ADBE CurvesCustom', 'Color Correction'],
    ['Hue/Saturation', 'ADBE HUE SATURATION', 'Color Correction'],
    ['Tint', 'ADBE Tint', 'Color Correction'],
    ['Lumetri Color', 'ADBE Lumetri', 'Color Correction'],
    ['Fill', 'ADBE Fill', 'Generate'],
    ['Gradient Ramp', 'ADBE Ramp', 'Generate'],
    ['Fractal Noise', 'ADBE Fractal Noise', 'Noise & Grain'],
    ['Linear Wipe', 'ADBE Linear Wipe', 'Transition'],
    ['Deep Glow', 'Deep Glow', 'Plugin Everything']
  ];
  var aeEffectsCache = null;

  function svgWrap(inner) {
    return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(clean)) return '';
    if (clean.length === 3) clean = clean.charAt(0) + clean.charAt(0) + clean.charAt(1) + clean.charAt(1) + clean.charAt(2) + clean.charAt(2);
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  var ICON_CATALOG = [
    ['', 'Авто', 'Auto'],
    ['sparkles', 'Эффект', 'Sparkles'],
    ['sun', 'Свечение', 'Sun'],
    ['zap', 'Молния', 'Zap'],
    ['flame', 'Огонь', 'Flame'],
    ['star', 'Звезда', 'Star'],
    ['heart', 'Сердце', 'Heart'],
    ['spline', 'Кривые', 'Spline'],
    ['activity', 'Волна', 'Activity'],
    ['trending', 'Импульс', 'Bounce'],
    ['sliders', 'Настройки', 'Sliders'],
    ['camera', 'Камера', 'Camera'],
    ['video', 'Видео', 'Video'],
    ['film', 'Плёнка', 'Film'],
    ['layers', 'Слои', 'Layers'],
    ['box', '3D Куб', '3D Box'],
    ['move', 'Нуль', 'Move'],
    ['crosshair', 'Якорь', 'Crosshair'],
    ['maximize', 'Масштаб', 'Maximize'],
    ['scissors', 'Обрезка', 'Scissors'],
    ['copy', 'Копия', 'Copy'],
    ['repeat', 'Цикл', 'Repeat'],
    ['rotate', 'Поворот', 'Rotate'],
    ['flip', 'Отразить', 'Flip'],
    ['align', 'Выровнять', 'Align'],
    ['grid', 'Сетка', 'Grid'],
    ['type', 'Текст', 'Text'],
    ['square', 'Плашка', 'Square'],
    ['contrast', 'Контраст', 'Contrast'],
    ['wand', 'Магия', 'Wand'],
    ['eraser', 'Ластик', 'Eraser'],
    ['image', 'Кадр', 'Image'],
    ['folder', 'Папка', 'Folder'],
    ['terminal', 'Код', 'Terminal'],
    ['eye', 'Глаз', 'Eye'],
    ['lock', 'Замок', 'Lock'],
    ['bookmark', 'Маркер', 'Bookmark']
  ];

  function getIconSvgById(id) {
    switch (id) {
      case 'sparkles': return svgWrap('<path d="M8 1.8l1.4 3.8 3.8 1.4-3.8 1.4L8 12.2 6.6 8.4 2.8 7l3.8-1.4z"/>');
      case 'sun': return svgWrap('<circle cx="8" cy="8" r="2.8"/><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3"/>');
      case 'zap': return svgWrap('<path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8l1-5.5z"/>');
      case 'flame': return svgWrap('<path d="M8.5 1.8c.5 2.5 3.5 3.8 3.5 7.2a4 4 0 0 1-8 0c0-1.9 1-3.3 2.2-4.3.1 1.3.9 2.1 1.7 2.2-.3-1.6 0-3.5.6-5.1z"/>');
      case 'star': return svgWrap('<path d="M8 2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.4l-3.6 1.9.7-4.1-3-2.9 4.1-.6z"/>');
      case 'heart': return svgWrap('<path d="M8 13.5S2.5 9.8 2.5 5.8a3 3 0 0 1 5.5-1.7 3 3 0 0 1 5.5 1.7c0 4-5.5 7.7-5.5 7.7z"/>');
      case 'spline': return svgWrap('<path d="M2.5 13C7 13 9 3 13.5 3"/><circle cx="2.5" cy="13" r="1.3"/><circle cx="13.5" cy="3" r="1.3"/>');
      case 'activity': return svgWrap('<path d="M1.5 8h2l1.8-4.5 2.7 9 2.2-6.5 1.8 2h2.5"/>');
      case 'trending': return svgWrap('<path d="M2 11.5l4-4 3 2.5 5-5.5"/><path d="M10.5 4.5H14V8"/>');
      case 'sliders': return svgWrap('<path d="M2 4h5M9 4h5M2 8h8M12 8h2M2 12h3M7 12h7"/>');
      case 'camera': return svgWrap('<rect x="1.8" y="4.5" width="8.5" height="7" rx="1.5"/><path d="M10.3 7l3.9-2v6l-3.9-2z"/>');
      case 'video': return svgWrap('<rect x="1.8" y="3.5" width="8.5" height="9" rx="1.5"/><path d="M10.3 6.5l3.9-2v7l-3.9-2z"/>');
      case 'film': return svgWrap('<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M5 3v10M11 3v10M2 8h12"/>');
      case 'layers': return svgWrap('<path d="M8 2l5.5 3L8 8 2.5 5 8 2z"/><path d="M2.5 8.5L8 11.5l5.5-3M2.5 11.5L8 14.5l5.5-3"/>');
      case 'box': return svgWrap('<path d="M8 1.8l5.5 3.1v6.2L8 14.2 2.5 11.1V4.9z"/><path d="M8 8l5.5-3.1M8 8v6.2M8 8L2.5 4.9"/>');
      case 'move': return svgWrap('<path d="M8 2v12M2 8h12M6 4l2-2 2 2M6 12l2 2 2-2M4 6L2 8l2 2M12 6l2 2-2 2"/>');
      case 'crosshair': return svgWrap('<circle cx="8" cy="8" r="3.5"/><path d="M8 1.5v2.5M8 12v2.5M1.5 8H4M12 8h2.5"/>');
      case 'maximize': return svgWrap('<path d="M2.5 5.5V2.5h3M13.5 5.5V2.5h-3M2.5 10.5v3h3M13.5 10.5v3h-3"/>');
      case 'scissors': return svgWrap('<circle cx="4.5" cy="11.5" r="1.7"/><circle cx="11.5" cy="11.5" r="1.7"/><path d="M5.6 10.2L12.5 2.5M10.4 10.2L3.5 2.5"/>');
      case 'copy': return svgWrap('<rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M3 10.5H2.5A1.5 1.5 0 0 1 1 9V2.5A1.5 1.5 0 0 1 2.5 1H9a1.5 1.5 0 0 1 1.5 1.5V3"/>');
      case 'repeat': return svgWrap('<path d="M12 5.5A4.5 4.5 0 1 0 13 9"/><path d="M9.5 5.5H13V2"/>');
      case 'rotate': return svgWrap('<path d="M3.5 6.5A4.8 4.8 0 1 1 3 10"/><path d="M3.5 3v3.5H7"/>');
      case 'flip': return svgWrap('<path d="M8 2.5v11M5.5 5L2.5 8l3 3V5zM10.5 5l3 3-3 3V5z"/>');
      case 'align': return svgWrap('<path d="M8 2v12M3.5 5.5h9M5 10.5h6"/>');
      case 'grid': return svgWrap('<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>');
      case 'type': return svgWrap('<path d="M3.5 4h9M8 4v8.5M6 12.5h4"/>');
      case 'square': return svgWrap('<rect x="2.5" y="3" width="11" height="10" rx="2"/>');
      case 'contrast': return svgWrap('<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11a5.5 5.5 0 0 0 0-11z" fill="currentColor" stroke="none"/>');
      case 'wand': return svgWrap('<path d="M3 13L11.5 4.5M9.5 2.5l1 1M13.5 6.5l-1-1M12.5 2.5l1 1"/>');
      case 'eraser': return svgWrap('<path d="M3 13h10M6 13L3.5 10.5 10 4l2.5 2.5L6 13z"/>');
      case 'image': return svgWrap('<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><path d="M8 6v4.5M6 8.5L8 10.5l2-2"/>');
      case 'folder': return svgWrap('<path d="M2.5 4.5h4l1.5 1.5h5.5v6.5h-11z"/>');
      case 'terminal': return svgWrap('<path d="M3.5 4.5L7 8l-3.5 3.5M8.5 11.5h4"/>');
      case 'eye': return svgWrap('<circle cx="8" cy="8" r="2.2"/><path d="M2.2 8c1.5-3 3.7-4.5 5.8-4.5s4.3 1.5 5.8 4.5c-1.5 3-3.7 4.5-5.8 4.5S3.7 11 2.2 8z"/>');
      case 'lock': return svgWrap('<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>');
      case 'bookmark': return svgWrap('<path d="M4 2.5h8v11l-4-2.8-4 2.8z"/>');
      default: return '';
    }
  }

  function getAutoBtnVisual(type, val, name) {
    var vl = (val || '').toLowerCase();
    var nl = (name || '').toLowerCase();
    if (type === 'solid') {
      var col = (val === '#000000') ? '#cbd5e1' : (val || '#f472b6');
      return { svg: '<svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="11" height="11" rx="2.5" fill="' + (val || '#f472b6') + '" stroke="rgba(255,255,255,0.35)" stroke-width="1.2"/></svg>', color: col, bg: 'rgba(255,255,255,0.08)' };
    }
    if (vl.indexOf('wiggle') >= 0) return { svg: svgWrap('<path d="M1.5 8h2l1.8-4.5 2.7 9 2.2-6.5 1.8 2h2.5"/>'), color: '#34d399', bg: 'rgba(52,211,153,0.16)' };
    if (vl.indexOf('bounce') >= 0 || vl.indexOf('tasty') >= 0) return { svg: svgWrap('<path d="M1.5 12c1.8-7 2.8-7 4.2 0 1-4.5 2-4.5 3 0 .8-2.5 1.7-2.5 2.5 0h3.3"/>'), color: '#4ade80', bg: 'rgba(74,222,128,0.16)' };
    if (vl.indexOf('ease') === 0) return { svg: svgWrap('<path d="M2.5 13C7 13 9 3 13.5 3"/><circle cx="2.5" cy="13" r="1.3"/><circle cx="13.5" cy="3" r="1.3"/>'), color: '#fbbf24', bg: 'rgba(251,191,36,0.16)' };
    if (vl.indexOf('stagger') === 0) return { svg: svgWrap('<path d="M2 4h5M4.5 8h6M7 12h7"/>'), color: '#fb923c', bg: 'rgba(251,146,60,0.16)' };
    if (vl === 'echoup' || vl === 'echouplong') return { svg: svgWrap('<path d="M8 13V3M4.5 6.5L8 3l3.5 3.5"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (vl === 'echodown') return { svg: svgWrap('<path d="M8 3v10M4.5 9.5L8 13l3.5-3.5"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (vl === 'echoright') return { svg: svgWrap('<path d="M3 8h10M9.5 4.5L13 8l-3.5 3.5"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (vl === 'echoleft') return { svg: svgWrap('<path d="M13 8H3M6.5 4.5L3 8l3.5 3.5"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (vl.indexOf('flicker') >= 0) return { svg: svgWrap('<path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8l1-5.5z"/>'), color: '#22d3ee', bg: 'rgba(34,211,238,0.16)' };
    if (vl.indexOf('marker') === 0) return { svg: svgWrap('<path d="M4 2.5h8v11l-4-2.8-4 2.8z"/>'), color: '#fb7185', bg: 'rgba(251,113,133,0.16)' };
    if (vl === 'cam' || vl === 'camdof') return { svg: svgWrap('<rect x="1.8" y="4.5" width="8.5" height="7" rx="1.5"/><path d="M10.3 7l3.9-2v6l-3.9-2z"/>'), color: '#f59e0b', bg: 'rgba(245,158,11,0.16)' };
    if (vl === 'adj' || vl === 'adjfull') return { svg: svgWrap('<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11a5.5 5.5 0 0 0 0-11z" fill="currentColor" stroke="none"/>'), color: '#c084fc', bg: 'rgba(192,132,252,0.16)' };
    if (vl === 'preeach' || vl === 'preall') return { svg: svgWrap('<path d="M8 2l5.5 3L8 8 2.5 5 8 2z"/><path d="M2.5 8.5L8 11.5l5.5-3M2.5 11.5L8 14.5l5.5-3"/>'), color: '#fb923c', bg: 'rgba(251,146,60,0.16)' };
    if (vl === 'dup') return { svg: svgWrap('<rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M3 10.5H2.5A1.5 1.5 0 0 1 1 9V2.5A1.5 1.5 0 0 1 2.5 1H9a1.5 1.5 0 0 1 1.5 1.5V3"/>'), color: '#fdba74', bg: 'rgba(253,186,116,0.16)' };
    if (vl === 'nul' || vl === 'nulsel' || vl === 'nulcam') return { svg: svgWrap('<path d="M8 2v12M2 8h12M6 4l2-2 2 2M6 12l2 2 2-2M4 6L2 8l2 2M12 6l2 2-2 2"/>'), color: '#facc15', bg: 'rgba(250,204,21,0.16)' };
    if (vl === 'toggle3d' || vl === 'switchadv3d' || vl === 'switchclassic3d') return { svg: svgWrap('<path d="M8 1.8l5.5 3.1v6.2L8 14.2 2.5 11.1V4.9z"/><path d="M8 8l5.5-3.1M8 8v6.2M8 8L2.5 4.9"/>'), color: '#2dd4bf', bg: 'rgba(45,212,191,0.16)' };
    if (vl === 'resettx') return { svg: svgWrap('<path d="M3.5 6.5A4.8 4.8 0 1 1 3 10"/><path d="M3.5 3v3.5H7"/>'), color: '#fb7185', bg: 'rgba(251,113,133,0.16)' };
    if (vl === 'workarea' || vl === 'workareareset') return { svg: svgWrap('<path d="M2.5 5.5V2.5h3M13.5 5.5V2.5h-3M2.5 10.5v3h3M13.5 10.5v3h-3"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (vl === 'textbox') return { svg: svgWrap('<rect x="2" y="3.5" width="12" height="9" rx="1.8"/><path d="M5 6.5h6M8 6.5v4"/>'), color: '#60a5fa', bg: 'rgba(96,165,250,0.16)' };
    if (vl === 'trackmatte' || vl === 'trackmatteinv') return { svg: svgWrap('<rect x="2.5" y="2.5" width="7" height="7" rx="1.5"/><rect x="6.5" y="6.5" width="7" height="7" rx="1.5"/>'), color: '#c084fc', bg: 'rgba(192,132,252,0.16)' };
    if (vl === 'cropprecomp') return { svg: svgWrap('<path d="M4.5 2v9.5H14M2 4.5h9.5V14"/>'), color: '#fb923c', bg: 'rgba(251,146,60,0.16)' };
    if (vl === 'unprecomp') return { svg: svgWrap('<path d="M2.5 6.5h11v6.5h-11zM5 6.5V4h6v2.5M8 9.5v-5M6 6.5l2-2 2 2"/>'), color: '#fb923c', bg: 'rgba(251,146,60,0.16)' };
    if (vl === 'addrender') return { svg: svgWrap('<rect x="1.8" y="3.5" width="8.5" height="9" rx="1.5"/><path d="M10.3 6.5l3.9-2v7l-3.9-2z"/>'), color: '#34d399', bg: 'rgba(52,211,153,0.16)' };
    if (vl === 'togglesolo') return { svg: svgWrap('<circle cx="8" cy="8" r="2.2"/><path d="M2.2 8c1.5-3 3.7-4.5 5.8-4.5s4.3 1.5 5.8 4.5c-1.5 3-3.7 4.5-5.8 4.5S3.7 11 2.2 8z"/>'), color: '#facc15', bg: 'rgba(250,204,21,0.16)' };
    if (vl === 'togglelock') return { svg: svgWrap('<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>'), color: '#fbbf24', bg: 'rgba(251,191,36,0.16)' };
    if (vl === 'reverselayer') return { svg: svgWrap('<path d="M3 5.5h8.5a2.5 2.5 0 0 1 0 5H5M5.5 3L3 5.5 5.5 8"/>'), color: '#f472b6', bg: 'rgba(244,114,182,0.16)' };
    if (vl === 'split') return { svg: svgWrap('<circle cx="4.5" cy="11.5" r="1.7"/><circle cx="11.5" cy="11.5" r="1.7"/><path d="M5.6 10.2L12.5 2.5M10.4 10.2L3.5 2.5"/>'), color: '#f472b6', bg: 'rgba(244,114,182,0.16)' };
    if (vl === 'flip' || vl === 'flipy') return { svg: svgWrap('<path d="M8 2.5v11M5.5 5L2.5 8l3 3V5zM10.5 5l3 3-3 3V5z"/>'), color: '#2dd4bf', bg: 'rgba(45,212,191,0.16)' };
    if (vl.indexOf('anchor') === 0) return { svg: svgWrap('<circle cx="8" cy="8" r="3.5"/><path d="M8 1.5v2.5M8 12v2.5M1.5 8H4M12 8h2.5"/>'), color: '#fbbf24', bg: 'rgba(251,191,36,0.16)' };
    if (vl === 'center') return { svg: svgWrap('<path d="M2.5 4h11M4.5 8h7M2.5 12h11"/>'), color: '#60a5fa', bg: 'rgba(96,165,250,0.16)' };
    if (vl === 'noexpr') return { svg: svgWrap('<path d="M3 13h10M6 13L3.5 10.5 10 4l2.5 2.5L6 13z"/>'), color: '#f87171', bg: 'rgba(248,113,113,0.16)' };
    if (vl.indexOf('posterize') >= 0 || nl.indexOf('fps') >= 0) return { svg: svgWrap('<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M5 3v10M11 3v10M2 8h12"/>'), color: '#a78bfa', bg: 'rgba(167,139,250,0.16)' };
    if (vl.indexOf('glow') >= 0 || nl.indexOf('glow') >= 0) return { svg: svgWrap('<circle cx="8" cy="8" r="2.8"/><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3"/>'), color: '#60a5fa', bg: 'rgba(96,165,250,0.18)' };
    if (vl.indexOf('shadow') >= 0) return { svg: svgWrap('<rect x="2.5" y="2.5" width="7.5" height="7.5" rx="1.5"/><path d="M6 13.5h6a1.5 1.5 0 0 0 1.5-1.5V6"/>'), color: '#c084fc', bg: 'rgba(192,132,252,0.16)' };
    if (vl.indexOf('loopout') >= 0) return { svg: svgWrap('<path d="M12 5.5A4.5 4.5 0 1 0 13 9"/><path d="M9.5 5.5H13V2"/>'), color: '#34d399', bg: 'rgba(52,211,153,0.16)' };
    if (vl === 'snapstart' || vl === 'trimin' || vl === 'trimout') return { svg: svgWrap('<circle cx="4.5" cy="11.5" r="1.7"/><circle cx="11.5" cy="11.5" r="1.7"/><path d="M5.6 10.2L12.5 2.5M10.4 10.2L3.5 2.5"/>'), color: '#fb923c', bg: 'rgba(251,146,60,0.16)' };
    if (vl.indexOf('fade') === 0) return { svg: svgWrap('<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11a5.5 5.5 0 0 0 0-11z" fill="currentColor" stroke="none"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (vl.indexOf('fit') === 0) return { svg: svgWrap('<path d="M2.5 5.5V2.5h3M13.5 5.5V2.5h-3M2.5 10.5v3h3M13.5 10.5v3h-3"/>'), color: '#60a5fa', bg: 'rgba(96,165,250,0.16)' };
    if (vl === 'togglemb') return { svg: svgWrap('<path d="M2 5.5h8.5a2 2 0 1 0-2-2M2 8.5h11a1.8 1.8 0 1 1-1.8 1.8M2 11.5h6"/>'), color: '#22d3ee', bg: 'rgba(34,211,238,0.16)' };
    if (vl === 'sepdim') return { svg: svgWrap('<path d="M8 13V7M8 7L3.5 2.5M8 7l4.5-4.5M3.5 5.5v-3h3M9.5 2.5h3v3"/>'), color: '#facc15', bg: 'rgba(250,204,21,0.16)' };
    if (vl === 'mirrorkeys' || vl === 'clonekeys' || vl === 'overshootpop') return { svg: svgWrap('<path d="M3 5.5h10M10.5 3L13 5.5 10.5 8M13 10.5H3M5.5 8L3 10.5 5.5 13"/>'), color: '#fbbf24', bg: 'rgba(251,191,36,0.16)' };
    if (vl.indexOf('motiontile') === 0) return { svg: svgWrap('<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>'), color: '#a78bfa', bg: 'rgba(167,139,250,0.16)' };
    if (vl.indexOf('align') === 0 || vl === 'distributex') return { svg: svgWrap('<path d="M8 2v12M3.5 5.5h9M5 10.5h6"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (vl === 'saveframe') return { svg: svgWrap('<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><path d="M8 6v4.5M6 8.5L8 10.5l2-2"/>'), color: '#34d399', bg: 'rgba(52,211,153,0.16)' };
    if (vl === 'tidyproject') return { svg: svgWrap('<path d="M2.5 4.5h4l1.5 1.5h5.5v6.5h-11z"/>'), color: '#60a5fa', bg: 'rgba(96,165,250,0.16)' };

    if (type === 'effect') return { svg: svgWrap('<path d="M8 1.8l1.4 3.8 3.8 1.4-3.8 1.4L8 12.2 6.6 8.4 2.8 7l3.8-1.4z"/>'), color: '#a78bfa', bg: 'rgba(167,139,250,0.16)' };
    if (type === 'expr') return { svg: svgWrap('<path d="M5.5 4L2.5 8l3 4M10.5 4l3 4-3 4"/>'), color: '#4ade80', bg: 'rgba(74,222,128,0.16)' };
    if (type === 'preset') return { svg: svgWrap('<path d="M8 2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.4l-3.6 1.9.7-4.1-3-2.9 4.1-.6z"/>'), color: '#60a5fa', bg: 'rgba(96,165,250,0.16)' };
    if (type === 'textAnim') return { svg: svgWrap('<path d="M3.5 4h9M8 4v8.5M6 12.5h4"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
    if (type === 'precomp') return { svg: svgWrap('<path d="M8 2l5.5 3L8 8 2.5 5 8 2z"/><path d="M2.5 8.5L8 11.5l5.5-3M2.5 11.5L8 14.5l5.5-3"/>'), color: '#fb923c', bg: 'rgba(251,146,60,0.16)' };
    if (type === 'model3d') return { svg: svgWrap('<path d="M8 1.8l5.5 3.1v6.2L8 14.2 2.5 11.1V4.9z"/><path d="M8 8l5.5-3.1M8 8v6.2M8 8L2.5 4.9"/>'), color: '#2dd4bf', bg: 'rgba(45,212,191,0.16)' };
    if (type === 'script') return { svg: svgWrap('<path d="M3.5 4.5L7 8l-3.5 3.5M8.5 11.5h4"/>'), color: '#f59e0b', bg: 'rgba(245,158,11,0.16)' };
    return { svg: svgWrap('<path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8l1-5.5z"/>'), color: '#f59e42', bg: 'rgba(245,158,66,0.16)' };
  }

  function getBtnVisual(type, val, name, customIcon, customAccent) {
    var auto = getAutoBtnVisual(type, val, name);
    var customSvg = customIcon ? getIconSvgById(customIcon) : '';
    var tinted = customAccent ? hexToRgba(customAccent, 0.2) : '';
    return {
      svg: customSvg || auto.svg,
      color: customAccent || auto.color,
      bg: tinted || auto.bg
    };
  }

  function applyCardColorStyle(el, accent, cStyle) {
    el.style.background = '';
    el.style.borderColor = '';
    if (!accent) return;
    var st = cStyle || 'tint';
    if (st === 'bar') return;
    if (st === 'fill') {
      var bgF = hexToRgba(accent, 0.32);
      if (bgF) el.style.background = bgF;
      el.style.borderColor = hexToRgba(accent, 0.72) || accent;
      return;
    }
    var bgT = hexToRgba(accent, 0.15);
    if (bgT) el.style.background = bgT;
    el.style.borderColor = hexToRgba(accent, 0.44) || accent;
  }

  var QUICK_BINDS = ['Ctrl+Alt+1','Ctrl+Alt+2','Ctrl+Alt+3','Ctrl+Alt+Q','Alt+Q','Shift+M','F2','F3'];
  var ACCENT_SWATCHES = ['','#2680eb','#a855f7','#ec4899','#f43f5e','#f97316','#f59e0b','#22c55e','#06b6d4'];
  var BADGE_PRESETS = ['★','FX','3D','TOP'];
  var BUILTIN_ACTS = [
    ['cam', '3D Камера + Null', '3D Camera + Null'],
    ['nul', 'Нуль по центру компа', 'Comp-Fitted Null'],
    ['nulCam', 'Нуль орбиты камеры', 'Camera Orbit Null'],
    ['adj', 'Adjustment по слою', 'Adjustment to Selection'],
    ['textBox', 'Авто-плашка под текст', 'Auto Text Box'],
    ['trackMatte', 'Track Matte (Alpha)', 'Track Matte (Alpha)'],
    ['easeCopy', 'Копировать Ease', 'Copy Ease'],
    ['easePaste', 'Вставить Ease', 'Paste Ease'],
    ['ease75', 'Ease 75/75', 'Ease 75/75'],
    ['easeExpo', 'Ease Expo (88/12)', 'Ease Expo (88/12)'],
    ['mirrorKeys', 'Отразить ключи (Mirror)', 'Mirror Keyframes'],
    ['cloneKeys', 'Копировать ключи на CTI', 'Clone Keys to CTI'],
    ['overshootPop', 'Pop-In Overshoot (Scale)', 'Pop-In Overshoot (Scale)'],
    ['motionTile300', 'Motion Tile 300% + Mirror', 'Motion Tile 300% + Mirror'],
    ['alignCenter', 'Выровнять по центру', 'Align Center'],
    ['alignX', 'Выровнять по X', 'Align X'],
    ['alignY', 'Выровнять по Y', 'Align Y'],
    ['distributeX', 'Распределить по X', 'Distribute X'],
    ['saveFrame', 'Сохранить кадр PNG', 'Save Frame PNG'],
    ['tidyProject', 'Порядок в проекте', 'Tidy Project'],
    ['stagger4', 'Лесенка +4f', 'Stagger +4f'],
    ['split', 'Разрезать (CTI)', 'Split Layer (CTI)'],
    ['toggle3d', 'Вкл/Выкл 3D слой', 'Toggle 3D Layer'],
    ['resetTx', 'Сбросить Transform', 'Reset Transform'],
    ['workArea', 'Work Area по слоям', 'Work Area to Selection'],
    ['anchorMid', 'Якорь в центр', 'Center Anchor'],
    ['snapStart', 'Старт к курсору', 'Snap Start to CTI'],
    ['fadeInOut', 'Fade In/Out (10f)', 'Fade In/Out (10f)'],
    ['fitComp', 'Подогнать под комп', 'Fit to Comp'],
    ['preEach', 'Прекомпоз по одному', 'Pre-compose Each'],
    ['cropPrecomp', 'Обрезать прекомпоз', 'Crop Precomp'],
    ['unPrecomp', 'Распаковать прекомпоз', 'Un-Precompose'],
    ['addRender', 'В Render Queue', 'Add to Render Queue'],
    ['toggleSolo', 'Solo вкл/выкл', 'Toggle Solo'],
    ['toggleLock', 'Блокировка слоя', 'Toggle Lock'],
    ['reverseLayer', 'Реверс слоя', 'Time-Reverse Layer'],
    ['dup', 'Дубликат прекомпоза', 'True Duplicate Comp'],
    ['sepDim', 'Разделить X/Y/Z', 'Separate Dimensions'],
    ['toggleMB', 'Motion Blur', 'Toggle Motion Blur'],
    ['noexpr', 'Убрать выражения', 'Remove Expressions']
  ];
  var SCRIPTLET_PRESETS = [
    ['Z-Параллакс (+200px)', 'Z-Depth (+200px)', '// Z-Depth spread\\nvar step = 200;\\nfor (var k = 0; k < layers.length; k++) {\\n  layers[k].threeDLayer = true;\\n  var p = layers[k].property("ADBE Transform Group").property("ADBE Position");\\n  var v = p.value;\\n  p.setValue([v[0], v[1], k * step]);\\n}'],
    ['Сетка 3 колонки', 'Grid 3-Column Layout', '// Arrange selected layers in 3-column grid\\nvar cols = 3, padX = 360, padY = 240;\\nvar ox = comp.width / 2 - padX, oy = comp.height / 2 - padY * Math.floor((layers.length - 1) / (cols * 2));\\nfor (var k = 0; k < layers.length; k++) {\\n  var col = k % cols, row = Math.floor(k / cols);\\n  layers[k].property("ADBE Transform Group").property("ADBE Position").setValue([ox + col * padX, oy + row * padY]);\\n}'],
    ['Разбить текст по словам', 'Split Text by Words', '// Split active TextLayer into individual word layers\\nvar l = layer;\\nif (l instanceof TextLayer) {\\n  var words = l.property("Source Text").value.text.split(/\\\\s+/);\\n  var basePos = l.property("ADBE Transform Group").property("ADBE Position").value;\\n  for (var w = 0; w < words.length; w++) {\\n    if (!words[w]) continue;\\n    var nw = l.duplicate();\\n    nw.name = words[w];\\n    nw.property("Source Text").setValue(words[w]);\\n    nw.property("ADBE Transform Group").property("ADBE Position").setValue([basePos[0] + w * 140, basePos[1]]);\\n  }\\n  l.enabled = false;\\n}'],
    ['Обратить порядок', 'Reverse Layers', '// Reverse selected layers order\\nif (layers.length > 1) {\\n  for (var k = layers.length - 1; k >= 0; k--) {\\n    layers[k].moveToBeginning();\\n  }\\n}'],
    ['Выделить тексты', 'Select Text Layers', '// Select all text layers in comp\\nfor (var j = 1; j <= comp.numLayers; j++) {\\n  var lyr = comp.layer(j);\\n  lyr.selected = (lyr instanceof TextLayer);\\n}'],
    ['Solo вкл/выкл', 'Toggle Solo', '// Toggle Solo per selected layer\\nL[i].solo = !L[i].solo;'],
    ['Переименовать #', 'Batch Rename #', '// Rename selected layers sequentially\\nfor (var k = 0; k < layers.length; k++) {\\n  layers[k].name = "Layer_" + (k + 1);\\n}'],
    ['Камера + Null Rig', 'Camera + Null Rig', '// Bind active camera to centered 3D Null\\nvar n = comp.layers.addNull();\\nn.name = "CAM_RIG";\\nn.threeDLayer = true;\\nn.inPoint = 0; n.outPoint = comp.duration;\\nn.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([50, 50, 0]);\\nn.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width/2, comp.height/2, 0]);\\nif (comp.activeCamera) comp.activeCamera.setParentWithJump(n);']
  ];
  var SECTION_DEFS = [
    ['effect', 'Эффекты', 'Effects'],
    ['act', 'Действия', 'Actions'],
    ['expr', 'Выражения', 'Expressions'],
    ['textAnim', 'Текст', 'Text'],
    ['preset', 'Пресеты', 'Presets'],
    ['precomp', 'Прекомпозы', 'Precomps'],
    ['model3d', '3D', '3D'],
    ['solid', 'Фоны', 'Solids']
  ];

  var BTN_EN = {
    'm-wiggle': { name: 'wiggle(3, 20)', desc: 'Wiggle · Shift: fast · Alt: smooth · Ctrl: X only', shift: 'wiggle(6, 40)', alt: 'wiggle(1, 15)', ctrl: 'wiggle X' },
    'm-bounce': { name: 'Bounce', desc: 'Inertial bounce · Shift: TASTY · Alt: soft', shift: 'TASTY BOUNCE', alt: 'Soft Bounce' },
    'm-loop': { name: 'loopOut()', desc: 'Loop keyframes · Shift: PingPong · Alt: Offset', shift: 'PingPong', alt: 'Offset' },
    'm-ease': { name: 'Ease 75/75', desc: 'Ease 75% · Shift: Snap In · Alt: Smooth Out · Ctrl: Linear', shift: 'Snap In 85/15', alt: 'Smooth Out 15/85', ctrl: 'Linear' },
    'm-easecopy': { name: 'Copy Ease', desc: 'Copy keyframe ease curve · Shift: Paste Ease · Alt: Expo 88/12', shift: 'Paste Ease', alt: 'Expo 88/12' },
    'm-keys': { name: 'Keys ↔', desc: 'Mirror selected keyframes · Shift: clone to CTI · Alt: Pop-In 112%', shift: 'Clone to CTI', alt: 'Pop-In 112%' },
    'm-align': { name: 'Align', desc: 'Center in comp · Shift: center X · Alt: center Y · Ctrl: distribute X', shift: 'Align X', alt: 'Align Y', ctrl: 'Distribute X' },
    'm-tile': { name: 'Motion Tile', desc: 'Motion Tile 300% + Mirror Edges · Shift: 400% · Alt: 200%', shift: 'Tile 400%', alt: 'Tile 200%' },
    'm-frame': { name: 'Save PNG', desc: 'Save current frame as PNG · Shift: Render Queue · Alt: Tidy Project', shift: 'Render Queue', alt: 'Tidy Project' },
    'm-stagger': { name: 'Stagger +4f', desc: 'Stagger layers +4f · Shift: +2f · Alt: +8f · Ctrl: Sequence', shift: 'Stagger +2f', alt: 'Stagger +8f', ctrl: 'Sequence' },
    'm-anchor-mid': { name: 'Center Anchor', desc: 'Center anchor · Shift: Top · Alt: Bottom · Ctrl: Center Comp', shift: 'Anchor ↑', alt: 'Anchor ↓', ctrl: 'Center Comp' },
    'm-trim': { name: 'Snap to CTI', desc: 'Move start to CTI · Shift: Trim In · Alt: Trim Out', shift: 'Trim In [', alt: 'Trim Out ]' },
    'm-split': { name: 'Split CTI', desc: 'Split selected layers at CTI' },
    'm-fade': { name: 'Fade In/Out', desc: '10f Opacity fade · Shift: Fade In · Alt: Fade Out', shift: 'Fade In', alt: 'Fade Out' },
    'm-fit': { name: 'Fit Comp', desc: 'Fit layer to comp · Shift: Fit Width · Alt: Fit Height', shift: 'Fit Width', alt: 'Fit Height' },
    'm-pre-each': { name: 'Pre-compose', desc: 'Pre-compose each · Shift: together · Alt: duplicate comp · Ctrl: un-precompose', shift: 'Pre-compose All', alt: 'Duplicate Comp', ctrl: 'Un-Precompose' },
    'm-crop': { name: 'Crop Precomp', desc: 'Trim precomp bounds · Shift: Un-Precompose · Alt: Render Queue', shift: 'Un-Precompose', alt: 'Render Queue' },
    'm-dup': { name: 'Duplicate', desc: 'True comp duplicate' },
    'm-nul': { name: 'Parent Null', desc: '3D Null fitted to comp center & duration · Shift: selection center · Alt / Ctrl: camera orbit', shift: 'Selection Null', alt: 'Camera Orbit Null', ctrl: 'Camera Orbit Null' },
    'm-adj': { name: 'Adjustment', desc: 'Adjustment layer to selection · Shift: full comp', shift: 'Adj Full Comp' },
    'm-cam': { name: '3D CAM', desc: '30mm two-node centered camera + CAM CTRL · Shift: + DOF', shift: '3D CAM + DOF' },
    'm-3d': { name: '3D Layer', desc: 'Toggle 3D layer · Shift: Advanced 3D · Alt: Reset Transform', shift: 'Advanced 3D', alt: 'Reset Trans.' },
    'm-textbox': { name: 'Text Box', desc: 'Auto responsive shape box · Shift: Alpha Matte · Alt: Inverted Matte', shift: 'Track Matte', alt: 'Inv. Matte' },
    'm-workarea': { name: 'Work Area', desc: 'Fit Work Area to layers · Shift: full comp', shift: 'Full Comp' },
    'm-solo': { name: 'Solo', desc: 'Toggle Solo · Shift: Toggle Lock · Alt: Time-Reverse layer', shift: 'Lock Layer', alt: 'Reverse Layer' },
    'm-sep': { name: 'Separate XY', desc: 'Toggle Separate Dimensions on Position' },
    'm-mb': { name: 'Motion Blur', desc: 'Toggle Motion Blur on layers and comp' },
    'm-12fps': { name: '12FPS', desc: 'Posterize Time 12fps · Shift: 8fps · Alt: 6fps', shift: '8FPS', alt: '6FPS' },
    'm-zdepth': { name: 'Z-Parallax', desc: 'Scriptlet: make 3D & spread layers in Z (+200px)' },
    'm-noexpr': { name: 'Remove Expr', desc: 'Remove all expressions on selected layers' }
  };

  function getSectionId(type) {
    return type === 'script' ? 'act' : (type || 'act');
  }

  var state = {
    profiles: DEFAULT_PROFILES,
    activeId: DEFAULT_PROFILES[0].id,
    cleanMode: false,
    iconOnly: false,
    groupSections: false,
    showLibsTab: true,
    themeMode: 'auto',
    btnScale: 100,
    lang: 'ru',
    v5Extras: true,
    v6Clean: true,
    v7Tools: true,
    v8Tools: true,
    v9Ux: true,
    v10Orbit: true,
    v11Clean: true
  };
  try {
    var saved = localStorage.getItem('saer_panel_v4_state');
    if (saved) state = JSON.parse(saved);
  } catch (e) {}
  if (typeof state.cleanMode !== 'boolean') state.cleanMode = false;
  if (typeof state.iconOnly !== 'boolean') state.iconOnly = false;
  if (typeof state.groupSections !== 'boolean') state.groupSections = false;
  if (typeof state.showLibsTab !== 'boolean') state.showLibsTab = true;
  if (state.themeMode !== 'auto' && state.themeMode !== 'dark') state.themeMode = 'auto';
  if (typeof state.btnScale !== 'number') state.btnScale = 100;
  if (state.lang !== 'en' && state.lang !== 'ru') state.lang = 'ru';

  function t(ru, en) { return state.lang === 'en' ? en : ru; }
  function locBtn(it, mod, fallback) {
    if (state.lang !== 'en') return fallback;
    var e = BTN_EN[it.id];
    if (!e) return fallback;
    if (mod === 'base') return e.name || fallback;
    return e[mod] || fallback;
  }
  function locProf(p) {
    if (state.lang === 'en' && p.id === 'main-library' && p.name === 'ОСНОВНАЯ') return 'MAIN';
    return p.name;
  }

  var EXPR_SNIPPETS = {
    BOUNCE: '// Saer Bounce\\namp = 0.05;\\nfreq = 3.0;\\ndecay = 5.0;\\nn = 0;\\nif (numKeys > 0) {\\n  n = nearestKey(time).index;\\n  if (key(n).time > time) n--;\\n}\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }',
    TASTY: '// Saer TASTY Bounce\\namp = 0.09;\\nfreq = 2.5;\\ndecay = 4.0;\\nn = 0;\\nif (numKeys > 0) {\\n  n = nearestKey(time).index;\\n  if (key(n).time > time) n--;\\n}\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }',
    BOUNCE_SOFT: '// Saer Soft Bounce\\namp = 0.03;\\nfreq = 2.0;\\ndecay = 6.0;\\nn = 0;\\nif (numKeys > 0) {\\n  n = nearestKey(time).index;\\n  if (key(n).time > time) n--;\\n}\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }'
  };
  if (state && Array.isArray(state.profiles)) {
    state.profiles.forEach(function(pr) {
      if (!Array.isArray(pr.items)) return;
      pr.items.forEach(function(it) {
        if (it.type === 'expr' && EXPR_SNIPPETS[it.value]) it.value = EXPR_SNIPPETS[it.value];
        if (it.modifiers) {
          ['shift', 'alt', 'ctrl'].forEach(function(mk) {
            if (it.modifiers[mk] && EXPR_SNIPPETS[it.modifiers[mk].value]) {
              it.modifiers[mk].value = EXPR_SNIPPETS[it.modifiers[mk].value];
            }
          });
        }
      });
    });
    if (!state.v5Extras) {
      var extraIds = ['m-loop', 'm-trim', 'm-fade', 'm-fit', 'm-mb', 'm-sep'];
      var defMain = DEFAULT_PROFILES[0];
      var targetPr = state.profiles.filter(function(p) { return p.id === 'main-library'; })[0] || state.profiles[0];
      if (targetPr && defMain && Array.isArray(defMain.items)) {
        var existing = {};
        targetPr.items.forEach(function(it) { existing[it.id] = true; });
        defMain.items.forEach(function(it) {
          if (extraIds.indexOf(it.id) >= 0 && !existing[it.id]) {
            targetPr.items.push(JSON.parse(JSON.stringify(it)));
          }
        });
      }
      state.v5Extras = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e2) {}
    }
    if (!state.v6Clean) {
      var removeIds = ['m-echo-up', 'm-echo-down', 'm-echo-right', 'm-echo-left', 'm-flicker', 'm-marker-end', 'm-deepglow', 'm-dropshadow', 'm-bg-black', 'm-flip', 'm-center'];
      var mainPr = state.profiles.filter(function(p) { return p.id === 'main-library'; })[0] || state.profiles[0];
      if (mainPr && Array.isArray(mainPr.items)) {
        mainPr.items = mainPr.items.filter(function(it) { return removeIds.indexOf(it.id) < 0; });
        mainPr.items.forEach(function(it) {
          if (it.id === 'm-anchor-mid') {
            it.modifiers = it.modifiers || {};
            if (!it.modifiers.ctrl) it.modifiers.ctrl = { label: 'Центр компа', value: 'center' };
          }
        });
      }
      state.v6Clean = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e3) {}
    }
    if (!state.v7Tools) {
      var v7Ids = ['m-split', 'm-3d', 'm-workarea', 'm-zdepth'];
      var defMain7 = DEFAULT_PROFILES[0];
      var mainPr7 = state.profiles.filter(function(p) { return p.id === 'main-library'; })[0] || state.profiles[0];
      if (mainPr7 && defMain7 && Array.isArray(defMain7.items)) {
        var exist7 = {};
        mainPr7.items.forEach(function(it) { exist7[it.id] = true; });
        defMain7.items.forEach(function(it) {
          if (v7Ids.indexOf(it.id) >= 0 && !exist7[it.id]) {
            mainPr7.items.push(JSON.parse(JSON.stringify(it)));
          }
        });
        mainPr7.items.forEach(function(it) {
          if (it.id === 'm-nul' && !it.modifiers) {
            it.description = '3D Null строго по центру и длительности компа · Shift: центр слоёв · Alt: орбита камеры';
            it.modifiers = {
              shift: { label: 'Null по слоям', value: 'nulSel' },
              alt: { label: 'Null камеры', value: 'nulCam' }
            };
          }
        });
      }
      state.v7Tools = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e4) {}
    }
    if (!state.v8Tools) {
      var v8Ids = ['m-easecopy', 'm-textbox', 'm-crop', 'm-solo'];
      var defMain8 = DEFAULT_PROFILES[0];
      var mainPr8 = state.profiles.filter(function(p) { return p.id === 'main-library'; })[0] || state.profiles[0];
      if (mainPr8 && defMain8 && Array.isArray(defMain8.items)) {
        var exist8 = {};
        mainPr8.items.forEach(function(it) { exist8[it.id] = true; });
        defMain8.items.forEach(function(it) {
          if (v8Ids.indexOf(it.id) >= 0 && !exist8[it.id]) {
            mainPr8.items.push(JSON.parse(JSON.stringify(it)));
          }
        });
      }
      state.v8Tools = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e5) {}
    }
    if (!state.v9Ux) {
      state.cleanMode = false;
      state.showLibsTab = true;
      state.v9Ux = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e6) {}
    }
    if (!state.v10Orbit) {
      state.profiles.forEach(function(pr10) {
        if (!Array.isArray(pr10.items)) return;
        pr10.items.forEach(function(it10) {
          if (it10.id === 'm-nul') {
            it10.description = '3D Null строго по центру и длительности компа · Shift: центр слоёв · Alt / Ctrl: орбита камеры';
            it10.modifiers = it10.modifiers || {};
            if (!it10.modifiers.shift) it10.modifiers.shift = { label: 'Null по слоям', value: 'nulSel' };
            if (!it10.modifiers.alt) it10.modifiers.alt = { label: 'Null камеры', value: 'nulCam' };
            if (!it10.modifiers.ctrl) it10.modifiers.ctrl = { label: 'Орбита камеры', value: 'nulCam' };
          }
        });
      });
      state.v10Orbit = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e7) {}
    }
    if (!state.v11Clean) {
      var junkIds11 = ['m-mb','m-solo','m-3d','m-sep','m-workarea','m-split','m-crop','m-dup','m-zdepth','m-12fps'];
      var mainPr11 = state.profiles.filter(function(p) { return p.id === 'main-library'; })[0] || state.profiles[0];
      var defMain11 = DEFAULT_PROFILES[0];
      if (mainPr11 && Array.isArray(mainPr11.items)) {
        mainPr11.items = mainPr11.items.filter(function(it) { return junkIds11.indexOf(it.id) < 0; });
        mainPr11.items.forEach(function(it) {
          if (it.id === 'm-pre-each') {
            it.description = 'По одному · Shift: вместе · Alt: дубликат прекомпоза · Ctrl: распаковать';
            it.modifiers = it.modifiers || {};
            if (!it.modifiers.shift) it.modifiers.shift = { label: 'Прекомпоз вместе', value: 'preAll' };
            if (!it.modifiers.alt) it.modifiers.alt = { label: 'Дубликат компа', value: 'dup' };
            if (!it.modifiers.ctrl) it.modifiers.ctrl = { label: 'Распаковать', value: 'unPrecomp' };
          }
        });
        if (defMain11 && Array.isArray(defMain11.items)) {
          var ex11 = {};
          mainPr11.items.forEach(function(it) { ex11[it.id] = true; });
          ['m-keys', 'm-align', 'm-tile', 'm-frame'].forEach(function(addId) {
            if (!ex11[addId]) {
              var found = defMain11.items.filter(function(x) { return x.id === addId; })[0];
              if (found) mainPr11.items.push(JSON.parse(JSON.stringify(found)));
            }
          });
        }
      }
      state.v11Clean = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e8) {}
    }
  }

  var curView = 'panel';
  var activeSection = 'all';
  var modState = { shift: false, alt: false, ctrl: false };
  var lastMouseMods = { shift: false, alt: false, ctrl: false };
  var searchTimer = null;
  var editingId = null;
  var editingOrigProfId = null;
  var edHotkeyCode = '';
  var edIcon = '';
  var edAccent = '';
  var edColorStyle = 'tint';
  var edIconOpen = false;
  var edAdvOpen = false;
  var pickingLibId = null;
  var libPickedIds = {};
  var libPickDestId = '';
  var selectMode = false;
  var selectedBtnIds = {};
  var selNewLibOpen = false;
  var recMode = null; // 'button' | profileId
  var dragInfo = null;
  var skipClick = false;
  var themeListenerAttached = false;
  var $ = function(id) { return document.getElementById(id); };

  function saveState() {
    try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e) {}
  }

  function clampByte(n) { return Math.max(0, Math.min(255, Math.round(n))); }
  function rgbStr(r, g, b) { return 'rgb(' + clampByte(r) + ',' + clampByte(g) + ',' + clampByte(b) + ')'; }

  function syncAeHostTheme() {
    var docStyle = document.documentElement.style;
    if (state.themeMode === 'dark' || !window.__adobe_cep__ || !window.__adobe_cep__.getHostEnvironment) {
      docStyle.setProperty('--bg', '#1d1d1d');
      docStyle.setProperty('--header-bg', '#232323');
      docStyle.setProperty('--surface', '#2a2a2a');
      docStyle.setProperty('--surface-hover', '#333333');
      docStyle.setProperty('--input-bg', '#161616');
      docStyle.setProperty('--sub-bg', '#181818');
      docStyle.setProperty('--border', 'rgba(255,255,255,0.09)');
      docStyle.setProperty('--text', '#e0e0e0');
      docStyle.setProperty('--muted', '#8e8e8e');
      docStyle.setProperty('--btn-highlight', 'inset 0 1px 0 rgba(255,255,255,0.06)');
      docStyle.setProperty('--btn-shadow', '0 1px 2px rgba(0,0,0,0.28)');
      docStyle.setProperty('--ico-ring', 'inset 0 0 0 1px rgba(255,255,255,0.1)');
      docStyle.setProperty('--slider-track', 'rgba(255,255,255,0.12)');
      docStyle.setProperty('--mod-bar', 'rgba(75,156,245,0.55)');
      return;
    }
    try {
      var envRaw = window.__adobe_cep__.getHostEnvironment();
      var env = typeof envRaw === 'string' ? JSON.parse(envRaw) : envRaw;
      var col = env && env.appSkinInfo && env.appSkinInfo.panelBackgroundColor && env.appSkinInfo.panelBackgroundColor.color;
      if (col && typeof col.red === 'number') {
        var r = col.red, g = col.green, b = col.blue;
        var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        docStyle.setProperty('--bg', rgbStr(r, g, b));
        if (lum < 128) {
          docStyle.setProperty('--header-bg', rgbStr(r + 6, g + 6, b + 6));
          docStyle.setProperty('--surface', rgbStr(r + 13, g + 13, b + 13));
          docStyle.setProperty('--surface-hover', rgbStr(r + 23, g + 23, b + 23));
          docStyle.setProperty('--input-bg', rgbStr(r - 7, g - 7, b - 7));
          docStyle.setProperty('--sub-bg', rgbStr(r - 4, g - 4, b - 4));
          docStyle.setProperty('--border', 'rgba(255,255,255,0.09)');
          docStyle.setProperty('--text', '#e0e0e0');
          docStyle.setProperty('--muted', '#8e8e8e');
          docStyle.setProperty('--btn-highlight', 'inset 0 1px 0 rgba(255,255,255,0.06)');
          docStyle.setProperty('--btn-shadow', '0 1px 2px rgba(0,0,0,0.28)');
          docStyle.setProperty('--ico-ring', 'inset 0 0 0 1px rgba(255,255,255,0.1)');
          docStyle.setProperty('--slider-track', 'rgba(255,255,255,0.12)');
          docStyle.setProperty('--mod-bar', 'rgba(75,156,245,0.55)');
        } else {
          docStyle.setProperty('--header-bg', rgbStr(r - 6, g - 6, b - 6));
          docStyle.setProperty('--surface', rgbStr(r - 14, g - 14, b - 14));
          docStyle.setProperty('--surface-hover', rgbStr(r - 22, g - 22, b - 22));
          docStyle.setProperty('--input-bg', rgbStr(r + 10, g + 10, b + 10));
          docStyle.setProperty('--sub-bg', rgbStr(r - 9, g - 9, b - 9));
          docStyle.setProperty('--border', 'rgba(0,0,0,0.14)');
          docStyle.setProperty('--text', '#1d1d1d');
          docStyle.setProperty('--muted', '#555555');
          docStyle.setProperty('--btn-highlight', 'inset 0 1px 0 rgba(255,255,255,0.6)');
          docStyle.setProperty('--btn-shadow', '0 1px 2px rgba(0,0,0,0.08)');
          docStyle.setProperty('--ico-ring', 'inset 0 0 0 1px rgba(0,0,0,0.08)');
          docStyle.setProperty('--slider-track', 'rgba(0,0,0,0.16)');
          docStyle.setProperty('--mod-bar', 'rgba(20,115,230,0.55)');
        }
      }
    } catch (e) {}
    if (!themeListenerAttached && window.__adobe_cep__ && window.__adobe_cep__.addEventListener) {
      themeListenerAttached = true;
      window.__adobe_cep__.addEventListener('com.adobe.csxs.events.ThemeColorChanged', syncAeHostTheme);
    }
  }

  var toastTimer = null;
  function setStatus(text, isErr) {
    $('msg').textContent = text;
    if (isErr && state.cleanMode && curView === 'panel') {
      var t = $('errToast');
      if (t) {
        t.textContent = text;
        t.style.display = 'block';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function() { t.style.display = 'none'; }, 2800);
      }
    }
  }

  function applyBtnSize() {
    var pct = Math.max(60, Math.min(200, Number(state.btnScale) || 100));
    var sc = pct / 100;
    var w = state.iconOnly ? Math.round(36 * sc) : Math.round(100 * sc);
    var h = Math.round(30 * sc);
    var fontPx = Math.max(9, Math.round(11 * (0.35 + 0.65 * sc)));
    var icoPx = Math.max(12, Math.round((state.iconOnly ? 20 : 16) * sc));
    var padX = state.iconOnly ? Math.max(3, Math.round(5 * sc)) : Math.max(4, Math.round(7 * sc));
    var gapPx = state.iconOnly ? 0 : Math.max(3, Math.round(5 * sc));
    var rootStyle = $('root').style;
    rootStyle.setProperty('--btn-w', w + 'px');
    rootStyle.setProperty('--btn-h', h + 'px');
    rootStyle.setProperty('--btn-font', fontPx + 'px');
    rootStyle.setProperty('--btn-ico', icoPx + 'px');
    rootStyle.setProperty('--btn-pad-x', padX + 'px');
    rootStyle.setProperty('--btn-gap', gapPx + 'px');
    if ($('setScaleRange')) $('setScaleRange').value = String(pct);
    if ($('setScaleVal')) $('setScaleVal').textContent = pct + '%';
  }

  function renderSettingsProfiles() {
    var sel = $('setProfSel');
    if (!sel) return;
    sel.innerHTML = '';
    state.profiles.forEach(function(p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = locProf(p) + ' (' + p.items.length + ')';
      if (p.id === state.activeId) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function renderEditorTargetProfiles(targetId) {
    var sel = $('edTargetProf');
    if (!sel) return;
    var chosen = targetId || state.activeId;
    sel.innerHTML = '';
    state.profiles.forEach(function(p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = locProf(p) + ' (' + p.items.length + ')';
      if (p.id === chosen) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function applyLangUI() {
    document.documentElement.lang = state.lang;
    $('langRuBtn').classList.toggle('primary', state.lang === 'ru');
    $('langEnBtn').classList.toggle('primary', state.lang === 'en');
    $('navPanelPill').textContent = t('Кнопки', 'Buttons');
    $('navLibsPill').textContent = t('Библиотеки', 'Libraries');
    $('closeSettingsBtn').textContent = t('Готово', 'Done');
    $('setScaleLbl').textContent = t('Размер кнопок', 'Button size');
    $('lblIconOnly').textContent = t('Только иконки (без текста)', 'Icons only (no labels)');
    $('lblSections').textContent = t('Разбить кнопки по разделам', 'Group buttons by sections');
    $('lblCompact').textContent = t('Компактный вид (скрыть поиск и вкладки)', 'Compact view (hide search & tabs)');
    $('lblTheme').textContent = t('Цвет панели', 'Theme');
    $('optThemeAuto').textContent = t('Авто (из AE)', 'Auto (from AE)');
    $('optThemeDark').textContent = t('AE Тёмный', 'AE Dark');
    $('q').placeholder = t('Поиск кнопок...', 'Search buttons...');
    if ($('selModeBtn')) $('selModeBtn').textContent = t('☑ Выбрать', '☑ Pick');
    if ($('selAllBtn')) $('selAllBtn').textContent = t('Все', 'All');
    if ($('selNoneBtn')) $('selNoneBtn').textContent = t('Снять', 'Clear');
    if ($('selCopyBtn')) $('selCopyBtn').textContent = t('Копировать →', 'Copy →');
    if ($('selMoveBtn')) $('selMoveBtn').textContent = t('Перенести →', 'Move →');
    if ($('selNewLibInput')) $('selNewLibInput').placeholder = t('Имя новой библиотеки...', 'New library name...');
    $('modHint').textContent = t('Клик — применить · Удерживай Shift / Alt / Ctrl для доп. действия', 'Click — run · Hold Shift / Alt / Ctrl for alternate action');
    $('edBackBtn').textContent = t('← Кнопки', '← Buttons');
    $('edResetBtn').textContent = t('Сбросить', 'Reset');
    $('edTargetLbl').textContent = t('В библиотеку:', 'Save to library:');
    $('edStep1Lbl').textContent = t('1. Что делает кнопка?', '1. What does this button do?');
    $('edStep2Lbl').textContent = t('2. Название на кнопке', '2. Button label');
    $('edFxTitle').textContent = t('Эффекты из After Effects', 'After Effects Effects');
    $('edFxGrabBtn').textContent = t('Со слоя', 'From layer');
    $('edFxReloadBtn').textContent = t('↻ Из AE', '↻ From AE');
    $('edFxSearch').placeholder = t('Поиск эффекта в твоём AE (Glow, Blur...)', 'Search effect in AE (Glow, Blur...)');
    $('edExprTitle').textContent = t('Готовые выражения (на любой таймер):', 'Expression presets (on any stopwatch):');
    if ($('edExprGrabBtn')) $('edExprGrabBtn').textContent = t('С таймлайна', 'From timeline');
    if ($('edActTitle')) $('edActTitle').textContent = t('Встроенные функции Saer:', 'Built-in Saer Actions:');
    if ($('edScriptTitle')) $('edScriptTitle').textContent = t('Скриптлет-студия (JSX / .jsxbin)', 'Scriptlet Studio (JSX / .jsxbin)');
    $('edName').placeholder = t('Например: Deep Glow или Старт к курсору', 'e.g. Deep Glow or Snap to CTI');
    $('edPickFileBtn').textContent = t('Выбрать файл в AE (.ffx/.aep/.glb/.jsx)', 'Browse file in AE (.ffx/.aep/.glb/.jsx)');
    $('edGrabPrecompBtn').textContent = t('Захватить прекомпоз из AE', 'Grab precomp from AE');
    $('edAdvToggleTxt').textContent = t('Дополнительно: клавиша, Shift/Alt/Ctrl', 'Advanced: shortcut, Shift/Alt/Ctrl');
    $('edHotkeyLbl').textContent = t('Быстрая клавиша (работает на RU и EN):', 'Shortcut (layout-independent):');
    $('edHotkey').placeholder = t('Например: Ctrl+Alt+1', 'Example: Ctrl+Alt+1');
    if (recMode !== 'button') $('edRecBtn').textContent = t('Записать', 'Record');
    $('edModsLbl').textContent = t('Другое действие при удержании Shift / Alt / Ctrl:', 'Alternate action on Shift / Alt / Ctrl:');
    $('edShift').placeholder = t('Shift + клик (значение)', 'Shift + click (value)');
    $('edAlt').placeholder = t('Alt + клик (значение)', 'Alt + click (value)');
    $('edCtrl').placeholder = t('Ctrl + клик (значение)', 'Ctrl + click (value)');
    if ($('edAppearLbl')) $('edAppearLbl').textContent = t('Внешний вид: иконка и цвет', 'Appearance: icon & color');
    if ($('edAccentLbl')) $('edAccentLbl').textContent = t('Цвет:', 'Color:');
    if ($('edStyleBar')) $('edStyleBar').textContent = t('Метка', 'Bar');
    if ($('edStyleTint')) $('edStyleTint').textContent = t('Фон', 'Tint');
    if ($('edStyleFill')) $('edStyleFill').textContent = t('Яркая', 'Bright');
    if ($('edBadge')) $('edBadge').placeholder = t('Бейдж', 'Badge');
    if ($('edIconToggleBtn')) $('edIconToggleBtn').textContent = edIconOpen ? t('▾ Скрыть иконки', '▾ Hide icons') : t('▸ Выбрать иконку', '▸ Pick icon');
    $('edDelBtn').textContent = t('Удалить', 'Delete');
    $('edSaveBtn').textContent = t('Сохранить кнопку', 'Save button');
    $('libsTitle').textContent = t('Мои библиотеки', 'My Libraries');
    $('libImpBtn').textContent = t('Загрузить .saer', 'Load .saer');
    $('newProfName').placeholder = t('Название новой библиотеки...', 'New library name...');
    $('newProfBtn').textContent = t('Создать', 'Create');
    var typeOpts = $('edType').options;
    var typeLabels = {
      effect: ['Эффект After Effects', 'After Effects Effect'],
      expr: ['Выражение (Expression)', 'Expression'],
      preset: ['Пресет (.ffx)', 'Preset (.ffx)'],
      textAnim: ['Текстовая анимация (Echo / Flicker)', 'Text Animation (Echo / Flicker)'],
      precomp: ['Прекомпоз (.aep)', 'Precomp (.aep)'],
      model3d: ['3D-модель (.glb / .gltf / .obj)', '3D Model (.glb / .gltf / .obj)'],
      solid: ['Фон (Solid цвет)', 'Solid Background'],
      act: ['Встроенное действие', 'Built-in Action'],
      script: ['Скриптлет (Scriptlet / JSX)', 'Scriptlet (JSX / .jsxbin)']
    };
    for (var i = 0; i < typeOpts.length; i++) {
      var pair = typeLabels[typeOpts[i].value];
      if (pair) typeOpts[i].textContent = state.lang === 'en' ? pair[1] : pair[0];
    }
    if (!editingId) $('edTitle').textContent = t('Новая кнопка', 'New Button');
    $('msg').textContent = t('Готово', 'Ready');
    renderSettingsProfiles();
    renderEditorTargetProfiles($('edTargetProf') ? $('edTargetProf').value : state.activeId);
    renderQuickBinds();
    syncEditorTypeUI();
    if (curView === 'libs') renderLibs();
    applyCleanModeUI();
  }

  function applyCleanModeUI() {
    var isClean = !!state.cleanMode;
    $('root').classList.toggle('clean', isClean);
    $('root').classList.toggle('on-panel', curView === 'panel');
    $('root').classList.toggle('icon-only', !!state.iconOnly);
    $('quickAddBtn').textContent = (isClean && curView === 'panel') ? '+' : t('+ Кнопка', '+ Button');
    $('panelTools').classList.toggle('hidden', isClean);
    $('navPills').classList.toggle('hidden', isClean && curView === 'panel');
    $('sectionBar').classList.toggle('hidden', !state.groupSections);

    $('chkIconOnly').checked = !!state.iconOnly;
    $('chkSections').checked = !!state.groupSections;
    $('chkCompact').checked = isClean;
    $('themeModeSel').value = state.themeMode || 'auto';

    renderSettingsProfiles();
    applyBtnSize();
    renderGrid();
  }

  function activeProfile() {
    for (var i = 0; i < state.profiles.length; i++) {
      if (state.profiles[i].id === state.activeId) return state.profiles[i];
    }
    return state.profiles[0];
  }

  function codeToDisplay(code) {
    if (code.indexOf('Key') === 0) return code.slice(3);
    if (code.indexOf('Digit') === 0) return code.slice(5);
    if (code.indexOf('Numpad') === 0) return 'Num' + code.slice(6);
    var map = { ArrowUp:'Up', ArrowDown:'Down', ArrowLeft:'Left', ArrowRight:'Right', Space:'Space' };
    return map[code] || code;
  }

  function displayToCode(disp) {
    if (!disp) return '';
    var parts = disp.split('+');
    var k = parts.pop();
    if (/^[A-Z]$/.test(k)) k = 'Key' + k;
    else if (/^[0-9]$/.test(k)) k = 'Digit' + k;
    else if (k === 'Up' || k === 'Down' || k === 'Left' || k === 'Right') k = 'Arrow' + k;
    else if (k.indexOf('Num') === 0) k = 'Numpad' + k.slice(3);
    parts.push(k);
    return parts.join('+');
  }

  function parseWinEvent(ev) {
    if (['Control','Alt','Shift','Meta','AltGraph'].indexOf(ev.key) >= 0) return null;
    var mods = [];
    if (ev.ctrlKey || ev.metaKey) mods.push('Ctrl');
    if (ev.altKey) mods.push('Alt');
    if (ev.shiftKey) mods.push('Shift');
    var c = ev.code || ev.key;
    return {
      display: mods.concat([codeToDisplay(c)]).join('+'),
      codeBind: mods.concat([c]).join('+')
    };
  }

  function switchView(v) {
    curView = v;
    $('root').classList.toggle('on-panel', v === 'panel');
    $('quickAddBtn').textContent = (state.cleanMode && v === 'panel') ? '+' : t('+ Кнопка', '+ Button');
    $('navPills').classList.toggle('hidden', state.cleanMode && v === 'panel');
    $('viewPanel').classList.toggle('hidden', v !== 'panel');
    $('viewEditor').classList.toggle('hidden', v !== 'editor');
    $('viewLibs').classList.toggle('hidden', v !== 'libs');
    var pills = document.querySelectorAll('.nav-pill');
    for (var i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('on', pills[i].dataset.view === v);
    }
    if (v === 'libs') renderLibs();
  }

  document.querySelector('.nav-pills').addEventListener('click', function(ev) {
    var p = ev.target.closest('.nav-pill');
    if (p) switchView(p.dataset.view);
  });

  $('settingsBtn').onclick = function(ev) {
    ev.stopPropagation();
    renderSettingsProfiles();
    $('settingsBar').classList.toggle('hidden');
    $('settingsBtn').classList.toggle('primary', !$('settingsBar').classList.contains('hidden'));
  };

  $('closeSettingsBtn').onclick = function() {
    $('settingsBar').classList.add('hidden');
    $('settingsBtn').classList.remove('primary');
  };

  $('langRuBtn').onclick = function() {
    state.lang = 'ru';
    saveState();
    applyLangUI();
  };
  $('langEnBtn').onclick = function() {
    state.lang = 'en';
    saveState();
    applyLangUI();
  };

  $('setProfSel').addEventListener('change', function() {
    state.activeId = this.value;
    activeSection = 'all';
    selectedBtnIds = {};
    if (selectMode) selectMode = false;
    saveState();
    renderGrid();
  });

  $('chkIconOnly').addEventListener('change', function() {
    state.iconOnly = !!this.checked;
    saveState();
    applyCleanModeUI();
  });

  $('chkSections').addEventListener('change', function() {
    state.groupSections = !!this.checked;
    activeSection = 'all';
    saveState();
    applyCleanModeUI();
  });

  $('chkCompact').addEventListener('change', function() {
    state.cleanMode = !!this.checked;
    saveState();
    applyCleanModeUI();
  });

  $('themeModeSel').addEventListener('change', function() {
    state.themeMode = this.value === 'dark' ? 'dark' : 'auto';
    saveState();
    syncAeHostTheme();
  });

  $('setScaleRange').addEventListener('input', function() {
    state.btnScale = Number(this.value);
    applyBtnSize();
    saveState();
  });
  $('setScaleMinus').onclick = function() {
    state.btnScale = Math.max(60, (Number(state.btnScale) || 100) - 10);
    applyBtnSize();
    saveState();
  };
  $('setScalePlus').onclick = function() {
    state.btnScale = Math.min(200, (Number(state.btnScale) || 100) + 10);
    applyBtnSize();
    saveState();
  };
  $('setScaleReset').onclick = function() {
    state.btnScale = 100;
    applyBtnSize();
    saveState();
  };

  function ensureHostLoaded(cb) {
    if (!window.__adobe_cep__) { cb(false, t('Открой панель внутри After Effects', 'Open the panel inside After Effects')); return; }
    var chkCmd = '(typeof saerRunSmart === "function" && typeof SAER_HOST_VER !== "undefined" && SAER_HOST_VER === 12) ? "ok" : "stale"';
    window.__adobe_cep__.evalScript(chkCmd, function(res) {
      if (res === 'ok') { cb(true); return; }
      var rawPath = '';
      try { rawPath = window.__adobe_cep__.getSystemPath('extension') || ''; } catch (e) {}
      var extPath = decodeURIComponent(rawPath).replace(/^file:\\/\\/\\//i, '').replace(/\\\\/g, '/');
      var loadFileCmd = 'try { var f = new File("' + extPath.replace(/"/g, '\\\\"') + '/host.jsx"); if (f.exists) { $.evalFile(f); } ' + chkCmd + '; } catch(e) { "ERR:" + e.message; }';
      window.__adobe_cep__.evalScript(loadFileCmd, function(res2) {
        if (res2 === 'ok') { cb(true); return; }
        window.__adobe_cep__.evalScript(HOST_JSX_SRC, function(res3) {
          window.__adobe_cep__.evalScript('typeof saerRunSmart', function(chk) {
            if (chk === 'function') cb(true);
            else cb(false, (res3 && res3 !== 'EvalScript error.') ? res3 : (res2 || t('host.jsx не загружен', 'host.jsx not loaded')));
          });
        });
      });
    });
  }

  function runButton(it, ev) {
    var useShift = (ev && ev.shiftKey) || (!ev && lastMouseMods.shift);
    var useAlt = (ev && ev.altKey) || (!ev && lastMouseMods.alt);
    var useCtrl = (ev && (ev.ctrlKey || ev.metaKey)) || (!ev && lastMouseMods.ctrl);
    var jsMod = useShift ? 'shift' : (useAlt ? 'alt' : (useCtrl ? 'ctrl' : ''));

    var sVar = (it.modifiers && it.modifiers.shift) ? it.modifiers.shift : null;
    var aVar = (it.modifiers && it.modifiers.alt) ? it.modifiers.alt : null;
    var cVar = (it.modifiers && it.modifiers.ctrl) ? it.modifiers.ctrl : null;

    var activeVar = jsMod === 'shift' ? sVar : (jsMod === 'alt' ? aVar : (jsMod === 'ctrl' ? cVar : null));
    var baseLabel = locBtn(it, 'base', it.name);
    var previewLabel = activeVar ? locBtn(it, jsMod, activeVar.label || baseLabel) : baseLabel;

    if (!window.__adobe_cep__) {
      setStatus(t('Открой панель внутри After Effects', 'Open the panel inside After Effects'), true);
      return;
    }
    var e = encodeURIComponent;
    setStatus(t('Выполняю: ', 'Running: ') + previewLabel + '...', false);
    ensureHostLoaded(function(ready, loadErr) {
      if (!ready) {
        setStatus(t('Ошибка движка AE: ', 'AE engine error: ') + (loadErr || 'host.jsx'), true);
        return;
      }
      var scriptCall =
        'saerRunSmart("' +
        e(it.type) + '","' + e(it.value) + '","' + e(it.assetData || '') + '","' + e(activeProfile().name) + '","' +
        e(sVar && sVar.type ? sVar.type : '') + '","' + e(sVar ? sVar.value : '') + '","' + e(sVar && sVar.assetData ? sVar.assetData : '') + '","' +
        e(aVar && aVar.type ? aVar.type : '') + '","' + e(aVar ? aVar.value : '') + '","' + e(aVar && aVar.assetData ? aVar.assetData : '') + '","' +
        e(cVar && cVar.type ? cVar.type : '') + '","' + e(cVar ? cVar.value : '') + '","' + e(cVar && cVar.assetData ? cVar.assetData : '') + '","' +
        e(jsMod) + '","' + e(state.lang) + '")';

      window.__adobe_cep__.evalScript(scriptCall, function(r) {
        if (r === 'ok' || (r && r.indexOf('ok|') === 0)) {
          var usedMod = r.indexOf('ok|') === 0 ? (r.split('|')[1] || 'base') : (jsMod || 'base');
          var doneVar = (usedMod !== 'base' && it.modifiers && it.modifiers[usedMod]) ? it.modifiers[usedMod] : null;
          var doneLabel = doneVar ? locBtn(it, usedMod, doneVar.label || baseLabel) : baseLabel;
          setStatus(t('Готово: ', 'Done: ') + doneLabel, false);
        } else {
          var errMsg = decodeURIComponent(r || 'EvalScript error');
          var tCheck = (activeVar && activeVar.type) ? activeVar.type : it.type;
          if ((tCheck === 'preset' || tCheck === 'precomp' || tCheck === 'model3d' || tCheck === 'script') && (errMsg.indexOf('Файл не найден') >= 0 || errMsg.indexOf('File not found') >= 0) && !activeVar) {
            window.__adobe_cep__.evalScript('saerPick("' + tCheck + '")', function(picked) {
              if (picked) {
                it.value = decodeURIComponent(picked);
                saveState();
                runButton(it, null);
              } else {
                setStatus(errMsg, true);
              }
            });
          } else {
            setStatus(errMsg, true);
          }
        }
      });
    });
  }

  function makeItemButton(it, idx) {
    var activeVariant = null;
    var activeModKey = 'base';
    if (modState.shift && it.modifiers && it.modifiers.shift) { activeVariant = it.modifiers.shift; activeModKey = 'shift'; }
    else if (modState.alt && it.modifiers && it.modifiers.alt) { activeVariant = it.modifiers.alt; activeModKey = 'alt'; }
    else if (modState.ctrl && it.modifiers && it.modifiers.ctrl) { activeVariant = it.modifiers.ctrl; activeModKey = 'ctrl'; }

    var hasMods = !!(it.modifiers && (it.modifiers.shift || it.modifiers.alt || it.modifiers.ctrl));
    var isSel = selectMode && !!selectedBtnIds[it.id];
    var b = document.createElement('button');
    b.className = 'it' + (isSel ? ' sel-on' : (activeVariant ? ' mod-active' : '')) + (hasMods ? ' has-mods' : '');
    b.dataset.idx = String(idx);
    b.dataset.id = it.id;
    var baseTitle = locBtn(it, 'base', it.name);
    var descTxt = (state.lang === 'en' && BTN_EN[it.id] && BTN_EN[it.id].desc) ? BTN_EN[it.id].desc : it.description;
    b.title = baseTitle + (it.hotkey ? ' [' + it.hotkey + ']' : '') + (descTxt ? ' — ' + descTxt : '');
    if (isSel) {
      var chkB = document.createElement('span');
      chkB.className = 'sel-chk';
      chkB.textContent = '✓';
      b.appendChild(chkB);
    }

    if (it.accent) {
      var bar = document.createElement('span');
      bar.className = 'accent-bar';
      bar.style.background = it.accent;
      b.appendChild(bar);
    }

    var dispType = (activeVariant && activeVariant.type) ? activeVariant.type : it.type;
    var dispVal = (activeVariant && activeVariant.value) ? activeVariant.value : it.value;
    var dispName = activeVariant ? locBtn(it, activeModKey, activeVariant.label || baseTitle) : baseTitle;

    if (!isSel && !activeVariant && it.accent) applyCardColorStyle(b, it.accent, it.colorStyle);

    var ico = document.createElement('i');
    ico.className = 'ico';
    var vis = getBtnVisual(dispType, dispVal, dispName, it.icon, it.accent);
    ico.innerHTML = vis.svg;
    ico.style.color = vis.color;
    ico.style.background = vis.bg;

    var txt = document.createElement('div');
    txt.className = 'txt';
    var lblRow = document.createElement('div');
    lblRow.className = 'lbl-row';
    var lbl = document.createElement('span');
    lbl.className = 'lbl';
    lbl.textContent = dispName;
    lblRow.appendChild(lbl);
    if (it.badge) {
      var bgP = document.createElement('span');
      bgP.className = 'badge-pill';
      bgP.textContent = it.badge;
      bgP.style.background = (it.accent && hexToRgba(it.accent, 0.22)) || 'rgba(255,255,255,0.14)';
      bgP.style.color = it.accent || '#e2e8f0';
      lblRow.appendChild(bgP);
    }
    txt.appendChild(lblRow);

    if (it.hotkey) {
      var sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = it.hotkey;
      txt.appendChild(sub);
    }

    b.appendChild(ico);
    b.appendChild(txt);
    return b;
  }

  function renderSectionBar(prof) {
    var bar = $('sectionBar');
    if (!bar) return;
    if (!state.groupSections) { bar.innerHTML = ''; return; }
    var present = {};
    prof.items.forEach(function(it) { present[getSectionId(it.type)] = true; });
    if (activeSection !== 'all' && !present[activeSection]) activeSection = 'all';
    var frag = document.createDocumentFragment();
    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'sec-tab' + (activeSection === 'all' ? ' on' : '');
    allBtn.textContent = t('Все', 'All');
    allBtn.onclick = function() { activeSection = 'all'; renderGrid(); };
    frag.appendChild(allBtn);

    SECTION_DEFS.forEach(function(def) {
      if (!present[def[0]]) return;
      var sb = document.createElement('button');
      sb.type = 'button';
      sb.className = 'sec-tab' + (activeSection === def[0] ? ' on' : '');
      sb.textContent = state.lang === 'en' ? def[2] : def[1];
      sb.onclick = function() { activeSection = def[0]; renderGrid(); };
      frag.appendChild(sb);
    });
    bar.innerHTML = '';
    bar.appendChild(frag);
  }

  function renderGrid() {
    var prof = activeProfile();
    $('profName').textContent = locProf(prof);
    if ($('profDot')) {
      $('profDot').classList.toggle('hidden', !prof.color);
      if (prof.color) $('profDot').style.background = prof.color;
    }
    var q = state.cleanMode ? '' : $('q').value.trim().toLowerCase();
    renderSectionBar(prof);

    var filtered = [];
    prof.items.forEach(function(it, idx) {
      var dispNm = locBtn(it, 'base', it.name).toLowerCase();
      if (q && dispNm.indexOf(q) < 0 && it.name.toLowerCase().indexOf(q) < 0 && (!it.hotkey || it.hotkey.toLowerCase().indexOf(q) < 0)) return;
      if (state.groupSections && activeSection !== 'all' && getSectionId(it.type) !== activeSection) return;
      filtered.push({ item: it, idx: idx });
    });

    var gridEl = $('grid');
    gridEl.innerHTML = '';
    var frag = document.createDocumentFragment();

    if (state.groupSections && activeSection === 'all' && filtered.length > 0) {
      gridEl.className = 'grid grouped';
      SECTION_DEFS.forEach(function(def) {
        var secRows = filtered.filter(function(entry) { return getSectionId(entry.item.type) === def[0]; });
        if (!secRows.length) return;
        var grp = document.createElement('div');
        grp.className = 'sec-group';
        var hdr = document.createElement('div');
        hdr.className = 'sec-hdr';
        hdr.innerHTML = '<span>' + (state.lang === 'en' ? def[2] : def[1]) + '</span><span>' + secRows.length + '</span>';
        var subGrid = document.createElement('div');
        subGrid.className = 'sec-grid';
        secRows.forEach(function(entry) { subGrid.appendChild(makeItemButton(entry.item, entry.idx)); });
        grp.appendChild(hdr);
        grp.appendChild(subGrid);
        frag.appendChild(grp);
      });
    } else {
      gridEl.className = 'grid';
      filtered.forEach(function(entry) { frag.appendChild(makeItemButton(entry.item, entry.idx)); });
    }

    gridEl.appendChild(frag);
    $('cnt').textContent = filtered.length + '/' + prof.items.length;
    renderSelBar();
  }

  function renderAeEffectsList() {
    var list = $('edFxList');
    if (!list) return;
    var src = aeEffectsCache || FALLBACK_AE_EFFECTS;
    var q = $('edFxSearch').value.trim().toLowerCase();
    var curVal = $('edVal').value.trim();
    var frag = document.createDocumentFragment();
    var count = 0;
    for (var i = 0; i < src.length; i++) {
      var item = src[i];
      var dn = item[0], mn = item[1], cat = item[2] || '';
      if (q && dn.toLowerCase().indexOf(q) < 0 && mn.toLowerCase().indexOf(q) < 0 && cat.toLowerCase().indexOf(q) < 0) continue;
      count++;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fx-item' + (curVal === mn ? ' on' : '');
      btn.dataset.mn = mn;
      btn.dataset.dn = dn;
      var nameSp = document.createElement('span');
      nameSp.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      nameSp.textContent = dn;
      var catSp = document.createElement('span');
      catSp.className = 'fx-cat';
      catSp.textContent = cat;
      btn.appendChild(nameSp);
      btn.appendChild(catSp);
      frag.appendChild(btn);
      if (count >= 80) break;
    }
    list.innerHTML = '';
    if (!count) {
      list.innerHTML = '<div class="lbl-sm" style="padding:4px">' + t('Ничего не найдено', 'Nothing found') + '</div>';
    } else {
      list.appendChild(frag);
    }
  }

  function loadAeEffects(force) {
    if (!window.__adobe_cep__) {
      renderAeEffectsList();
      return;
    }
    if (aeEffectsCache && !force) {
      renderAeEffectsList();
      return;
    }
    $('edFxList').innerHTML = '<div class="lbl-sm" style="padding:4px">' + t('Читаю эффекты из After Effects...', 'Loading effects from After Effects...') + '</div>';
    ensureHostLoaded(function(ready) {
      if (!ready) { renderAeEffectsList(); return; }
      window.__adobe_cep__.evalScript('saerListEffects()', function(r) {
        if (!r || r === 'EvalScript error.') { renderAeEffectsList(); return; }
        var raw = decodeURIComponent(r);
        var lines = raw.split('\\n');
        var parsed = [];
        for (var i = 0; i < lines.length; i++) {
          if (!lines[i]) continue;
          var p = lines[i].split('|');
          if (p.length >= 2) parsed.push([p[0], p[1], p[2] || '']);
        }
        parsed.sort(function(a, b) { return a[0].localeCompare(b[0]); });
        if (parsed.length > 0) aeEffectsCache = parsed;
        renderAeEffectsList();
        $('msg').textContent = t('Эффектов из AE: ', 'AE Effects: ') + parsed.length;
      });
    });
  }

  function syncEditorTypeUI() {
    var tVal = $('edType').value;
    var isFx = tVal === 'effect';
    var isExpr = tVal === 'expr';
    var isAct = tVal === 'act';
    var isScript = tVal === 'script';
    var isSolid = tVal === 'solid';
    $('edFxBox').classList.toggle('hidden', !isFx);
    $('edExprBox').classList.toggle('hidden', !isExpr);
    $('edActBox').classList.toggle('hidden', !isAct);
    $('edScriptBox').classList.toggle('hidden', !isScript);
    $('edPickRow').classList.toggle('hidden', ['preset', 'precomp', 'model3d', 'script'].indexOf(tVal) < 0);
    if ($('edGrabPrecompBtn')) $('edGrabPrecompBtn').classList.toggle('hidden', tVal !== 'precomp');
    if ($('edColorPicker')) {
      $('edColorPicker').classList.toggle('hidden', !isSolid);
      if (isSolid && /^#[0-9a-f]{6}$/i.test($('edVal').value.trim())) {
        $('edColorPicker').value = $('edVal').value.trim();
      }
    }
    var lblMap = {
      effect: ['3. Системное имя эффекта (или выбери выше)', '3. Effect matchName (or pick above)'],
      expr: ['3. Код выражения (или выбери готовое выше)', '3. Expression code (or pick above)'],
      preset: ['3. Путь к файлу .ffx', '3. Path to .ffx preset'],
      textAnim: ['3. Код анимации текста', '3. Text animation preset ID'],
      precomp: ['3. Путь к файлу .aep', '3. Path to .aep precomp'],
      model3d: ['3. Путь к 3D-модели', '3. Path to 3D model'],
      solid: ['3. Цвет фона (HEX)', '3. Solid color (HEX)'],
      act: ['3. Код команды (или выбери выше)', '3. Action command (or pick above)'],
      script: ['3. JSX код или путь к .jsx/.jsxbin', '3. JSX code or path to .jsx/.jsxbin']
    };
    var pair = lblMap[tVal] || ['3. Значение', '3. Value'];
    $('edValLbl').textContent = state.lang === 'en' ? pair[1] : pair[0];
    $('edVal').placeholder = isSolid ? '#000000' : (isScript ? 'comp.layers.addNull();' : t('Введи значение или выбери готовое выше', 'Enter value or pick a preset above'));
    $('edVal').rows = isScript ? 4 : 2;
    if (isFx) loadAeEffects(false);
  }

  function syncAdvUI() {
    if ($('edAdvBody')) $('edAdvBody').classList.toggle('hidden', !edAdvOpen);
    if ($('edAdvArrow')) $('edAdvArrow').textContent = edAdvOpen ? '▾' : '▸';
  }

  function renderEditorPreview() {
    var pv = $('edPreviewBtn');
    if (!pv) return;
    var tVal = $('edType') ? $('edType').value : 'effect';
    var vVal = $('edVal') ? $('edVal').value : '';
    var nVal = ($('edName') && $('edName').value.trim()) ? $('edName').value.trim() : t('Кнопка', 'Preview');
    var bVal = ($('edBadge') && $('edBadge').value.trim()) ? $('edBadge').value.trim().slice(0, 6) : '';
    pv.innerHTML = '';
    applyCardColorStyle(pv, edAccent, edColorStyle);
    if (edAccent) {
      var bar = document.createElement('span');
      bar.style.cssText = 'width:2.5px;height:11px;border-radius:99px;flex:none;background:' + edAccent;
      pv.appendChild(bar);
    }
    var ico = document.createElement('i');
    ico.className = 'ico';
    var vis = getBtnVisual(tVal, vVal, nVal, edIcon, edAccent);
    ico.innerHTML = vis.svg;
    ico.style.color = vis.color;
    ico.style.background = vis.bg;
    pv.appendChild(ico);
    var sp = document.createElement('span');
    sp.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0';
    sp.textContent = nVal;
    pv.appendChild(sp);
    if (bVal) {
      var bg = document.createElement('span');
      bg.style.cssText = 'border-radius:3px;padding:0 3px;font-family:Consolas,monospace;font-size:8.5px;font-weight:700;text-transform:uppercase;flex-shrink:0';
      bg.style.background = (edAccent && hexToRgba(edAccent, 0.22)) || 'rgba(255,255,255,0.14)';
      bg.style.color = edAccent || '#e2e8f0';
      bg.textContent = bVal;
      pv.appendChild(bg);
    }
  }

  function renderIconGrid() {
    var grid = $('edIconGrid');
    if (!grid) return;
    grid.classList.toggle('hidden', !edIconOpen);
    if ($('edIconToggleBtn')) {
      $('edIconToggleBtn').textContent = (edIconOpen ? t('▾ Скрыть иконки', '▾ Hide icons') : t('▸ Выбрать иконку', '▸ Pick icon')) + (edIcon ? ' (' + edIcon + ')' : '');
    }
    if (!edIconOpen) return;
    grid.innerHTML = '';
    ICON_CATALOG.forEach(function(entry) {
      var id = entry[0];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'icon-opt' + ((edIcon || '') === id ? ' on' : '');
      b.title = state.lang === 'en' ? entry[2] : entry[1];
      if (id) b.innerHTML = getIconSvgById(id);
      else b.textContent = t('Авто', 'Auto');
      b.onclick = function() {
        edIcon = id;
        renderIconGrid();
        renderEditorPreview();
      };
      grid.appendChild(b);
    });
  }

  function renderBadgePresets() {
    var bp = $('edBadgePresets');
    if (!bp) return;
    bp.innerHTML = '';
    var curB = $('edBadge') ? $('edBadge').value.trim() : '';
    BADGE_PRESETS.forEach(function(lbl) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'qb';
      if (curB === lbl) b.style.cssText = 'border-color:var(--accent-hover);background:rgba(20,115,230,0.3);color:#fff';
      b.textContent = lbl;
      b.onclick = function() {
        if ($('edBadge')) $('edBadge').value = ($('edBadge').value.trim() === lbl) ? '' : lbl;
        renderBadgePresets();
        renderEditorPreview();
      };
      bp.appendChild(b);
    });
  }

  function renderAccentSwatches() {
    var box = $('edAccentSwatches');
    if (!box) return;
    box.innerHTML = '';
    ACCENT_SWATCHES.forEach(function(col) {
      var sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'accent-sw' + ((edAccent || '').toLowerCase() === col.toLowerCase() ? ' on' : '');
      if (col) sw.style.background = col;
      else sw.textContent = '×';
      sw.onclick = function() {
        edAccent = col;
        renderAccentSwatches();
        renderEditorPreview();
      };
      box.appendChild(sw);
    });
    if ($('edAccentColor') && /^#[0-9a-f]{6}$/i.test(edAccent || '')) {
      $('edAccentColor').value = edAccent;
    }
    var pillsBox = $('edStylePills');
    if (pillsBox) {
      pillsBox.classList.toggle('hidden', !edAccent);
      var spBtns = pillsBox.querySelectorAll('.style-pill');
      for (var si = 0; si < spBtns.length; si++) {
        spBtns[si].classList.toggle('on', spBtns[si].dataset.cstyle === (edColorStyle || 'tint'));
      }
    }
  }

  function loadEditor(it, targetProfId) {
    editingId = it ? it.id : null;
    editingOrigProfId = targetProfId || state.activeId;
    renderEditorTargetProfiles(editingOrigProfId);
    $('edTitle').textContent = it ? t('Правка: ', 'Edit: ') + locBtn(it, 'base', it.name) : t('Новая кнопка', 'New Button');
    $('edType').value = it ? it.type : 'effect';
    $('edName').value = it ? locBtn(it, 'base', it.name) : '';
    $('edVal').value = it ? it.value : '';
    $('edFxSearch').value = '';
    $('edHotkey').value = it && it.hotkey ? it.hotkey : '';
    edHotkeyCode = it && it.hotkeyCode ? it.hotkeyCode : '';
    edIcon = it && it.icon ? it.icon : '';
    edAccent = it && it.accent ? it.accent : '';
    edColorStyle = (it && it.colorStyle) ? it.colorStyle : 'tint';
    if ($('edBadge')) $('edBadge').value = (it && it.badge) ? it.badge : '';
    edIconOpen = false;
    $('edShift').value = it && it.modifiers && it.modifiers.shift ? it.modifiers.shift.value : '';
    $('edAlt').value = it && it.modifiers && it.modifiers.alt ? it.modifiers.alt.value : '';
    $('edCtrl').value = it && it.modifiers && it.modifiers.ctrl ? it.modifiers.ctrl.value : '';
    edAdvOpen = !!(it && (it.hotkey || (it.modifiers && (it.modifiers.shift || it.modifiers.alt || it.modifiers.ctrl))));
    syncAdvUI();
    $('edDelBtn').classList.toggle('hidden', !it);
    renderAccentSwatches();
    renderIconGrid();
    renderBadgePresets();
    syncEditorTypeUI();
    renderEditorPreview();
    switchView('editor');
  }

  function renderQuickBinds() {
    renderAccentSwatches();
    renderBadgePresets();
    renderIconGrid();
    renderEditorPreview();
    var box = $('edQuickBinds');
    box.innerHTML = '';
    QUICK_BINDS.forEach(function(qb) {
      var b = document.createElement('button');
      b.className = 'qb';
      b.type = 'button';
      b.textContent = qb;
      b.onclick = function() {
        $('edHotkey').value = qb;
        edHotkeyCode = displayToCode(qb);
      };
      box.appendChild(b);
    });

    var eBox = $('edExprPresets');
    if (eBox) {
      eBox.innerHTML = '';
      [
        ['Bounce', EXPR_SNIPPETS.BOUNCE],
        ['TASTY Bounce', EXPR_SNIPPETS.TASTY],
        ['Soft Bounce', EXPR_SNIPPETS.BOUNCE_SOFT],
        ['wiggle(3, 20)', 'wiggle(3, 20)'],
        ['loopOut()', 'loopOut("cycle")']
      ].forEach(function(pair) {
        var eb = document.createElement('button');
        eb.className = 'qb';
        eb.type = 'button';
        eb.textContent = pair[0];
        eb.onclick = function() {
          $('edVal').value = pair[1];
          if (!$('edName').value.trim() || !editingId) $('edName').value = pair[0];
        };
        eBox.appendChild(eb);
      });
    }

    var aBox = $('edActPresets');
    if (aBox) {
      aBox.innerHTML = '';
      BUILTIN_ACTS.forEach(function(pair) {
        var ab = document.createElement('button');
        ab.className = 'qb';
        ab.type = 'button';
        ab.textContent = state.lang === 'en' ? pair[2] : pair[1];
        ab.onclick = function() {
          $('edVal').value = pair[0];
          if (!$('edName').value.trim() || !editingId) $('edName').value = state.lang === 'en' ? pair[2] : pair[1];
        };
        aBox.appendChild(ab);
      });
    }

    var sBox = $('edScriptPresets');
    if (sBox) {
      sBox.innerHTML = '';
      SCRIPTLET_PRESETS.forEach(function(tpl) {
        var sb = document.createElement('button');
        sb.className = 'qb';
        sb.type = 'button';
        sb.textContent = state.lang === 'en' ? tpl[1] : tpl[0];
        sb.onclick = function() {
          $('edVal').value = tpl[2];
          if (!$('edName').value.trim() || !editingId) $('edName').value = state.lang === 'en' ? tpl[1] : tpl[0];
        };
        sBox.appendChild(sb);
      });
    }
  }

  function copyButtonToProfile(btnObj, destProfId) {
    var dest = state.profiles.filter(function(x){ return x.id === destProfId; })[0];
    if (!dest || !btnObj) return;
    var cloned = JSON.parse(JSON.stringify(btnObj));
    cloned.id = (btnObj.id || 'b') + '_cp_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    dest.items.push(cloned);
    saveState(); renderGrid();
    if (curView === 'libs') renderLibs();
    $('msg').textContent = t('Кнопка «', 'Copied "') + locBtn(btnObj, 'base', btnObj.name) + t('» добавлена в «', '" to "') + locProf(dest) + t('»', '"');
  }

  function transferButtons(idsList, fromProfId, toProfId, mode, newLibName) {
    if (!idsList || !idsList.length) return;
    var src = state.profiles.filter(function(x){ return x.id === fromProfId; })[0];
    if (!src) return;
    var idMap = {};
    idsList.forEach(function(id){ idMap[id] = true; });
    var chosen = src.items.filter(function(it){ return !!idMap[it.id]; });
    if (!chosen.length) return;

    var dest = null;
    if (newLibName && newLibName.trim()) {
      dest = { id: 'p_' + Date.now(), name: newLibName.trim(), description: t('Пользовательская библиотека', 'Custom library'), items: [] };
      state.profiles.push(dest);
    } else {
      dest = state.profiles.filter(function(x){ return x.id === toProfId; })[0];
    }
    if (!dest || dest.id === fromProfId) return;

    chosen.forEach(function(b, idx) {
      var cl = JSON.parse(JSON.stringify(b));
      if (mode !== 'move') cl.id = (b.id || 'b') + '_tr_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 1000);
      dest.items.push(cl);
    });
    if (mode === 'move') {
      src.items = src.items.filter(function(it){ return !idMap[it.id]; });
    }
    saveState();
    renderGrid();
    if (curView === 'libs') renderLibs();
    $('msg').textContent = (mode === 'move' ? t('Перенесено: ', 'Moved: ') : t('Скопировано: ', 'Copied: ')) + chosen.length + ' → «' + locProf(dest) + '»';
  }

  function renderSelBar() {
    var bar = $('selBar');
    if (!bar) return;
    if ($('selModeBtn')) $('selModeBtn').classList.toggle('primary', selectMode);
    if ($('modsRow')) $('modsRow').classList.toggle('hidden', selectMode);
    bar.classList.toggle('hidden', !selectMode);
    if (!selectMode) return;
    var selKeys = Object.keys(selectedBtnIds).filter(function(k){ return !!selectedBtnIds[k]; });
    $('selCountLbl').textContent = t('Выбрано: ', 'Selected: ') + selKeys.length;
    var destSel = $('selDestProf');
    var prevVal = destSel.value;
    destSel.innerHTML = '';
    var others = state.profiles.filter(function(p){ return p.id !== state.activeId; });
    others.forEach(function(p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = t('В: ', 'To: ') + locProf(p);
      destSel.appendChild(opt);
    });
    if (!others.length) {
      var emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = t('Создай новую справа →', 'Click + New →');
      destSel.appendChild(emptyOpt);
      selNewLibOpen = true;
    } else if (prevVal && others.some(function(x){ return x.id === prevVal; })) {
      destSel.value = prevVal;
    }
    destSel.classList.toggle('hidden', selNewLibOpen);
    $('selNewLibInput').classList.toggle('hidden', !selNewLibOpen);
    $('selNewLibBtn').textContent = selNewLibOpen ? t('Список', 'List') : t('+ Новая', '+ New');
  }

  function toggleSelectMode(forceState, seedBtnId) {
    selectMode = (typeof forceState === 'boolean') ? forceState : !selectMode;
    selectedBtnIds = {};
    if (selectMode && seedBtnId) selectedBtnIds[seedBtnId] = true;
    selNewLibOpen = false;
    if ($('selNewLibInput')) $('selNewLibInput').value = '';
    if (selectMode && state.cleanMode) {
      state.cleanMode = false;
      saveState();
      applyCleanModeUI();
      return;
    }
    renderGrid();
  }

  function renderLibs() {
    var list = $('libsList');
    list.innerHTML = '';
    state.profiles.forEach(function(p) {
      var c = document.createElement('div');
      c.className = 'card';
      var isOn = p.id === state.activeId;
      var libSwHtml = '<div class="row" style="gap:4px;flex-wrap:wrap"><span class="lbl-sm">' + t('Цвет:', 'Color:') + '</span>';
      ACCENT_SWATCHES.forEach(function(swCol) {
        var onC = (p.color || '').toLowerCase() === swCol.toLowerCase();
        libSwHtml += '<button type="button" class="lib-sw' + (onC ? ' on' : '') + '" data-lib-col="' + swCol + '" data-lib-col-prof="' + p.id + '" style="background:' + (swCol || 'var(--surface)') + '"></button>';
      });
      libSwHtml += '</div>';
      c.innerHTML =
        '<div class="row-between"><strong style="display:flex;align-items:center;gap:5px;min-width:0">' + (p.color ? '<span class="lib-dot" style="background:' + p.color + '"></span>' : '') + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + locProf(p) + '</span></strong><span class="lbl-sm">' + p.items.length + t(' кн.', ' btn') + '</span></div>' +
        libSwHtml +
        '<div class="row" style="flex-wrap:wrap">' +
          '<button type="button" class="icon-btn ' + (isOn ? 'primary' : '') + '" data-sel-prof="' + p.id + '">' + (isOn ? t('Открыта ✓', 'Open ✓') : t('Открыть', 'Open')) + '</button>' +
          '<button type="button" class="icon-btn" data-addbtn-prof="' + p.id + '">' + t('+ Кнопка', '+ Button') + '</button>' +
          (state.profiles.length > 1 && p.items.length > 0 ? '<button type="button" class="icon-btn ' + (pickingLibId === p.id ? 'primary' : '') + '" data-pick-prof="' + p.id + '">' + t('Выбрать и кинуть', 'Select & Transfer') + '</button>' : '') +
          (!isOn && p.items.length > 0 ? '<button type="button" class="icon-btn" data-merge-prof="' + p.id + '">' + t('Взять все', 'Copy all') + '</button>' : '') +
          '<button type="button" class="icon-btn" data-exp-prof="' + p.id + '">.saer</button>' +
          (state.profiles.length > 1 ? '<button type="button" class="icon-btn danger" data-del-prof="' + p.id + '">' + t('Удалить', 'Delete') + '</button>' : '') +
        '</div>' +
        '<div class="row">' +
          '<input placeholder="' + t('Быстрая клавиша переключения (напр. Ctrl+Shift+1)', 'Quick switch shortcut (optional)') + '" value="' + (p.switchBind || '') + '" data-bind-prof="' + p.id + '" />' +
          '<button type="button" class="bind-btn" data-rec-prof="' + p.id + '">' + t('Задать', 'Set') + '</button>' +
        '</div>';
      if (state.profiles.length > 1 && pickingLibId === p.id && p.items.length > 0) {
        var box = document.createElement('div');
        box.className = 'adv-box';
        var topR = document.createElement('div');
        topR.className = 'row-between';
        var cntPicked = Object.keys(libPickedIds).filter(function(k){ return !!libPickedIds[k]; }).length;
        var hint = document.createElement('span');
        hint.className = 'lbl-sm';
        hint.textContent = t('Выбрано: ', 'Selected: ') + cntPicked;
        var qActs = document.createElement('div');
        qActs.className = 'row';
        qActs.style.gap = '4px';
        var bAll = document.createElement('button'); bAll.type = 'button'; bAll.className = 'qb'; bAll.textContent = t('Все', 'All'); bAll.dataset.pickAll = p.id;
        var bClr = document.createElement('button'); bClr.type = 'button'; bClr.className = 'qb'; bClr.textContent = t('Снять', 'Clear'); bClr.dataset.pickClear = p.id;
        qActs.appendChild(bAll); qActs.appendChild(bClr);
        topR.appendChild(hint); topR.appendChild(qActs);
        box.appendChild(topR);

        var wrap = document.createElement('div');
        wrap.className = 'quick-binds';
        wrap.style.maxHeight = '120px';
        wrap.style.overflowY = 'auto';
        p.items.forEach(function(it) {
          var qb = document.createElement('button');
          qb.type = 'button';
          var on = !!libPickedIds[it.id];
          qb.className = 'qb';
          if (on) qb.style.cssText = 'border-color:var(--accent-hover);background:rgba(20,115,230,0.28);color:#fff';
          qb.textContent = (on ? '✓ ' : '') + locBtn(it, 'base', it.name);
          qb.dataset.togglePickBtn = it.id;
          wrap.appendChild(qb);
        });
        box.appendChild(wrap);

        var trRow = document.createElement('div');
        trRow.className = 'row';
        var dstSel = document.createElement('select');
        dstSel.style.cssText = 'flex:1;padding:3px 6px;font-size:11px';
        dstSel.dataset.pickDest = p.id;
        var dstOthers = state.profiles.filter(function(tP){ return tP.id !== p.id; });
        dstOthers.forEach(function(tP) {
          var opt = document.createElement('option');
          opt.value = tP.id;
          opt.textContent = '→ ' + locProf(tP);
          dstSel.appendChild(opt);
        });
        if (libPickDestId && dstOthers.some(function(x){ return x.id === libPickDestId; })) {
          dstSel.value = libPickDestId;
        } else if (dstOthers[0]) {
          libPickDestId = dstOthers[0].id;
          dstSel.value = libPickDestId;
        }
        var cpGo = document.createElement('button');
        cpGo.type = 'button'; cpGo.className = 'icon-btn primary'; cpGo.style.padding = '3px 7px';
        cpGo.textContent = t('Копировать', 'Copy');
        cpGo.dataset.pickTransfer = 'copy'; cpGo.dataset.pickSrc = p.id;
        var mvGo = document.createElement('button');
        mvGo.type = 'button'; mvGo.className = 'icon-btn'; mvGo.style.padding = '3px 7px';
        mvGo.textContent = t('Перенести', 'Move');
        mvGo.dataset.pickTransfer = 'move'; mvGo.dataset.pickSrc = p.id;
        trRow.appendChild(dstSel); trRow.appendChild(cpGo); trRow.appendChild(mvGo);
        box.appendChild(trRow);
        c.appendChild(box);
      }
      list.appendChild(c);
    });
  }

  $('libsList').addEventListener('click', function(ev) {
    var targ = ev.target;
    if (targ.dataset.libColProf) {
      var lp = state.profiles.filter(function(p){ return p.id === targ.dataset.libColProf; })[0];
      if (lp) {
        lp.color = targ.dataset.libCol || undefined;
        saveState();
        renderLibs();
        renderGrid();
      }
      return;
    }
    if (targ.dataset.togglePickBtn) {
      var bid = targ.dataset.togglePickBtn;
      libPickedIds[bid] = !libPickedIds[bid];
      renderLibs();
    } else if (targ.dataset.pickAll) {
      var spAll = state.profiles.filter(function(p){ return p.id === targ.dataset.pickAll; })[0];
      if (spAll) spAll.items.forEach(function(it){ libPickedIds[it.id] = true; });
      renderLibs();
    } else if (targ.dataset.pickClear) {
      libPickedIds = {};
      renderLibs();
    } else if (targ.dataset.pickTransfer && targ.dataset.pickSrc) {
      var selKeysLib = Object.keys(libPickedIds).filter(function(k){ return !!libPickedIds[k]; });
      if (selKeysLib.length && libPickDestId) {
        transferButtons(selKeysLib, targ.dataset.pickSrc, libPickDestId, targ.dataset.pickTransfer);
        libPickedIds = {};
        renderLibs();
      }
    } else if (targ.dataset.pickProf) {
      if (pickingLibId === targ.dataset.pickProf) {
        pickingLibId = null;
        libPickedIds = {};
      } else {
        pickingLibId = targ.dataset.pickProf;
        libPickedIds = {};
        var pref = state.profiles.filter(function(p){ return p.id !== pickingLibId && p.id === state.activeId; })[0]
          || state.profiles.filter(function(p){ return p.id !== pickingLibId; })[0];
        libPickDestId = pref ? pref.id : '';
      }
      renderLibs();
    } else if (targ.dataset.selProf) {
      pickingLibId = null;
      libPickedIds = {};
      state.activeId = targ.dataset.selProf;
      saveState(); renderGrid(); switchView('panel');
    } else if (targ.dataset.addbtnProf) {
      state.activeId = targ.dataset.addbtnProf;
      saveState(); renderGrid(); loadEditor(null, targ.dataset.addbtnProf);
    } else if (targ.dataset.mergeProf) {
      var src = state.profiles.filter(function(p){ return p.id === targ.dataset.mergeProf; })[0];
      if (src) {
        var cur = activeProfile();
        src.items.forEach(function(it, idx) {
          var cl = JSON.parse(JSON.stringify(it));
          cl.id = (it.id || 'b') + '_m_' + Date.now() + '_' + idx;
          cur.items.push(cl);
        });
        saveState(); renderGrid(); renderLibs();
        $('msg').textContent = t('Скопировано из ', 'Copied from ') + locProf(src);
      }
    } else if (targ.dataset.expProf) {
      var p = state.profiles.filter(function(x){ return x.id === targ.dataset.expProf; })[0];
      if (p) exportSaer(p);
    } else if (targ.dataset.delProf) {
      state.profiles = state.profiles.filter(function(x){ return x.id !== targ.dataset.delProf; });
      if (state.activeId === targ.dataset.delProf) state.activeId = state.profiles[0].id;
      saveState(); renderLibs(); renderGrid();
    } else if (targ.dataset.recProf) {
      recMode = targ.dataset.recProf;
      targ.textContent = t('Нажми...', 'Press...');
      targ.classList.add('rec');
    }
  });

  $('libsList').addEventListener('change', function(ev) {
    var targ = ev.target;
    if (targ.dataset.pickDest) {
      libPickDestId = targ.value;
    } else if (targ.dataset.bindProf) {
      var prof = state.profiles.filter(function(x){ return x.id === targ.dataset.bindProf; })[0];
      if (prof) {
        prof.switchBind = targ.value.trim();
        prof.switchBindCode = displayToCode(prof.switchBind);
        saveState();
      }
    }
  });

  function saveFileText(fileName, content, okMsg) {
    if (window.__adobe_cep__) {
      ensureHostLoaded(function(ready) {
        if (!ready) { $('msg').textContent = 'Ошибка сохранения'; return; }
        window.__adobe_cep__.evalScript(
          'saerSaveText("' + encodeURIComponent(fileName) + '","' + encodeURIComponent(content) + '")',
          function(r) {
            if (r === 'cancel') return;
            var res = decodeURIComponent(r || '');
            $('msg').textContent = res.indexOf('OK|') === 0 ? okMsg : res.replace('ERR:', '');
          }
        );
      });
      return;
    }
    var blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    $('msg').textContent = okMsg;
  }

  function exportSaer(prof) {
    var bundle = { format: 'saer-pack-v2', version: '2.0.0', exportedAt: new Date().toISOString(), profile: prof };
    var fname = prof.name.replace(/[^a-zA-Z0-9_\\u0400-\\u04FF-]+/g, '_') + '.saer';
    saveFileText(fname, JSON.stringify(bundle, null, 2), 'Экспорт: ' + fname);
  }

  function reorderItems(fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    var prof = activeProfile();
    if (fromIdx >= prof.items.length || toIdx >= prof.items.length) return;
    var moved = prof.items.splice(fromIdx, 1)[0];
    prof.items.splice(toIdx, 0, moved);
    saveState();
    renderGrid();
    $('msg').textContent = 'Порядок обновлён';
  }

  $('grid').addEventListener('mousedown', function(ev) {
    if (selectMode || ev.button !== 0) return;
    var btn = ev.target.closest('.it');
    if (!btn) return;
    if (!state.cleanMode && $('q').value.trim()) return;
    dragInfo = {
      fromIdx: Number(btn.dataset.idx),
      overIdx: Number(btn.dataset.idx),
      startX: ev.clientX,
      startY: ev.clientY,
      active: false,
      el: btn
    };
  });

  window.addEventListener('mousemove', function(ev) {
    if (!dragInfo) return;
    if (!dragInfo.active) {
      var dx = ev.clientX - dragInfo.startX;
      var dy = ev.clientY - dragInfo.startY;
      if (Math.sqrt(dx * dx + dy * dy) > 9) {
        dragInfo.active = true;
        dragInfo.el.classList.add('dragging');
      } else {
        return;
      }
    }
    var target = document.elementFromPoint(ev.clientX, ev.clientY);
    var overBtn = target ? target.closest('.it') : null;
    var allBtns = $('grid').querySelectorAll('.it');
    for (var i = 0; i < allBtns.length; i++) allBtns[i].classList.remove('drop-target');
    if (overBtn) {
      var oi = Number(overBtn.dataset.idx);
      dragInfo.overIdx = oi;
      if (oi !== dragInfo.fromIdx) overBtn.classList.add('drop-target');
    }
  });

  window.addEventListener('mouseup', function() {
    if (!dragInfo) return;
    var allBtns = $('grid').querySelectorAll('.it');
    for (var i = 0; i < allBtns.length; i++) {
      allBtns[i].classList.remove('dragging');
      allBtns[i].classList.remove('drop-target');
    }
    if (dragInfo.active) {
      skipClick = true;
      setTimeout(function() { skipClick = false; }, 60);
      if (dragInfo.overIdx !== dragInfo.fromIdx) {
        reorderItems(dragInfo.fromIdx, dragInfo.overIdx);
      }
    }
    dragInfo = null;
  });

  $('grid').addEventListener('click', function(ev) {
    if (skipClick) { ev.preventDefault(); return; }
    var btn = ev.target.closest('.it');
    if (!btn) return;
    var it = activeProfile().items[Number(btn.dataset.idx)];
    if (!it) return;
    if (selectMode) {
      selectedBtnIds[it.id] = !selectedBtnIds[it.id];
      renderGrid();
      return;
    }
    runButton(it, ev);
  });

  if ($('selModeBtn')) $('selModeBtn').onclick = function() { toggleSelectMode(); };
  if ($('selCancelBtn')) $('selCancelBtn').onclick = function() { toggleSelectMode(false); };
  if ($('selAllBtn')) {
    $('selAllBtn').onclick = function() {
      var qVal = $('q').value.trim().toLowerCase();
      activeProfile().items.forEach(function(it) {
        var dispNm = locBtn(it, 'base', it.name).toLowerCase();
        if (qVal && dispNm.indexOf(qVal) < 0 && it.name.toLowerCase().indexOf(qVal) < 0) return;
        if (state.groupSections && activeSection !== 'all' && getSectionId(it.type) !== activeSection) return;
        selectedBtnIds[it.id] = true;
      });
      renderGrid();
    };
  }
  if ($('selNoneBtn')) $('selNoneBtn').onclick = function() { selectedBtnIds = {}; renderGrid(); };
  if ($('selNewLibBtn')) $('selNewLibBtn').onclick = function() { selNewLibOpen = !selNewLibOpen; renderSelBar(); };
  if ($('selCopyBtn')) {
    $('selCopyBtn').onclick = function() {
      var ids = Object.keys(selectedBtnIds).filter(function(k){ return !!selectedBtnIds[k]; });
      var newNm = selNewLibOpen ? $('selNewLibInput').value.trim() : '';
      transferButtons(ids, state.activeId, $('selDestProf').value, 'copy', newNm);
      toggleSelectMode(false);
    };
  }
  if ($('selMoveBtn')) {
    $('selMoveBtn').onclick = function() {
      var ids = Object.keys(selectedBtnIds).filter(function(k){ return !!selectedBtnIds[k]; });
      var newNm = selNewLibOpen ? $('selNewLibInput').value.trim() : '';
      transferButtons(ids, state.activeId, $('selDestProf').value, 'move', newNm);
      toggleSelectMode(false);
    };
  }

  function showProfileMenu(x, y, btnObj, btnIdx) {
    var ctx = $('ctx');
    ctx.innerHTML = '';
    if (btnObj) {
      var eBtn = document.createElement('button');
      eBtn.textContent = t('Редактировать кнопку', 'Edit button');
      eBtn.onclick = function() { ctx.style.display = 'none'; loadEditor(btnObj); };
      ctx.appendChild(eBtn);

      var msBtn = document.createElement('button');
      msBtn.style.color = '#93c5fd';
      msBtn.textContent = t('☑ Выбрать несколько...', '☑ Select multiple...');
      msBtn.onclick = function() { ctx.style.display = 'none'; toggleSelectMode(true, btnObj.id); };
      ctx.appendChild(msBtn);

      if (typeof btnIdx === 'number') {
        var profLen = activeProfile().items.length;
        if (btnIdx > 0) {
          var mvPrev = document.createElement('button');
          mvPrev.textContent = t('← Переместить раньше', '← Move earlier');
          mvPrev.onclick = function() { ctx.style.display = 'none'; reorderItems(btnIdx, btnIdx - 1); };
          ctx.appendChild(mvPrev);
          var mvFirst = document.createElement('button');
          mvFirst.textContent = t('⇤ В самое начало', '⇤ Move to start');
          mvFirst.onclick = function() { ctx.style.display = 'none'; reorderItems(btnIdx, 0); };
          ctx.appendChild(mvFirst);
        }
        if (btnIdx < profLen - 1) {
          var mvNext = document.createElement('button');
          mvNext.textContent = t('→ Переместить позже', '→ Move later');
          mvNext.onclick = function() { ctx.style.display = 'none'; reorderItems(btnIdx, btnIdx + 1); };
          ctx.appendChild(mvNext);
        }
      }

      if (state.profiles.length > 1) {
        ctx.appendChild(document.createElement('hr'));
        var cpHdr = document.createElement('div');
        cpHdr.style.cssText = 'padding:3px 9px;font-size:10px;color:var(--muted)';
        cpHdr.textContent = t('Скопировать в библиотеку:', 'Copy to library:');
        ctx.appendChild(cpHdr);
        var cpList = document.createElement('div');
        cpList.className = 'ctx-list';
        state.profiles.forEach(function(p) {
          if (p.id === state.activeId) return;
          var cpBtn = document.createElement('button');
          cpBtn.textContent = '→ ' + locProf(p);
          cpBtn.onclick = function() {
            ctx.style.display = 'none';
            copyButtonToProfile(btnObj, p.id);
          };
          cpList.appendChild(cpBtn);
        });
        ctx.appendChild(cpList);

        var mvHdr = document.createElement('div');
        mvHdr.style.cssText = 'padding:4px 9px 2px;font-size:10px;color:var(--muted)';
        mvHdr.textContent = t('Перенести в библиотеку:', 'Move to library:');
        ctx.appendChild(mvHdr);
        var mvList = document.createElement('div');
        mvList.className = 'ctx-list';
        state.profiles.forEach(function(p) {
          if (p.id === state.activeId) return;
          var mvBtn = document.createElement('button');
          mvBtn.textContent = '↪ ' + locProf(p);
          mvBtn.onclick = function() {
            ctx.style.display = 'none';
            transferButtons([btnObj.id], state.activeId, p.id, 'move');
          };
          mvList.appendChild(mvBtn);
        });
        ctx.appendChild(mvList);
      }

      ctx.appendChild(document.createElement('hr'));
      var dBtn = document.createElement('button');
      dBtn.textContent = t('Удалить кнопку', 'Delete button');
      dBtn.onclick = function() {
        ctx.style.display = 'none';
        var prof = activeProfile();
        prof.items = prof.items.filter(function(x){ return x.id !== btnObj.id; });
        saveState(); renderGrid();
      };
      ctx.appendChild(dBtn);
    } else {
      var libList = document.createElement('div');
      libList.className = 'ctx-list';
      state.profiles.forEach(function(p) {
        var b = document.createElement('button');
        b.innerHTML = '<span style="display:flex;align-items:center;gap:5px;min-width:0">' + (p.color ? '<i class="lib-dot" style="background:' + p.color + '"></i>' : '') + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + locProf(p) + '</span></span><span style="opacity:.6;font-size:10px;flex-shrink:0">' + p.items.length + (p.id === state.activeId ? ' ✓' : '') + '</span>';
        b.onclick = function() {
          state.activeId = p.id;
          activeSection = 'all';
          selectedBtnIds = {};
          if (selectMode) selectMode = false;
          saveState(); renderGrid(); ctx.style.display = 'none';
        };
        libList.appendChild(b);
      });
      ctx.appendChild(libList);
      ctx.appendChild(document.createElement('hr'));
      var addB = document.createElement('button');
      addB.textContent = t('+ Добавить кнопку', '+ Add button');
      addB.onclick = function() { ctx.style.display = 'none'; loadEditor(null); };
      ctx.appendChild(addB);
      var goLibs = document.createElement('button');
      goLibs.textContent = t('Библиотеки (.saer / новая)', 'Libraries (.saer / new)');
      goLibs.onclick = function() { ctx.style.display = 'none'; state.cleanMode = false; saveState(); applyCleanModeUI(); switchView('libs'); };
      ctx.appendChild(goLibs);
      ctx.appendChild(document.createElement('hr'));
      var iconMenu = document.createElement('button');
      iconMenu.innerHTML = '<span>' + t('Только иконки', 'Icons only') + '</span><span style="opacity:.7">' + (state.iconOnly ? t('ВКЛ', 'ON') : t('ВЫКЛ', 'OFF')) + '</span>';
      iconMenu.onclick = function() {
        ctx.style.display = 'none';
        state.iconOnly = !state.iconOnly;
        saveState();
        applyCleanModeUI();
      };
      ctx.appendChild(iconMenu);
      var secMenu = document.createElement('button');
      secMenu.innerHTML = '<span>' + t('Разбить по разделам', 'Group by sections') + '</span><span style="opacity:.7">' + (state.groupSections ? t('ВКЛ', 'ON') : t('ВЫКЛ', 'OFF')) + '</span>';
      secMenu.onclick = function() {
        ctx.style.display = 'none';
        state.groupSections = !state.groupSections;
        activeSection = 'all';
        saveState();
        applyCleanModeUI();
      };
      ctx.appendChild(secMenu);
      var langMenu = document.createElement('button');
      langMenu.innerHTML = '<span>' + t('Язык / Language', 'Language / Язык') + '</span><span style="opacity:.7">' + (state.lang === 'en' ? 'EN' : 'RU') + '</span>';
      langMenu.onclick = function() {
        ctx.style.display = 'none';
        state.lang = state.lang === 'en' ? 'ru' : 'en';
        saveState();
        applyLangUI();
      };
      ctx.appendChild(langMenu);
    }
    ctx.style.visibility = 'hidden';
    ctx.style.display = 'block';
    var mw = Math.max(210, ctx.offsetWidth || 210);
    var mh = ctx.offsetHeight || 220;
    var maxL = Math.max(4, window.innerWidth - mw - 4);
    var maxT = Math.max(4, window.innerHeight - mh - 4);
    ctx.style.left = Math.max(4, Math.min(x, maxL)) + 'px';
    ctx.style.top = Math.max(4, Math.min(y, maxT)) + 'px';
    ctx.style.visibility = '';
  }

  document.addEventListener('contextmenu', function(ev) {
    ev.preventDefault();
    var btn = ev.target.closest('.it');
    if (btn) {
      var idx = Number(btn.dataset.idx);
      var it = activeProfile().items[idx];
      showProfileMenu(ev.clientX, ev.clientY, it, idx);
      return;
    }
    showProfileMenu(ev.clientX, ev.clientY, null);
  });

  document.addEventListener('click', function(ev) {
    if (!ev.target.closest('#ctx') && !ev.target.closest('#profBtn')) $('ctx').style.display = 'none';
    if (!ev.target.closest('#settingsBar') && !ev.target.closest('#settingsBtn')) {
      $('settingsBar').classList.add('hidden');
      $('settingsBtn').classList.remove('primary');
    }
  });
  $('profBtn').onclick = function(ev) {
    var r = ev.currentTarget.getBoundingClientRect();
    showProfileMenu(r.left, r.bottom + 4, null);
  };

  $('q').addEventListener('input', function() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderGrid, 80);
  });

  function syncMods(ev) {
    if (!ev) return;
    var s = !!ev.shiftKey, a = !!ev.altKey, c = !!(ev.ctrlKey || ev.metaKey);
    lastMouseMods.shift = s; lastMouseMods.alt = a; lastMouseMods.ctrl = c;
    var changed = modState.shift !== s || modState.alt !== a || modState.ctrl !== c;
    modState.shift = s; modState.alt = a; modState.ctrl = c;
    $('kShift').classList.toggle('on', modState.shift);
    $('kAlt').classList.toggle('on', modState.alt);
    $('kCtrl').classList.toggle('on', modState.ctrl);
    if (changed && curView === 'panel') renderGrid();
  }

  window.addEventListener('mousemove', syncMods);
  window.addEventListener('mouseenter', syncMods);
  window.addEventListener('mousedown', syncMods);

  try {
    if (window.__adobe_cep__ && window.__adobe_cep__.registerKeyEventsInterest) {
      window.__adobe_cep__.registerKeyEventsInterest(JSON.stringify([
        { keyCode: 16 }, { keyCode: 17 }, { keyCode: 18 },
        { keyCode: 49, ctrlKey: true, altKey: true },
        { keyCode: 50, ctrlKey: true, altKey: true },
        { keyCode: 51, ctrlKey: true, altKey: true },
        { keyCode: 81, ctrlKey: true, altKey: true },
        { keyCode: 81, altKey: true },
        { keyCode: 77, shiftKey: true },
        { keyCode: 113 }, { keyCode: 114 }
      ]));
    }
  } catch (ke) {}

  window.addEventListener('keydown', function(ev) {
    syncMods(ev);
    var parsed = parseWinEvent(ev);
    if (recMode && parsed) {
      ev.preventDefault();
      if (recMode === 'button') {
        $('edHotkey').value = parsed.display;
        edHotkeyCode = parsed.codeBind;
        $('edRecBtn').textContent = t('Записать', 'Record');
        $('edRecBtn').classList.remove('rec');
      } else {
        var prof = state.profiles.filter(function(x){ return x.id === recMode; })[0];
        if (prof) {
          prof.switchBind = parsed.display;
          prof.switchBindCode = parsed.codeBind;
          saveState(); renderLibs();
        }
      }
      recMode = null;
      return;
    }

    if (document.activeElement && ['INPUT','TEXTAREA','SELECT'].indexOf(document.activeElement.tagName) >= 0) return;
    if (!parsed) return;

    // 1. Check client profile switch bind
    for (var pi = 0; pi < state.profiles.length; pi++) {
      var pr = state.profiles[pi];
      if ((pr.switchBindCode && pr.switchBindCode === parsed.codeBind) || (pr.switchBind && displayToCode(pr.switchBind) === parsed.codeBind)) {
        ev.preventDefault();
        state.activeId = pr.id;
        saveState(); renderGrid();
        $('msg').textContent = t('Клиент: ', 'Profile: ') + locProf(pr);
        return;
      }
    }

    // 2. Check active profile button binds
    var cur = activeProfile();
    for (var i = 0; i < cur.items.length; i++) {
      var it = cur.items[i];
      if ((it.hotkeyCode && it.hotkeyCode === parsed.codeBind) || (it.hotkey && displayToCode(it.hotkey) === parsed.codeBind)) {
        ev.preventDefault();
        runButton(it, null);
        return;
      }
    }
  });
  window.addEventListener('keyup', syncMods);

  $('quickAddBtn').onclick = function() { loadEditor(null); };
  $('edBackBtn').onclick = function() { switchView('panel'); };
  $('edResetBtn').onclick = function() { loadEditor(null, $('edTargetProf').value); };
  $('edAdvToggle').onclick = function() { edAdvOpen = !edAdvOpen; syncAdvUI(); };
  $('edType').addEventListener('change', function() { syncEditorTypeUI(); renderEditorPreview(); });
  if ($('edName')) $('edName').addEventListener('input', renderEditorPreview);
  if ($('edVal')) $('edVal').addEventListener('input', renderEditorPreview);
  if ($('edBadge')) $('edBadge').addEventListener('input', function() { renderBadgePresets(); renderEditorPreview(); });
  if ($('edIconToggleBtn')) $('edIconToggleBtn').onclick = function() { edIconOpen = !edIconOpen; renderIconGrid(); };
  if ($('edAccentColor')) {
    $('edAccentColor').addEventListener('input', function() {
      edAccent = this.value;
      renderAccentSwatches();
      renderEditorPreview();
    });
  }
  if ($('edStylePills')) {
    $('edStylePills').addEventListener('click', function(ev) {
      var sp = ev.target.closest('.style-pill');
      if (!sp || !sp.dataset.cstyle) return;
      edColorStyle = sp.dataset.cstyle;
      renderAccentSwatches();
      renderEditorPreview();
    });
  }
  if ($('edColorPicker')) {
    $('edColorPicker').addEventListener('input', function() {
      $('edVal').value = this.value;
      renderEditorPreview();
    });
  }
  $('edFxSearch').addEventListener('input', renderAeEffectsList);
  $('edFxReloadBtn').onclick = function() { loadAeEffects(true); };
  $('edFxList').addEventListener('click', function(ev) {
    var item = ev.target.closest('.fx-item');
    if (!item) return;
    $('edVal').value = item.dataset.mn;
    if (!$('edName').value.trim() || !editingId) $('edName').value = item.dataset.dn;
    renderAeEffectsList();
    renderEditorPreview();
  });
  $('edFxGrabBtn').onclick = function() {
    ensureHostLoaded(function(ready, loadErr) {
      if (!ready) { $('msg').textContent = loadErr || t('Доступно внутри AE', 'Available inside AE'); return; }
      window.__adobe_cep__.evalScript('saerGrabSelectedEffect("' + state.lang + '")', function(r) {
        var res = decodeURIComponent(r || '');
        if (res.indexOf('OK|') === 0) {
          var parts = res.split('|');
          $('edType').value = 'effect';
          $('edName').value = parts[1];
          $('edVal').value = parts[2];
          renderAeEffectsList();
          $('msg').textContent = t('Эффект взят: ', 'Grabbed effect: ') + parts[1];
        } else {
          $('msg').textContent = res.replace('ERR:', '');
        }
      });
    });
  };
  if ($('edExprGrabBtn')) {
    $('edExprGrabBtn').onclick = function() {
      ensureHostLoaded(function(ready, loadErr) {
        if (!ready) { $('msg').textContent = loadErr || t('Доступно внутри AE', 'Available inside AE'); return; }
        window.__adobe_cep__.evalScript('saerGrabSelectedExpr("' + state.lang + '")', function(r) {
          var res = decodeURIComponent(r || '');
          if (res.indexOf('OK|') === 0) {
            var p1 = res.indexOf('|');
            var p2 = res.indexOf('|', p1 + 1);
            var exprName = res.slice(p1 + 1, p2);
            var exprCode = res.slice(p2 + 1);
            $('edType').value = 'expr';
            if (!$('edName').value.trim() || !editingId) $('edName').value = exprName;
            $('edVal').value = exprCode;
            $('msg').textContent = t('Выражение захвачено: ', 'Grabbed expression: ') + exprName;
          } else {
            $('msg').textContent = res.replace('ERR:', '');
          }
        });
      });
    };
  }
  $('edRecBtn').onclick = function() {
    recMode = 'button';
    $('edRecBtn').textContent = t('Нажми...', 'Press...');
    $('edRecBtn').classList.add('rec');
  };

  $('edPickFileBtn').onclick = function() {
    ensureHostLoaded(function(ready, loadErr) {
      if (!ready) { $('msg').textContent = loadErr || t('Доступно внутри AE', 'Available inside AE'); return; }
      window.__adobe_cep__.evalScript('saerPick("' + $('edType').value + '")', function(r) {
        if (r) {
          var p = decodeURIComponent(r);
          $('edVal').value = p;
          if (!$('edName').value.trim()) $('edName').value = p.replace(/^.*[\\\\\\/]/, '');
        }
      });
    });
  };

  $('edGrabPrecompBtn').onclick = function() {
    ensureHostLoaded(function(ready, loadErr) {
      if (!ready) { $('msg').textContent = loadErr || t('Доступно внутри AE', 'Available inside AE'); return; }
      window.__adobe_cep__.evalScript('saerSaveSelectedPrecomp("' + state.lang + '")', function(r) {
        var res = decodeURIComponent(r || '');
        if (res.indexOf('OK|') === 0) {
          var parts = res.split('|');
          $('edType').value = 'precomp';
          $('edVal').value = parts[1];
          $('edName').value = parts[2];
          $('msg').textContent = t('Прекомпоз захвачен: ', 'Grabbed precomp: ') + parts[2];
        } else {
          $('msg').textContent = res.replace('ERR:', '');
        }
      });
    });
  };

  $('edSaveBtn').onclick = function() {
    var tVal = $('edType').value;
    var n = $('edName').value.trim() || t('Новая кнопка', 'New Button');
    var v = $('edVal').value.trim();
    if (!v) { $('msg').textContent = t('Укажи значение в шаге 3', 'Enter value in step 3'); return; }
    var mods = {};
    if ($('edShift').value.trim()) mods.shift = { label: n + ' (Shift)', value: $('edShift').value.trim() };
    if ($('edAlt').value.trim()) mods.alt = { label: n + ' (Alt)', value: $('edAlt').value.trim() };
    if ($('edCtrl').value.trim()) mods.ctrl = { label: n + ' (Ctrl)', value: $('edCtrl').value.trim() };

    var bdg = $('edBadge') ? $('edBadge').value.trim().slice(0, 6) : '';
    var obj = {
      id: editingId || ('b_' + Date.now()),
      name: n,
      type: tVal,
      value: v,
      icon: edIcon || undefined,
      accent: edAccent || undefined,
      colorStyle: (edAccent && edColorStyle !== 'tint') ? edColorStyle : undefined,
      badge: bdg || undefined,
      hotkey: $('edHotkey').value.trim() || undefined,
      hotkeyCode: edHotkeyCode || displayToCode($('edHotkey').value.trim()) || undefined,
      modifiers: Object.keys(mods).length ? mods : undefined
    };
    var targetId = $('edTargetProf').value || state.activeId;
    var targetProf = state.profiles.filter(function(p){ return p.id === targetId; })[0] || activeProfile();
    if (editingId) {
      var origId = editingOrigProfId || state.activeId;
      if (origId === targetProf.id) {
        targetProf.items = targetProf.items.map(function(x){ return x.id === editingId ? obj : x; });
      } else {
        var origProf = state.profiles.filter(function(p){ return p.id === origId; })[0];
        if (origProf) origProf.items = origProf.items.filter(function(x){ return x.id !== editingId; });
        targetProf.items.unshift(obj);
      }
    } else {
      targetProf.items.unshift(obj);
    }
    state.activeId = targetProf.id;
    saveState(); renderGrid(); switchView('panel');
    $('msg').textContent = t('Сохранено в «', 'Saved to "') + locProf(targetProf) + t('»: ', '": ') + n;
  };

  $('edDelBtn').onclick = function() {
    if (!editingId) return;
    var origId = editingOrigProfId || state.activeId;
    var prof = state.profiles.filter(function(p){ return p.id === origId; })[0] || activeProfile();
    prof.items = prof.items.filter(function(x){ return x.id !== editingId; });
    saveState(); renderGrid(); switchView('panel');
  };

  $('newProfBtn').onclick = function() {
    var nm = $('newProfName').value.trim();
    if (!nm) return;
    var np = { id: 'p_' + Date.now(), name: nm, description: t('Пользовательская библиотека', 'Custom library'), items: [] };
    state.profiles.push(np);
    state.activeId = np.id;
    $('newProfName').value = '';
    saveState(); renderLibs(); renderGrid();
    $('msg').textContent = t('Создана библиотека: ', 'Library created: ') + nm;
  };

  $('libImpBtn').onclick = function() { $('saerFileInput').click(); };
  $('saerFileInput').onchange = function(ev) {
    var f = ev.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function() {
      try {
        var data = JSON.parse(String(rd.result));
        if (data && data.profile) {
          data.profile.id = 'p_' + Date.now();
          state.profiles.push(data.profile);
          state.activeId = data.profile.id;
          saveState(); renderLibs(); renderGrid();
          $('msg').textContent = t('Загружена библиотека: ', 'Loaded library: ') + data.profile.name;
        }
      } catch (err) { $('msg').textContent = t('Ошибка .saer файла', 'Invalid .saer file'); }
    };
    rd.readAsText(f);
  };

  $('libAhkBtn').onclick = function() {
    var lines = ['#Requires AutoHotkey v2.0', '#HotIf WinActive("ahk_exe AfterFX.exe")'];
    state.profiles.forEach(function(p) {
      if (p.switchBind) lines.push('; Library: ' + p.name + ' -> ' + p.switchBind);
    });
    lines.push('#HotIf');
    saveFileText('SaerPanel_WinBinds.ahk', lines.join('\\r\\n'), t('Сохранен SaerPanel_WinBinds.ahk', 'Saved SaerPanel_WinBinds.ahk'));
  };

  syncAeHostTheme();
  applyLangUI();
})();
</script>
</body>
</html>`;
}

export function generateReadmeTxt(): string {
  return `Saer Panel v2.0 — Установка плагина в Adobe After Effects (Windows)
=====================================================================

1. Распакуйте папку com.saer.panel в директорию CEP-расширений Windows:
   C:\\Program Files (x86)\\Common Files\\Adobe\\CEP\\extensions\\com.saer.panel

   (Для macOS: ~/Library/Application Support/Adobe/CEP/extensions/com.saer.panel)

2. Включите режим отладки CEP-панелей в Windows (выполните в PowerShell / CMD):
   reg add HKCU\\Software\\Adobe\\CSXS.9 /v PlayerDebugMode /t REG_SZ /d 1 /f
   reg add HKCU\\Software\\Adobe\\CSXS.10 /v PlayerDebugMode /t REG_SZ /d 1 /f
   reg add HKCU\\Software\\Adobe\\CSXS.11 /v PlayerDebugMode /t REG_SZ /d 1 /f
   reg add HKCU\\Software\\Adobe\\CSXS.12 /v PlayerDebugMode /t REG_SZ /d 1 /f

3. Перезапустите After Effects и откройте:
   Window -> Extensions -> Saer Panel

Что встроено прямо внутрь плагина Saer Panel в AE:
- Вкладка «Кнопки»: ваши кнопки, быстрый поиск, удержание Shift/Alt/Ctrl для доп. действий и переключение текущей библиотеки сверху.
- Кнопка «+ Кнопка»: конструктор кнопок с выбором целевой библиотеки, встроенными функциями, выражениями, скриптлетами и горячими клавишами.
- Вкладка «Библиотеки»: создание новых библиотек, добавление кнопок прямо в нужную библиотеку и загрузка/сохранение .saer файлов.
- Файл SaerPanel_WinBinds.ahk: опциональный скрипт AutoHotkey v2 для глобальных горячих клавиш поверх таймлайна AE на Windows.`;
}
