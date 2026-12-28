import { SaerProfile } from '../types/saer';
import {
  SAER_CHANNEL,
  SAER_DISPLAY_VERSION,
  SAER_HOST_VER,
  SAER_VERSION,
} from './version';

export function generateManifestXml(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<ExtensionManifest Version="7.0" ExtensionBundleId="com.saer.panel" ExtensionBundleVersion="${SAER_VERSION}">
  <ExtensionList>
    <Extension Id="com.saer.panel.main" Version="${SAER_VERSION}"/>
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
  return `/* Saer Panel Host Engine ${SAER_DISPLAY_VERSION} - Windows & ExtendScript ES3 */
var SAER_VERSION = "${SAER_VERSION}";
var SAER_CHANNEL = "${SAER_CHANNEL}";
var SAER_HOST_VER = ${SAER_HOST_VER};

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
  var comp = L[0].source;
  var compName = comp.name.replace(/[|\\r\\n]+/g, " ");
  var ask = saerL(lang, "Перед захватом нужно сохранить проект.\\n\\nПанель сохранит его, запишет прекомпоз «" + compName + "» в отдельный файл и снова откроет твой проект. История Ctrl+Z очистится.\\n\\nСохранить и продолжить?", "The project must be saved before grabbing.\\n\\nThe panel will save it, write precomp \\"" + compName + "\\" to a separate file and reopen your project. Undo history will be cleared.\\n\\nSave and continue?");
  if (!confirm(ask, false, "Saer Panel")) return encodeURIComponent("ERR:" + saerL(lang, "Захват отменён", "Grab cancelled"));
  var origFile, keep, target, activeId = c.id;
  try {
    if (app.project.file) app.project.save();
    else app.project.saveWithDialog();
    origFile = app.project.file;
    if (!origFile || !origFile.exists) throw new Error(saerL(lang, "Проект не сохранён, захват отменён", "Project was not saved, grab cancelled"));
    keep = saerCollectUsedItems(comp);
    var outFolder = new Folder(Folder.userData.fsName + "/Saer_Assets/precomps");
    if (!outFolder.exists) outFolder.create();
    var base = outFolder.fsName + "/" + saerSafeName(compName);
    var n = 2;
    target = new File(base + ".aep");
    while (target.exists) { target = new File(base + "_" + n + ".aep"); n++; }
  } catch (e) {
    return encodeURIComponent("ERR:" + e.message);
  }
  var err = "", files = 0, missing = 0, i, it;
  try {
    app.project.save(target);
    for (i = 1; i <= app.project.numItems; i++) {
      it = app.project.item(i);
      if (it.comment.indexOf(SAER_MAIN_MARK) === 0) it.comment = it.comment.substring(SAER_MAIN_MARK.length);
    }
    comp.comment = SAER_MAIN_MARK + comp.comment;
    app.project.reduceProject(keep);
    for (i = 1; i <= app.project.numItems; i++) {
      it = app.project.item(i);
      if (it instanceof FootageItem && it.mainSource instanceof FileSource) {
        files++;
        if (it.footageMissing) missing++;
      }
    }
    app.project.save();
  } catch (e2) {
    err = e2.message || String(e2);
  }
  try { app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (e3) {}
  try { app.open(origFile); } catch (e4) {}
  var back = app.project && app.project.file && app.project.file.fsName === origFile.fsName;
  if (back) {
    try {
      for (i = 1; i <= app.project.numItems; i++) {
        if (app.project.item(i).id === activeId) { app.project.item(i).openInViewer(); break; }
      }
    } catch (e5) {}
  }
  if (err) {
    try { if (target.exists) target.remove(); } catch (e6) {}
  }
  if (!back) {
    return encodeURIComponent("ERR:" + saerL(lang, "Проект сохранён, но не открылся сам. Открой его вручную: ", "Your project is saved but did not reopen. Open it manually: ") + origFile.fsName);
  }
  if (err) return encodeURIComponent("ERR:" + saerL(lang, "Прекомпоз не захвачен: ", "Precomp was not grabbed: ") + err);
  return encodeURIComponent("OK|" + target.fsName + "|" + compName + "|" + files + "|" + missing);
}

var SAER_MAIN_MARK = "[SAER_MAIN]";
function saerCollectUsedItems(mainComp) {
  var list = [], seen = {};
  function addByName(name) {
    for (var i = 1; i <= app.project.numItems; i++) {
      if (app.project.item(i).name === name) addItem(app.project.item(i));
    }
  }
  function scanExpr(g) {
    for (var i = 1; i <= g.numProperties; i++) {
      var p = g.property(i);
      if (!p) continue;
      if (p.propertyType !== PropertyType.PROPERTY) { scanExpr(p); continue; }
      var ex = "";
      try { if (p.canSetExpression) ex = p.expression; } catch (e) {}
      if (!ex) continue;
      var re = /(?:comp|footage)\\s*\\(\\s*(?:"([^"]+)"|'([^']+)')\\s*\\)/g, m;
      while ((m = re.exec(ex)) !== null) addByName(m[1] || m[2]);
    }
  }
  function addItem(item) {
    if (!item || seen[item.id]) return;
    seen[item.id] = true;
    list.push(item);
    if (!(item instanceof CompItem)) return;
    for (var i = 1; i <= item.numLayers; i++) {
      var l = item.layer(i);
      if (l.source) addItem(l.source);
      scanExpr(l);
    }
  }
  addItem(mainComp);
  return list;
}
function saerFindMainComp(folder, needMark) {
  var i, it, sub;
  for (i = 1; i <= folder.numItems; i++) {
    it = folder.item(i);
    if (it instanceof CompItem && (!needMark || it.comment.indexOf(SAER_MAIN_MARK) === 0)) return it;
  }
  for (i = 1; i <= folder.numItems; i++) {
    it = folder.item(i);
    if (it instanceof FolderItem) {
      sub = saerFindMainComp(it, needMark);
      if (sub) return sub;
    }
  }
  return null;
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
  BOUNCE: "// Saer Bounce\\namp = 0.05;\\nfreq = 3.0;\\ndecay = 5.0;\\nn = 0;\\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }",
  TASTY: "// Saer TASTY Bounce\\namp = 0.09;\\nfreq = 2.5;\\ndecay = 4.0;\\nn = 0;\\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }",
  BOUNCE_SOFT: "// Saer Soft Bounce\\namp = 0.03;\\nfreq = 2.0;\\ndecay = 6.0;\\nn = 0;\\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }"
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
  if (!r || !a || !p || a.numKeys || p.numKeys || p.dimensionsSeparated) {
    throw new Error(saerL(lang, "Anchor/Position с ключами или раздельный: пропущено", "Anchor/Position has keys or separated dimensions"));
  }
  var o = a.value;
  var n = [r.left + r.width * rx, r.top + r.height * ry];
  if (o.length > 2) n.push(o[2]);
  var s = tr(l, "ADBE Scale").value;
  var rz = tr(l, "ADBE Rotate Z").value * Math.PI / 180;
  var x = (n[0] - o[0]) * s[0] / 100;
  var y = (n[1] - o[1]) * s[1] / 100;
  var v = p.value;
  v[0] += x * Math.cos(rz) - y * Math.sin(rz);
  v[1] += x * Math.sin(rz) + y * Math.cos(rz);
  a.setValue(n);
  p.setValue(v);
}

function saerCropPrecompToContent(c, outerLayer, lang) {
  if (!(outerLayer.source instanceof CompItem)) throw new Error(saerL(lang, "Выбери слой-прекомп", "Select a precomp layer"));
  var subC = outerLayer.source, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, found = false;
  var t = Math.max(0, Math.min(subC.duration - subC.frameDuration, c.time - outerLayer.startTime));
  for (var ci = 1; ci <= subC.numLayers; ci++) {
    var sl = subC.layer(ci);
    if (!sl.enabled || t < sl.inPoint || t > sl.outPoint) continue;
    var sr;
    try { sr = sl.sourceRectAtTime(t, false); } catch (eRect) { sr = null; }
    if (!sr || sr.width <= 0 || sr.height <= 0) continue;
    var pts = [[sr.left, sr.top], [sr.left + sr.width, sr.top], [sr.left + sr.width, sr.top + sr.height], [sr.left, sr.top + sr.height]];
    for (var pi = 0; pi < pts.length; pi++) {
      var cp;
      try { cp = sl.toComp(pts[pi]); } catch (eComp) { cp = pts[pi]; }
      minX = Math.min(minX, cp[0]); minY = Math.min(minY, cp[1]);
      maxX = Math.max(maxX, cp[0]); maxY = Math.max(maxY, cp[1]); found = true;
    }
  }
  if (!found || maxX <= minX || maxY <= minY) throw new Error(saerL(lang, "В прекомпе не найдено видимое содержимое", "No visible content found in precomp"));
  var left = Math.floor(minX), top = Math.floor(minY);
  var right = Math.ceil(maxX), bottom = Math.ceil(maxY);
  var dx = right - left, dy = bottom - top;
  var oldPos = tr(outerLayer, "ADBE Position").value;
  for (ci = 1; ci <= subC.numLayers; ci++) {
    var move = tr(subC.layer(ci), "ADBE Position"), mv = move.value;
    if (mv.length > 2) move.setValue([mv[0] - left, mv[1] - top, mv[2]]);
    else move.setValue([mv[0] - left, mv[1] - top]);
  }
  subC.width = Math.max(1, dx);
  subC.height = Math.max(1, dy);
  var os = tr(outerLayer, "ADBE Scale").value;
  var orz = tr(outerLayer, "ADBE Rotate Z").value * Math.PI / 180;
  var ox = left * os[0] / 100, oy = top * os[1] / 100;
  var newPos = oldPos.slice(0);
  newPos[0] += ox * Math.cos(orz) - oy * Math.sin(orz);
  newPos[1] += ox * Math.sin(orz) + oy * Math.cos(orz);
  tr(outerLayer, "ADBE Position").setValue(newPos);
}

function saerSplitTextLayer(c, l, mode, lang) {
  if (!(l instanceof TextLayer)) throw new Error(saerL(lang, "Выбери текстовый слой", "Select a text layer"));
  var source = l.property("Source Text"), doc = source.value, text = String(doc.text || "");
  var parts, rows;
  if (mode === "lines") parts = text.split(/\\r?\\n/);
  else if (mode === "words") parts = text.match(/\\S+/g) || [];
  else parts = text.split("");
  if (!parts.length) throw new Error(saerL(lang, "Текст пуст", "Text is empty"));
  rows = mode === "lines" ? parts.length : 1;
  var basePos = tr(l, "ADBE Position").value, baseRect = l.sourceRectAtTime(c.time, false);
  var baseCenter = [basePos[0] + (baseRect.left + baseRect.width / 2 - tr(l, "ADBE Anchor Point").value[0]) * tr(l, "ADBE Scale").value[0] / 100,
    basePos[1] + (baseRect.top + baseRect.height / 2 - tr(l, "ADBE Anchor Point").value[1]) * tr(l, "ADBE Scale").value[1] / 100];
  var made = [], widths = [], heights = [], i, nw, nr;
  for (i = 0; i < parts.length; i++) {
    nw = i === 0 ? l : l.duplicate();
    nw.name = l.name + " - " + (mode === "letters" ? "буква " : mode === "words" ? "слово " : "строка ") + (i + 1);
    var nd = nw.property("Source Text").value;
    nd.text = parts[i];
    nw.property("Source Text").setValue(nd);
    nr = nw.sourceRectAtTime(c.time, false);
    made.push(nw); widths.push(Math.max(1, nr.width)); heights.push(Math.max(1, nr.height));
  }
  var totalW = 0, totalH = 0;
  for (i = 0; i < widths.length; i++) { totalW += widths[i]; totalH += heights[i]; }
  var gap = mode === "words" ? Math.max(0, baseRect.width - totalW) / Math.max(1, widths.length - 1) : 0;
  var cursor = baseCenter[0] - (mode === "lines" ? baseRect.width / 2 : (totalW + gap * (widths.length - 1)) / 2);
  for (i = 0; i < made.length; i++) {
    var cx = mode === "lines" ? baseCenter[0] : cursor + widths[i] / 2;
    var cy = mode === "lines" ? baseCenter[1] + (i - (made.length - 1) / 2) * (baseRect.height / Math.max(1, made.length)) : baseCenter[1];
    var ap = tr(made[i], "ADBE Anchor Point").value, rp = tr(made[i], "ADBE Position"), sc = tr(made[i], "ADBE Scale").value;
    var rr = made[i].sourceRectAtTime(c.time, false);
    ap[0] = rr.left + rr.width / 2; ap[1] = rr.top + rr.height / 2; tr(made[i], "ADBE Anchor Point").setValue(ap);
    var pv = rp.value; pv[0] = cx; pv[1] = cy; rp.setValue(pv);
    cursor += widths[i] + gap;
  }
  l.selected = false;
  for (i = 0; i < made.length; i++) made[i].selected = true;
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

function saerIsCameraLayer(lyr) {
  if (!lyr) return false;
  try { if (lyr instanceof CameraLayer) return true; } catch (e1) {}
  try { if (lyr.matchName === "ADBE Camera Layer") return true; } catch (e2) {}
  return false;
}

function saerIsLightLayer(lyr) {
  if (!lyr) return false;
  try { if (lyr instanceof LightLayer) return true; } catch (e1) {}
  try { if (lyr.matchName === "ADBE Light Layer") return true; } catch (e2) {}
  return false;
}

function saerIsNullLayer(lyr) {
  if (!lyr) return false;
  try { if (lyr.nullLayer === true) return true; } catch (e1) {}
  return false;
}

function saerFindCamera(c, L) {
  var ci;
  if (L) {
    for (ci = 0; ci < L.length; ci++) {
      if (saerIsCameraLayer(L[ci])) return L[ci];
    }
  }
  try {
    if (c.activeCamera && saerIsCameraLayer(c.activeCamera)) return c.activeCamera;
  } catch (acErr) {}
  for (ci = 1; ci <= c.numLayers; ci++) {
    try {
      if (saerIsCameraLayer(c.layer(ci))) return c.layer(ci);
    } catch (clErr) {}
  }
  return null;
}

function saerReadPropAt(prop, t, fallback) {
  if (!prop) return fallback;
  try { return prop.valueAtTime(t, false); } catch (e1) {}
  try { return prop.value; } catch (e2) {}
  return fallback;
}

function saerReadLayerPos(layer, t) {
  var p = tr(layer, "ADBE Position");
  var is3d = !!layer.threeDLayer;
  if (p) {
    var sep = false;
    try { sep = !!p.dimensionsSeparated; } catch (eSep) {}
    if (sep) {
      var x = saerReadPropAt(tr(layer, "ADBE Position_0"), t, 0);
      var y = saerReadPropAt(tr(layer, "ADBE Position_1"), t, 0);
      var z = is3d ? saerReadPropAt(tr(layer, "ADBE Position_2"), t, 0) : 0;
      return [Number(x) || 0, Number(y) || 0, Number(z) || 0];
    }
    var pv = saerReadPropAt(p, t, [0, 0, 0]);
    if (pv && pv.length >= 2) {
      return [Number(pv[0]) || 0, Number(pv[1]) || 0, (is3d && pv.length > 2) ? (Number(pv[2]) || 0) : 0];
    }
  }
  return [0, 0, 0];
}

function saerLocalOffsetToParent(layer, lx, ly, lz, t) {
  var ap = saerReadPropAt(tr(layer, "ADBE Anchor Point"), t, [0, 0, 0]);
  var sc = saerReadPropAt(tr(layer, "ADBE Scale"), t, [100, 100, 100]);
  var pv = saerReadLayerPos(layer, t);
  var rzDeg = Number(saerReadPropAt(tr(layer, "ADBE Rotate Z"), t, 0)) || 0;
  var rz = rzDeg * Math.PI / 180;
  var ax = (Number(ap[0]) || 0);
  var ay = (Number(ap[1]) || 0);
  var az = (layer.threeDLayer && ap.length > 2) ? (Number(ap[2]) || 0) : 0;
  var sx = (sc[0] !== undefined ? Number(sc[0]) : 100) / 100;
  var sy = (sc[1] !== undefined ? Number(sc[1]) : 100) / 100;
  var sz = (layer.threeDLayer && sc.length > 2) ? (Number(sc[2]) / 100) : 1;
  var dx = (lx - ax) * sx;
  var dy = (ly - ay) * sy;
  var dz = (lz - az) * sz;
  var wx = pv[0] + dx * Math.cos(rz) - dy * Math.sin(rz);
  var wy = pv[1] + dx * Math.sin(rz) + dy * Math.cos(rz);
  var wz = pv[2] + dz;
  return [wx, wy, wz];
}

function saerLayerWorldPoint(layer, localPt, t) {
  var pt = saerLocalOffsetToParent(layer, localPt[0], localPt[1], localPt[2] || 0, t);
  var cur = layer.parent;
  var guard = 0;
  while (cur && guard < 20) {
    pt = saerLocalOffsetToParent(cur, pt[0], pt[1], pt[2], t);
    cur = cur.parent;
    guard++;
  }
  return pt;
}

function saerLayerVisualBounds(c, layer) {
  var t = c.time;
  var rect = null;
  try { rect = layer.sourceRectAtTime(t, false); } catch (rErr) { rect = null; }
  var rw = (rect && rect.width > 0) ? rect.width : 0;
  var rh = (rect && rect.height > 0) ? rect.height : 0;
  if (!rw || !rh) {
    try {
      if (layer.width > 0 && layer.height > 0) {
        rw = layer.width;
        rh = layer.height;
        rect = { left: 0, top: 0, width: rw, height: rh };
      }
    } catch (whErr) {}
  }
  var ap = saerReadPropAt(tr(layer, "ADBE Anchor Point"), t, [0, 0, 0]);
  var localPt;
  if (rect && rect.width > 0 && rect.height > 0) {
    localPt = [rect.left + rect.width / 2, rect.top + rect.height / 2, 0];
  } else {
    localPt = [Number(ap[0]) || 0, Number(ap[1]) || 0, (layer.threeDLayer && ap.length > 2) ? (Number(ap[2]) || 0) : 0];
  }
  var wp;
  try {
    wp = saerLayerWorldPoint(layer, localPt, t);
  } catch (wpErr) {
    wp = saerReadLayerPos(layer, t);
  }
  var sc = saerReadPropAt(tr(layer, "ADBE Scale"), t, [100, 100, 100]);
  var boxW = Math.round(Math.max(40, Math.min(4000, (rw > 0 ? rw : 100) * Math.abs(sc[0] || 100) / 100)));
  var boxH = Math.round(Math.max(40, Math.min(4000, (rh > 0 ? rh : 100) * Math.abs(sc[1] || 100) / 100)));
  return {
    pos: [wp[0], wp[1], wp.length > 2 ? wp[2] : 0],
    width: boxW,
    height: boxH
  };
}

function saerFindTopParent(layer) {
  if (!layer) return null;
  var cur = layer.parent;
  var top = null;
  var guard = 0;
  while (cur && guard < 25) {
    top = cur;
    cur = cur.parent;
    guard++;
  }
  return top;
}

function saerFindPrevCamNull(c, fitCam, L, ignoreLayer) {
  var i;
  if (L) {
    for (i = 0; i < L.length; i++) {
      if (L[i] !== ignoreLayer && saerIsNullLayer(L[i])) return L[i];
    }
  }
  if (fitCam && fitCam.parent) {
    var topCamParent = saerFindTopParent(fitCam);
    if (topCamParent && topCamParent !== ignoreLayer) return topCamParent;
  }
  for (i = 1; i <= c.numLayers; i++) {
    var lyr = c.layer(i);
    if (lyr === ignoreLayer || !saerIsNullLayer(lyr)) continue;
    var nm = String(lyr.name || "");
    if (nm.indexOf("CAM CTRL") === 0 || nm.indexOf("CAM ORBIT NULL") === 0) return lyr;
  }
  return null;
}

function saerNextCamCtrlName(c, ignoreLayer) {
  var maxN = 0;
  var foundAny = false;
  for (var i = 1; i <= c.numLayers; i++) {
    var lyr = c.layer(i);
    if (lyr === ignoreLayer) continue;
    var nm = String(lyr.name || "");
    if (nm === "CAM CTRL") {
      foundAny = true;
      if (maxN < 1) maxN = 1;
    } else if (nm.indexOf("CAM CTRL ") === 0) {
      var num = parseInt(nm.substring(9), 10);
      if (!isNaN(num) && num > maxN) {
        foundAny = true;
        maxN = num;
      }
    }
  }
  if (!foundAny) return "CAM CTRL";
  return "CAM CTRL " + (maxN + 1);
}

function saerSafeParent(child, parent) {
  if (!child || !parent || child === parent) return false;
  var wasLocked = false;
  try {
    wasLocked = !!child.locked;
    if (wasLocked) child.locked = false;
  } catch (ulErr) {}
  var ok = false;
  try {
    child.setParentWithJump(parent);
    ok = (child.parent === parent);
  } catch (sjErr) {}
  if (!ok) {
    try {
      child.parent = parent;
      ok = (child.parent === parent);
    } catch (dpErr) {}
  }
  if (wasLocked) {
    try { child.locked = true; } catch (rlErr) {}
  }
  return ok;
}

function saerSetNullSize(m, w, h) {
  try {
    if (m.source instanceof FootageItem && m.source.mainSource instanceof SolidSource && m.source.usedIn && m.source.usedIn.length === 1) {
      m.source.width = Math.max(40, Math.min(4000, Math.round(w)));
      m.source.height = Math.max(40, Math.min(4000, Math.round(h)));
    }
  } catch (szErr) {}
  var nw = 100, nh = 100;
  try {
    if (m.source && m.source.width > 0 && m.source.height > 0) {
      nw = m.source.width;
      nh = m.source.height;
    }
  } catch (rdErr) {}
  tr(m, "ADBE Anchor Point").setValue([nw / 2, nh / 2, 0]);
  tr(m, "ADBE Scale").setValue([100, 100, 100]);
  return [nw, nh];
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
    saerSimpleNull(c, L);
    return;
  }

  if (k === "nul" || k === "nulSel" || k === "nulCam" || k === "nulFit") {
    var m = c.layers.addNull();
    var cxN = c.width / 2;
    var cyN = c.height / 2;
    m.threeDLayer = (k === "nulCam" || k === "nulFit");
    m.inPoint = 0;
    m.outPoint = c.duration;
    tr(m, "ADBE Anchor Point").setValue([50, 50, 0]);
    tr(m, "ADBE Scale").setValue([100, 100, 100]);
    if (m.threeDLayer) {
      tr(m, "ADBE Orientation").setValue([0, 0, 0]);
      tr(m, "ADBE Rotate X").setValue(0);
      tr(m, "ADBE Rotate Y").setValue(0);
    }
    tr(m, "ADBE Rotate Z").setValue(0);

    if (k === "nulFit") {
      var fitCam = saerFindCamera(c, L);
      var prevNull = saerFindPrevCamNull(c, fitCam, L, m);
      m.name = saerNextCamCtrlName(c, m);
      try { m.moveToBeginning(); } catch (mvFitTop) {}
      var fitLayer = null;
      for (i = 0; i < L.length; i++) {
        if (!saerIsCameraLayer(L[i]) && !saerIsLightLayer(L[i]) && !saerIsNullLayer(L[i])) {
          fitLayer = L[i];
          break;
        }
      }
      var fitPos = [cxN, cyN, 0];
      if (fitLayer) {
        var b = saerLayerVisualBounds(c, fitLayer);
        fitPos = b.pos;
        saerSetNullSize(m, b.width, b.height);
        var sIn = fitLayer.inPoint, sOut = fitLayer.outPoint;
        if (sOut > sIn) {
          try {
            if (sIn >= m.outPoint) { m.outPoint = sOut; m.inPoint = sIn; }
            else { m.inPoint = sIn; m.outPoint = sOut; }
          } catch (tmErr) {}
        }
      }
      if (prevNull) {
        if (prevNull.parent) {
          var prevAp = saerReadPropAt(tr(prevNull, "ADBE Anchor Point"), c.time, [50, 50, 0]);
          fitPos = saerLayerWorldPoint(prevNull, [Number(prevAp[0]) || 0, Number(prevAp[1]) || 0, (prevNull.threeDLayer && prevAp.length > 2) ? (Number(prevAp[2]) || 0) : 0], c.time);
        } else {
          fitPos = saerReadLayerPos(prevNull, c.time);
        }
      }
      tr(m, "ADBE Position").setValue(fitPos);
      var bound = false;
      if (fitCam) {
        var camRoot = saerFindTopParent(fitCam);
        if (camRoot && camRoot !== m) {
          try { m.moveBefore(camRoot); } catch (mvPrevErr) {}
          bound = saerSafeParent(camRoot, m);
          if (!bound) bound = saerSafeParent(fitCam, m);
        } else {
          bound = saerSafeParent(fitCam, m);
        }
        if (!bound) {
          throw new Error(saerL(lang, "Не удалось привязать камеру к Null", "Failed to parent camera to Null"));
        }
      } else {
        var zoomFit = (30 / 36) * c.width;
        var newCam = c.layers.addCamera("Camera", [fitPos[0], fitPos[1]]);
        newCam.autoOrient = AutoOrientType.CAMERA_OR_POINT_OF_INTEREST;
        var ncOpts = newCam.property("ADBE Camera Options Group");
        ncOpts.property("ADBE Camera Zoom").setValue(zoomFit);
        ncOpts.property("ADBE Camera Depth of Field").setValue(0);
        try { tr(newCam, "ADBE Orientation").setValue([0, 0, 0]); } catch (ncp3) {}
        try { tr(newCam, "ADBE Rotate X").setValue(0); } catch (ncp4) {}
        try { tr(newCam, "ADBE Rotate Y").setValue(0); } catch (ncp5) {}
        try { tr(newCam, "ADBE Rotate Z").setValue(0); } catch (ncp6) {}
        try { newCam.moveAfter(m); } catch (mvNewCam) {}
        bound = saerSafeParent(newCam, m);
        if (!bound) {
          try { newCam.parent = m; bound = (newCam.parent === m); } catch (ncErr2) {}
        }
        if (!bound) {
          throw new Error(saerL(lang, "Не удалось привязать камеру к Null", "Failed to parent camera to Null"));
        }
        var mAp = saerReadPropAt(tr(m, "ADBE Anchor Point"), c.time, [50, 50, 0]);
        try { tr(newCam, "ADBE Anchor Point").setValue([mAp[0], mAp[1], 0]); } catch (ncp1) {}
        try { tr(newCam, "ADBE Position").setValue([mAp[0], mAp[1], -zoomFit]); } catch (ncp2) {}
      }
      for (i = 1; i <= c.numLayers; i++) {
        try { c.layer(i).selected = false; } catch (dsErr) {}
      }
      m.selected = true;
      return;
    }

    if (k === "nulCam") {
      m.name = saerNextCamCtrlName(c, m);
      tr(m, "ADBE Position").setValue([cxN, cyN, 0]);
      try { m.moveToBeginning(); } catch (mvTopErr) {}
      // selected layers (or all, if none) become 3D so the camera affects them
      var list = [];
      if (L.length) { for (i = 0; i < L.length; i++) list.push(L[i]); }
      else { for (i = 1; i <= c.numLayers; i++) list.push(c.layer(i)); }
      for (i = 0; i < list.length; i++) {
        var ly = list[i];
        if (ly === m || saerIsCameraLayer(ly) || saerIsLightLayer(ly) || saerIsNullLayer(ly)) continue;
        try { if (!ly.adjustmentLayer && !ly.locked) ly.threeDLayer = true; } catch (e3d) {}
      }
      var cam = saerFindCamera(c, L);
      if (!cam) {
        cam = c.layers.addCamera("Camera", [cxN, cyN]);
        cam.autoOrient = AutoOrientType.NO_AUTO_ORIENT;
        var zoom = cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").value;
        tr(cam, "ADBE Position").setValue([cxN, cyN, -zoom]);
        cam.moveAfter(m);
      }
      var root = saerFindTopParent(cam) || cam;
      if (root !== m) root.parent = m;
      for (i = 1; i <= c.numLayers; i++) {
        try { c.layer(i).selected = false; } catch (dsCamErr) {}
      }
      m.selected = true;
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
      var sx = 0, sy = 0, sz = 0, minInN = L[0].inPoint, maxOutN = L[0].outPoint;
      for (i = 0; i < L.length; i++) {
        var q = tr(L[i], "ADBE Position").value;
        sx += q[0]; sy += q[1]; sz += (L[i].threeDLayer && q.length > 2) ? q[2] : 0;
        if (L[i].inPoint < minInN) minInN = L[i].inPoint;
        if (L[i].outPoint > maxOutN) maxOutN = L[i].outPoint;
      }
      if (maxOutN > minInN) {
        try {
          if (minInN >= m.outPoint) { m.outPoint = maxOutN; m.inPoint = minInN; }
          else { m.inPoint = minInN; m.outPoint = maxOutN; }
        } catch (selTmErr) {}
      }
      tr(m, "ADBE Position").setValue([sx / L.length, sy / L.length, sz / L.length]);
      try { m.moveBefore(topSel); } catch (mvSelErr) {}
      for (i = 0; i < L.length; i++) {
        L[i].parent = m;
      }
      return;
    }

    m.name = "Null CTRL";
    tr(m, "ADBE Position").setValue([cxN, cyN, 0]);
    if (L.length > 0) {
      try { m.moveBefore(topSel); } catch (mvNullErr) {}
      for (i = 0; i < L.length; i++) {
        L[i].parent = m;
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
      saerCropPrecompToContent(c, l, lang);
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
    if (k === "anchorTopLeft") anchorPointMove(c, l, 0, 0, lang);
    if (k === "anchorTop") anchorPointMove(c, l, 0.5, 0, lang);
    if (k === "anchorUp") anchorPointMove(c, l, 0.5, 0, lang);
    if (k === "anchorTopRight") anchorPointMove(c, l, 1, 0, lang);
    if (k === "anchorLeft") anchorPointMove(c, l, 0, 0.5, lang);
    if (k === "anchorMid") anchorPointMove(c, l, 0.5, 0.5, lang);
    if (k === "anchorRight") anchorPointMove(c, l, 1, 0.5, lang);
    if (k === "anchorBottomLeft") anchorPointMove(c, l, 0, 1, lang);
    if (k === "anchorDown") anchorPointMove(c, l, 0.5, 1.0, lang);
    if (k === "anchorBottomRight") anchorPointMove(c, l, 1, 1, lang);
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
    if ((k === "splitLines" || k === "splitWords" || k === "splitLetters") && l instanceof TextLayer) {
      saerSplitTextLayer(c, l, k === "splitLines" ? "lines" : (k === "splitWords" ? "words" : "letters"), lang);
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
      var targetComp = saerFindMainComp(imported, true);
      if (targetComp) targetComp.comment = targetComp.comment.substring(SAER_MAIN_MARK.length);
      else targetComp = saerFindMainComp(imported, false);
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

function saerOpenDataFolder(lang) {
  try {
    var dir = new Folder(Folder.userData.fsName + "/Saer_Panel");
    if (!dir.exists) dir.create();
    dir.execute();
    return "ok";
  } catch (e) {
    return encodeURIComponent(saerL(lang, "Не удалось открыть папку: ", "Failed to open folder: ") + e.message);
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
}
function saerEase(x1, y1, x2, y2) {
  var c = app.project.activeItem, done = 0;
  if (!(c instanceof CompItem)) return "ERR:comp";
  app.beginUndoGroup("Saer Ease");
  try {
    var sp = c.selectedProperties;
    for (var i = 0; i < sp.length; i++) {
      var p = sp[i];
      if (p.propertyType !== PropertyType.PROPERTY || !p.selectedKeys || p.selectedKeys.length < 2) continue;
      var keys = p.selectedKeys;
      for (var k = 0; k < keys.length - 1; k++) {
        var a = keys[k], b = keys[k + 1];
        if (b !== a + 1) continue;
        var dt = p.keyTime(b) - p.keyTime(a), va = p.keyValue(a), vb = p.keyValue(b);
        var dims = p.keyOutTemporalEase(a).length, out = [], inn = [];
        var spatial = p.propertyValueType === PropertyValueType.TwoD_SPATIAL || p.propertyValueType === PropertyValueType.ThreeD_SPATIAL;
        for (var d = 0; d < dims; d++) {
          var avg = 0;
          if (spatial) {
            var q = 0;
            for (var n = 0; n < va.length; n++) q += Math.pow(vb[n] - va[n], 2);
            avg = Math.sqrt(q) / dt;
          } else if (typeof va === "number") avg = (vb - va) / dt;
          else if (va instanceof Array) avg = (vb[d] - va[d]) / dt;
          out.push(new KeyframeEase(avg * y1 / x1, Math.max(0.1, x1 * 100)));
          inn.push(new KeyframeEase(avg * (1 - y2) / (1 - x2), Math.max(0.1, (1 - x2) * 100)));
        }
        p.setTemporalEaseAtKey(a, p.keyInTemporalEase(a), out);
        p.setTemporalEaseAtKey(b, inn, p.keyOutTemporalEase(b));
        p.setInterpolationTypeAtKey(a, p.keyInInterpolationType(a), KeyframeInterpolationType.BEZIER);
        p.setInterpolationTypeAtKey(b, KeyframeInterpolationType.BEZIER, p.keyOutInterpolationType(b));
        done++;
      }
    }
  } catch (e) { app.endUndoGroup(); return "ERR:" + encodeURIComponent(e.message); }
  app.endUndoGroup();
  return "OK|" + done;
}

function saerGrabFxFull() {
  try {
    var c = app.project.activeItem, fx = null;
    var sp = c.selectedProperties;
    for (var i = 0; i < sp.length && !fx; i++) {
      var p = sp[i];
      while (p && !p.isEffect) p = p.parentProperty;
      if (p) fx = p;
    }
    if (!fx) return "ERR";
    var lines = [];
    function walk(g, path) {
      for (var j = 1; j <= g.numProperties; j++) {
        var q = g.property(j), at = path.concat([j]);
        try {
          if (q.propertyType !== PropertyType.PROPERTY) { walk(q, at); continue; }
          var t = q.propertyValueType;
          if (t === PropertyValueType.NO_VALUE || t === PropertyValueType.CUSTOM_VALUE || t === PropertyValueType.LAYER_INDEX || t === PropertyValueType.MASK_INDEX) continue;
          if (q.expressionEnabled && q.expression) lines.push("x([" + at + "]," + saerLit(q.expression) + ");");
          else lines.push("v([" + at + "]," + saerLit(q.value) + "," + (q.isModified ? saerLit(q.name) : "0") + ");");
        } catch (e1) {}
      }
    }
    walk(fx, []);
    var code = "if(!L.length) throw new Error('Выбери слой');\\nfor(var k=0;k<L.length;k++){\\n" +
      "var e=L[k].property('ADBE Effect Parade').addProperty(" + saerLit(fx.matchName) + ");\\n" +
      "var g=function(a){var r=e;for(var n=0;n<a.length;n++)r=r.property(a[n]);return r;};\\n" +
      "var bad=[];var v=function(a,val,nm){try{g(a).setValue(val);}catch(z){if(nm)bad.push(nm);}};\\n" +
      "var x=function(a,s){try{g(a).expression=s;}catch(z){}};\\n" + lines.join("\\n") + "\\nif(bad.length) throw new Error('Не перенеслись: '+bad.join(', '));\\n}";
    return "OK|" + encodeURIComponent(fx.name) + "|" + encodeURIComponent(code);
  } catch (e) { return "ERR"; }
}

function saerReadCurve() {
  try {
    var sp = app.project.activeItem.selectedProperties;
    for (var i = 0; i < sp.length; i++) {
      var p = sp[i], k = p.selectedKeys;
      if (!k || k.length < 2 || k[1] !== k[0] + 1) continue;
      var a = k[0], b = k[1];
      if (p.keyOutInterpolationType(a) === KeyframeInterpolationType.HOLD) continue;
      var va = p.keyValue(a), vb = p.keyValue(b), dt = p.keyTime(b) - p.keyTime(a), d = 0;
      var spatial = p.propertyValueType === PropertyValueType.TwoD_SPATIAL || p.propertyValueType === PropertyValueType.ThreeD_SPATIAL;
      if (spatial) { var q = 0; for (var n = 0; n < va.length; n++) q += Math.pow(vb[n] - va[n], 2); d = Math.sqrt(q); }
      else if (typeof va === "number") d = vb - va;
      else if (va instanceof Array) d = vb[0] - va[0];
      var avg = d / dt;
      if (!avg) continue;
      var o = p.keyOutTemporalEase(a)[0], e = p.keyInTemporalEase(b)[0];
      var x1 = o.influence / 100, x2 = 1 - e.influence / 100;
      var y1 = o.speed / avg * x1, y2 = 1 - e.speed / avg * (1 - x2);
      if (p.keyOutInterpolationType(a) === KeyframeInterpolationType.LINEAR) y1 = x1;
      if (p.keyInInterpolationType(b) === KeyframeInterpolationType.LINEAR) y2 = x2;
      return "OK|" + [x1, y1, x2, y2].join(",");
    }
  } catch (err) {}
  return "ERR";
}

// toSource() in ExtendScript wraps strings and numbers in new String()/new Number()
function saerLit(x) {
  if (x instanceof Array) {
    var a = [];
    for (var i = 0; i < x.length; i++) a.push(saerLit(x[i]));
    return "[" + a.join(",") + "]";
  }
  if (typeof x === "number" || typeof x === "boolean") return String(x);
  return "decodeURIComponent(\\"" + encodeURIComponent(String(x)) + "\\")";
}

// One null per selected layer: same duration as the layer, placed on its anchor point, layer parented without moving
function saerSimpleNull(c, L) {
  var made = [], i;
  for (i = 0; i < L.length; i++) {
    var ly = L[i];
    if (saerIsCameraLayer(ly) || saerIsLightLayer(ly) || ly.locked) continue;
    var m = c.layers.addNull();
    m.name = "Null " + ly.name;
    m.threeDLayer = ly.threeDLayer;
    if (ly.parent) m.setParentWithJump(ly.parent);
    tr(m, "ADBE Anchor Point").setValue([50, 50, 0]);
    tr(m, "ADBE Position").setValue(tr(ly, "ADBE Position").value);
    m.startTime = 0;
    m.inPoint = ly.inPoint;
    m.outPoint = ly.outPoint;
    m.moveBefore(ly);
    ly.parent = m;
    made.push(m);
  }
  if (!made.length) {
    var n = c.layers.addNull();
    n.name = "Null CTRL";
    tr(n, "ADBE Anchor Point").setValue([50, 50]);
    return;
  }
  for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false;
  for (i = 0; i < made.length; i++) made[i].selected = true;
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
  .undo-bar { position: fixed; left: 8px; right: 8px; bottom: 40px; z-index: 96; display: none; align-items: center; justify-content: space-between; gap: 8px; background: var(--surface); border: 1px solid var(--accent-hover); border-radius: 7px; padding: 6px 8px; font-size: 12px; box-shadow: 0 8px 20px rgba(0,0,0,0.5); }
  .undo-bar.show { display: flex; }
  .undo-bar span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mod-row input { flex: 0 0 34%; min-width: 0; }
  .mod-row textarea { flex: 1; min-width: 0; resize: vertical; }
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
  /* Оформление 2.0 */
  :root { --pop: 0 12px 32px rgba(0,0,0,0.45); --veil: rgba(140,140,140,0.14); --soft: rgba(38,128,235,0.2); }
  html, body { font-size: 12px; line-height: 1.4; }
  .app { padding: 8px; gap: 8px; }
  button { font-family: inherit; }
  button:focus-visible, input[type="checkbox"]:focus-visible { outline: 2px solid var(--accent-hover); outline-offset: 1px; }
  [style*="font-size:9"], [style*="font-size:10"] { font-size: 11px !important; }
  .header { background: transparent; border: 0; border-radius: 0; box-shadow: none; padding: 0; gap: 6px; }
  .app.clean.on-panel .header { padding: 0; gap: 6px; }
  .profile-btn { min-width: 0; height: 30px; padding: 0 10px; border-color: transparent; border-radius: 8px; font-size: 12.5px; box-shadow: none; }
  .profile-btn:hover { border-color: transparent; }
  .lib-dot { width: 8px; height: 8px; }
  .nav-pills { order: 5; flex: 1 0 100%; border: 0; border-radius: 8px; padding: 3px; }
  .nav-pill { flex: 1; border-radius: 6px; padding: 4px 8px; font-size: 12px; }
  .nav-pill.on { background: var(--surface-hover); color: var(--text); box-shadow: 0 1px 2px rgba(0,0,0,0.2); }
  .icon-btn, .bind-btn { min-height: 28px; padding: 4px 10px; border-color: transparent; border-radius: 7px; font-size: 12px; box-shadow: none; }
  .icon-btn.primary, .bind-btn.rec { border-color: transparent; box-shadow: none; }
  .icon-btn.danger { color: #ec5d6b; border-color: transparent; }
  .icon-btn.danger:hover { background: rgba(236,93,107,0.16); }
  .header .icon-btn, .app.clean.on-panel #quickAddBtn, .app.clean.on-panel #settingsBtn { min-width: 30px; height: 30px; padding: 0 10px; border-color: transparent; border-radius: 8px; box-shadow: none; }
  .app.clean.on-panel #quickAddBtn { background: var(--accent); color: #fff; font-size: 16px; }
  .app.clean.on-panel #quickAddBtn:hover { background: var(--accent-hover); }
  .header #settingsBtn, .app.clean.on-panel #settingsBtn { width: 30px; padding: 0; display: flex; align-items: center; justify-content: center; }
  #settingsBtn svg { width: 16px; height: 16px; display: block; }
  input, select, textarea { min-height: 30px; border-radius: 7px; padding: 5px 9px; }
  input:hover, select:hover, textarea:hover { border-color: var(--veil); }
  input:focus, select:focus, textarea:focus { border-color: var(--accent-hover); box-shadow: 0 0 0 2px var(--soft); }
  input::placeholder, textarea::placeholder { color: var(--muted); opacity: 1; }
  input[type="range"] { min-height: 0; box-shadow: none; }
  input[type="color"] { min-height: 0; }
  #edAccentColor { width: 28px !important; height: 22px !important; }
  #q { padding-left: 30px; background-repeat: no-repeat; background-position: 9px 50%; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='%23929292' stroke-width='1.6' stroke-linecap='round'%3E%3Ccircle cx='6' cy='6' r='4.2'/%3E%3Cpath d='M9.2 9.2L12.5 12.5'/%3E%3C/svg%3E"); }
  #selModeBtn { min-height: 30px; }
  .panel-tools { gap: 7px; }
  .mods { gap: 8px; padding: 0 2px; }
  #modHint { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mod-keys { flex-shrink: 0; }
  .mod-k { padding: 1px 7px; border-color: transparent; font-family: inherit; font-size: 11px; cursor: default; }
  .mod-k.on { border-color: transparent; }
  .sel-bar { background: var(--sub-bg); border-color: var(--accent-hover); border-radius: 9px; padding: 8px; gap: 7px; }
  #selCountLbl, #edFxTitle, #edExprTitle, #edActTitle, #edScriptTitle, #edIconToggleBtn { color: var(--text) !important; font-size: 12px !important; }
  .sec-bar { gap: 2px; padding-bottom: 0; }
  .sec-tab { background: transparent; border-color: transparent; border-radius: 7px; padding: 4px 9px; font-size: 12px; }
  .sec-tab.on { background: var(--surface-hover); border-color: transparent; color: var(--text); }
  .grid, .sec-grid { gap: 6px; }
  .grid { padding: 1px; }
  .grid.grouped { gap: 14px; }
  .sec-group { gap: 6px; }
  .sec-hdr { font-size: 12px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  .sec-hdr span:last-child { font-family: inherit; font-weight: 400; opacity: 1; }
  .grid, .view { scrollbar-width: auto; }
  .grid::-webkit-scrollbar, .view::-webkit-scrollbar { display: block; width: 6px; }
  .grid::-webkit-scrollbar-thumb, .view::-webkit-scrollbar-thumb { background: rgba(140,140,140,0.4); border-radius: 6px; }
  .grid-empty { grid-column: 1 / -1; padding: 32px 12px; text-align: center; color: var(--muted); }
  .it { border-color: transparent; border-radius: 9px; box-shadow: none; padding-top: 3px; padding-bottom: 3px; }
  .it:hover { border-color: var(--veil); box-shadow: inset 0 0 0 100px var(--veil); transform: none; }
  .it:active { transform: scale(0.97); }
  .it .ico { border-radius: 6px; box-shadow: none; }
  .it:hover .ico { transform: none; }
  html:not([data-skin]) .app:not(.icon-only) .it .accent-bar, html[data-skin="classic"] .app:not(.icon-only) .it .accent-bar { position: absolute; left: 2px; top: 50%; height: 16px; margin-top: -8px; }
  .it .lbl-row { flex-wrap: wrap; gap: 1px 4px; }
  .it .lbl { flex: 0 1 auto; max-width: 100%; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--btn-lines, 2); white-space: normal; word-break: break-word; line-height: 1.2; }
  .it .badge-pill { border-radius: 4px; padding: 1px 4px; font-family: inherit; font-size: 10px; }
  .it .sub { font-family: inherit; font-size: 11px; }
  .it.has-mods::after { top: 4px; right: 4px; width: 4px; height: 4px; border-radius: 50%; }
  .it.mod-active, .it.sel-on { background: var(--soft); border-color: var(--accent-hover); box-shadow: none; }
  .it.drop-target { background: var(--soft); }
  .it .sel-chk { top: 2px; right: 2px; }
  .settings-bar { background: var(--header-bg); border-radius: 10px; padding: 10px; gap: 9px; box-shadow: var(--pop); }
  .settings-bar .icon-btn { padding: 3px 8px !important; }
  .settings-bar select { font-size: 12px !important; padding: 4px 8px !important; }
  .size-step { width: 28px; padding: 0 !important; }
  .chk-row { min-height: 22px; font-size: 12px; }
  .chk-row input { -webkit-appearance: none; appearance: none; position: relative; flex: none; width: 30px; height: 18px; min-height: 0; border-radius: 9px; background: var(--slider-track); transition: background .14s; }
  .chk-row input::before { content: ""; position: absolute; top: 3px; left: 3px; width: 12px; height: 12px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.35); transition: transform .14s; }
  .chk-row input:checked { background: var(--accent); }
  .chk-row input:checked::before { transform: translateX(12px); }
  .card { border-color: transparent; border-radius: 10px; padding: 11px; gap: 9px; box-shadow: none; }
  .card strong { font-size: 13px; }
  .field-lbl { font-size: 12px; opacity: 1; margin-top: 3px; }
  .lbl-sm { font-size: 12px; }
  .fx-box, .expr-box, .act-box, .script-box, .appear-box, .adv-box { background: var(--sub-bg); border-color: var(--border); border-radius: 9px; padding: 9px; gap: 8px; }
  .fx-item { border-color: transparent; border-radius: 6px; padding: 5px 8px; font-size: 12px; }
  .fx-item .fx-cat { font-family: inherit; font-size: 11px; }
  .qb { min-height: 24px; background: var(--surface); border-color: transparent; border-radius: 6px; padding: 3px 8px; color: var(--text); font-family: inherit; font-size: 11px; }
  .adv-toggle { min-height: 32px; background: var(--surface); border-color: transparent; border-radius: 7px; padding: 6px 10px; font-size: 12px; }
  .btn-preview { min-height: 30px; border-color: transparent; border-radius: 8px; padding: 4px 9px; font-size: 12px; }
  .btn-preview .ico { width: 18px; height: 18px; border-radius: 5px; }
  .style-pills { border: 0; border-radius: 7px; }
  .style-pill { border-radius: 5px; padding: 3px 9px; font-size: 11px; }
  .style-pill.on { background: var(--surface-hover); color: var(--text); }
  .icon-grid { grid-template-columns: repeat(auto-fill, minmax(30px, 1fr)); gap: 4px; max-height: 142px; }
  .icon-opt { height: 30px; background: var(--surface); border-color: transparent; border-radius: 7px; font-size: 10px; }
  .icon-opt.on { background: var(--soft); color: var(--text); }
  .icon-opt svg { width: 16px; height: 16px; }
  .accent-swatches { gap: 6px; padding-left: 3px; }
  .lib-sw { margin: 0 1px; }
  .lbl-sm + .lib-sw { margin-left: 5px; }
  #edAppearBox > .row-between { flex-wrap: wrap; }
  #edIconToggleBtn { white-space: nowrap; }
  .accent-sw, .lib-sw { width: 18px; height: 18px; border-radius: 50%; }
  .accent-sw.on, .lib-sw.on { outline: none; box-shadow: 0 0 0 1px var(--header-bg), 0 0 0 3px var(--text); }
  #viewEditor .card > .row:last-child { position: sticky; bottom: 0; z-index: 2; margin: 0 -11px -11px; padding: 9px 11px 11px; background: var(--header-bg); border-top: 1px solid var(--border); border-radius: 0 0 10px 10px; }
  #edSaveBtn { min-height: 32px; }
  .footer { background: transparent; border: 0; border-radius: 0; padding: 0 2px; gap: 8px; font-size: 11px; }
  #msg { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #cnt { flex-shrink: 0; font-family: inherit !important; }
  .undo-bar, .err-toast { border-radius: 9px; padding: 8px 10px; font-size: 12px; box-shadow: var(--pop); }
  .undo-bar { border-color: var(--border); }
  .ctx { background: var(--surface); border-color: var(--border); border-radius: 10px; padding: 5px; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: var(--pop); }
  .ctx button { border-radius: 6px; padding: 7px 9px; }
  .recent { display: flex; align-items: center; gap: 7px; padding: 0 2px; }
  .recent-lbl { flex: none; font-size: 11px; color: var(--muted); }
  .recent-list { display: flex; flex: 1; gap: 4px; min-width: 0; overflow-x: auto; }
  .rc { display: flex; align-items: center; gap: 5px; flex: none; max-width: 130px; height: 26px; padding: 0 8px 0 4px; background: var(--surface); border: 0; border-radius: 7px; color: var(--text); font-size: 11px; cursor: pointer; }
  .rc:hover { background: var(--surface-hover); }
  .rc .ico { display: grid; place-items: center; flex: none; width: 18px; height: 18px; border-radius: 5px; }
  .rc .ico svg { width: 72%; height: 72%; display: block; }
  .rc span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .app.icon-only .rc { padding: 0 4px; }
  .app.icon-only .rc span { display: none; }
  .it.enter-hit { outline: 1px solid var(--accent-hover); }
  @media (max-width: 290px) { #modHint { display: none; } .mods { justify-content: flex-end; } }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
  .ver-list { display: flex; flex-direction: column; gap: 6px; max-height: 190px; overflow-y: auto; padding-top: 4px; border-top: 1px solid var(--border); }
  .ver-group { display: flex; flex-direction: column; gap: 3px; }
  .ver-group-lbl { font-size: 10px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; padding: 1px 2px; }
  .ver-row { display: flex; align-items: center; gap: 5px; padding: 4px 6px; border-radius: 6px; background: var(--surface); border: 1px solid transparent; }
  .ver-row:hover { border-color: var(--border); background: var(--surface-hover); }
  .ver-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .ver-name { font-size: 11px; font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ver-sub { font-size: 10px; color: var(--muted); font-family: Consolas, monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ver-empty { font-size: 10.5px; color: var(--muted); text-align: center; padding: 6px 0; }
  html[data-skin="launcher"] { --bg:#0e131b !important; --header-bg:#121a26 !important; --surface:rgba(255,255,255,0.055) !important; --surface-hover:rgba(120,175,235,0.15) !important;
    --input-bg:rgba(6,10,16,0.65) !important; --sub-bg:#101722 !important; --border:rgba(255,255,255,0.11) !important; --text:#f1f5fa !important; --muted:#8f9bab !important;
    --accent:#3d7fc4 !important; --accent-hover:#5598d8 !important; --soft:rgba(61,127,196,0.28); }
  html[data-skin="launcher"] body { background: radial-gradient(60% 34% at 18% 0%, rgba(70,170,220,0.28), transparent 70%), radial-gradient(45% 45% at 78% 4%, rgba(75,105,210,0.26), transparent 70%), linear-gradient(180deg,#152238,#0e131b 55%,#0b0e14) !important; }
  html[data-skin="launcher"] .app { position: relative; padding: 10px 56px 10px 10px; background: transparent; }
  html[data-skin="launcher"] .app::after { content:""; position:absolute; right:7px; top:50%; width:42px; height:184px; margin-top:-92px; border:1px solid var(--border); border-radius:16px; background:rgba(12,18,28,0.8); box-shadow:0 8px 24px rgba(0,0,0,0.4); }
  html[data-skin="launcher"] .app .header #navPills, html[data-skin="launcher"] .app.clean.on-panel #navPills { display:flex !important; flex-direction:column; position:absolute; z-index:2; right:11px; top:50%; margin-top:-86px; width:34px; padding:0; gap:4px; background:transparent; border:0; }
  html[data-skin="launcher"] .app .header .nav-pill { flex:none; width:34px; height:34px; padding:0; font-size:0; border-radius:10px; position:relative; }
  html[data-skin="launcher"] .nav-pill::before, html[data-skin="launcher"] #quickAddBtn::before { content:""; position:absolute; top:8px; left:8px; width:18px; height:18px; background:currentColor; -webkit-mask: var(--i) center/contain no-repeat; }
  html[data-skin="launcher"] #navPanelPill { --i: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%2011l8-7%208%207v9h-5v-6H9v6H4z%27/%3E%3C/svg%3E"); }
  html[data-skin="launcher"] #navLibsPill { --i: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M5%204h14v16H5zM8%208h8M8%2012h8M8%2016h5%27/%3E%3C/svg%3E"); }
  html[data-skin="launcher"] #quickAddBtn { --i: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%205v14M5%2012h14%27/%3E%3C/svg%3E"); }
  html[data-skin="launcher"] .app .header .nav-pill.on { background:rgba(120,175,235,0.18); color:#cfe4fa; box-shadow: inset 0 0 0 1px rgba(120,175,235,0.28); }
  html[data-skin="launcher"] .app .header #quickAddBtn, html[data-skin="launcher"] .app .header #settingsBtn { position:absolute !important; z-index:2; right:11px; top:50%; width:34px !important; min-width:34px; height:34px; padding:0 !important; border-radius:10px; }
  html[data-skin="launcher"] .app .header #quickAddBtn { margin-top:8px; font-size:0 !important; background:linear-gradient(120deg,#5aa0dc,#2a5f98) !important; color:#fff !important; }
  html[data-skin="launcher"] .app .header #settingsBtn { margin-top:50px; background:transparent; color:var(--muted); }
  html[data-skin="launcher"] .app .header #settingsBtn:hover { color:#fff; background:var(--surface-hover); }
  html[data-skin="launcher"] .app .header .profile-btn { height:38px; padding:0 12px; font-size:15px; font-weight:800; border:1px solid var(--border); border-radius:12px; }
  html[data-skin="launcher"] .it { border:1px solid var(--border); border-radius:12px; transition: background .12s, border-color .12s; }
  html[data-skin="launcher"] .it:hover { border-color:#3d7fc4; box-shadow:0 0 0 1px rgba(61,127,196,0.35), 0 6px 18px rgba(30,80,140,0.3); }
  html[data-skin="launcher"] .sec-hdr { font-size:13px; font-weight:800; color:var(--text); }
  html[data-skin="launcher"] .icon-btn.primary { background:linear-gradient(120deg,#5aa0dc,#2a5f98); color:#fff; }
  html[data-skin="launcher"] input, html[data-skin="launcher"] select, html[data-skin="launcher"] textarea { border:1px solid var(--border); border-radius:10px; }
  html[data-skin="launcher"] select option { background:#121a26; }
  html[data-skin="launcher"] .settings-bar, html[data-skin="launcher"] .card, html[data-skin="launcher"] .ctx { border:1px solid var(--border); border-radius:14px; }
  html[data-skin="launcher"] .settings-bar, html[data-skin="launcher"] .ctx { background:#121a26 !important; }
  html[data-skin="launcher"] input[type="checkbox"] { accent-color:#3d7fc4; }
  html[data-skin="launcher"] input[type="range"] { accent-color:#7ed04a; }
  html[data-skin="launcher"] .grid, html[data-skin="launcher"] .sec-grid { gap:8px; }
  html[data-skin="launcher"] .app .it { flex-direction:column; align-items:flex-start; justify-content:space-between; text-align:left; gap:8px; min-height:calc(var(--btn-h, 30px) + 46px); padding:10px; border:1px solid var(--border); border-radius:14px; background-image:linear-gradient(160deg,rgba(140,190,240,0.13),rgba(255,255,255,0) 60%) !important; box-shadow:inset 0 1px 0 rgba(255,255,255,0.06); }
  html[data-skin="launcher"] .app .it:hover { border-color:#4a92d4 !important; transform:translateY(-1px); box-shadow:0 0 0 1px rgba(74,146,212,0.4), 0 8px 20px rgba(30,85,150,0.35); }
  html[data-skin="launcher"] .app .it:active { transform:scale(0.97); }
  html[data-skin="launcher"] .app .it .ico { width:calc(var(--btn-ico, 16px) + 14px); height:calc(var(--btn-ico, 16px) + 14px); border-radius:10px; box-shadow:inset 0 0 0 1px rgba(255,255,255,0.14); }
  html[data-skin="launcher"] .app .it .ico svg { width:58%; height:58%; }
  html[data-skin="launcher"] .app .it .txt { flex:none; width:100%; }
  html[data-skin="launcher"] .app .it .lbl { font-weight:800; }
  html[data-skin="launcher"] .app .it .accent-bar { position:absolute; top:12px; right:10px; bottom:auto; left:auto; margin-top:0; width:18px; height:3px; }
  html[data-skin="launcher"] .app .it.sel-on, html[data-skin="launcher"] .app .it.mod-active { border-color:#5aa0dc !important; background-color:rgba(61,127,196,0.28) !important; }
  html[data-skin="launcher"] .app.icon-only .it { align-items:center; justify-content:center; min-height:calc(var(--btn-ico, 16px) + 34px); }
  html[data-skin="launcher"] .app.icon-only .it .accent-bar { top:5px; right:auto; bottom:auto; left:50%; margin-top:0; width:14px; height:3px; margin-left:-7px; border-radius:3px; }
  html[data-skin="amber"] { --bg:#0a0a0a !important; --header-bg:#1c1c1e !important; --surface:#252527 !important; --surface-hover:#323235 !important; --input-bg:#161617 !important; --sub-bg:#1c1c1e !important; --border:#353538 !important; --text:#d6d6d8 !important; --muted:#8a8a8e !important; --accent:#f26c0d !important; --accent-hover:#ff8126 !important; --soft:rgba(242,108,13,0.22); }
  html[data-skin="amber"] .app .header { background:#252527; border-radius:8px; padding:6px; }
  html[data-skin="amber"] .app .header .profile-btn { font-size:13px; background:#1c1c1e; }
  html[data-skin="amber"] .app .header #quickAddBtn { background:#f26c0d !important; color:#fff !important; }
  html[data-skin="amber"] .app .header .nav-pills { background:transparent; padding:0; border-bottom:1px solid var(--border); border-radius:0; }
  html[data-skin="amber"] .app .header .nav-pill.on { background:transparent; box-shadow:inset 0 -2px 0 #f26c0d; border-radius:0; color:#fff; }
  html[data-skin="amber"] .app .view { background:#1c1c1e; border-radius:8px; padding:8px; }
  html[data-skin="amber"] .app .grid, html[data-skin="amber"] .app .sec-grid { gap:8px; }
  html[data-skin="amber"] .app .it { min-height:calc(var(--btn-h, 30px) + 14px); padding:6px 8px 9px; gap:8px; border-radius:6px; }
  html[data-skin="amber"] .app .it:hover { border-color:#f26c0d !important; }
  html[data-skin="amber"] .app .it .ico { width:calc(var(--btn-ico, 16px) + 10px); height:calc(var(--btn-ico, 16px) + 10px); border-radius:5px; }
  html[data-skin="amber"] .app .it .lbl { font-weight:600; }
  html[data-skin="amber"] .app .it .accent-bar { display:none !important; }
  html[data-skin="amber"] .sec-hdr { font-size:14px; color:#e4e4e6; }
  html[data-skin="amber"] .icon-btn.primary { background:#f26c0d; color:#fff; }
  html[data-skin="amber"] .settings-bar, html[data-skin="amber"] .ctx { background:#2c2c2e !important; border-radius:8px; }
  html[data-skin="amber"] input[type="checkbox"], html[data-skin="amber"] input[type="range"] { accent-color:#f26c0d; }
  html[data-skin="timeline"] { --bg:#17131f !important; --header-bg:#201a2c !important; --surface:#261f34 !important; --surface-hover:#332946 !important; --input-bg:#110e18 !important; --sub-bg:#1c1727 !important; --border:#3a304f !important; --text:#f4eefc !important; --muted:#a797c0 !important; --accent:#8f6bff !important; --accent-hover:#a88bff !important; --soft:rgba(143,107,255,0.25); }
  html[data-skin="timeline"] body { background:linear-gradient(165deg,#261c3d,#17131f 45%,#14121b) !important; }
  html[data-skin="timeline"] .app { background:transparent; }
  html[data-skin="timeline"] .app .header .profile-btn { height:36px; font-size:14px; border:1px solid var(--border); }
  html[data-skin="timeline"] .app .header #quickAddBtn { background:linear-gradient(120deg,#ff7a7a,#8f6bff) !important; color:#fff !important; }
  html[data-skin="timeline"] .app .header .nav-pills { background:var(--input-bg); border-radius:10px; }
  html[data-skin="timeline"] .app .header .nav-pill.on { background:var(--surface-hover); color:#fff; box-shadow:inset 0 -2px 0 #ff7a7a; }
  html[data-skin="timeline"] .app .grid, html[data-skin="timeline"] .app .sec-grid { gap:7px; }
  html[data-skin="timeline"] .app .it { min-height:calc(var(--btn-h, 30px) + 10px); padding-left:14px; gap:8px; border:1px solid var(--border); border-left:4px solid #8f6bff; border-radius:4px 10px 10px 4px; }
  html[data-skin="timeline"] .app .it:hover { transform:translateX(2px); background-color:var(--surface-hover); }
  html[data-skin="timeline"] .app .it .accent-bar { position:absolute; left:-4px; top:-1px; right:auto; bottom:-1px; margin-top:0; width:4px; height:auto; border-radius:4px 0 0 4px; }
  html[data-skin="timeline"] .app .it .ico { width:calc(var(--btn-ico, 16px) + 8px); height:calc(var(--btn-ico, 16px) + 8px); border-radius:50%; }
  html[data-skin="timeline"] .app .it .lbl { font-weight:600; }
  html[data-skin="timeline"] .sec-hdr { font-size:13px; color:#cbb9ff; border-bottom:1px solid var(--border); padding-bottom:3px; }
  html[data-skin="timeline"] .icon-btn.primary { background:linear-gradient(120deg,#ff7a7a,#8f6bff); color:#fff; }
  html[data-skin="timeline"] .settings-bar, html[data-skin="timeline"] .ctx { background:#201a2c !important; border-radius:12px; }
  html[data-skin="timeline"] input[type="checkbox"], html[data-skin="timeline"] input[type="range"] { accent-color:#8f6bff; }
  html[data-skin="classic2"] .app .header { background:var(--header-bg); border:1px solid var(--border); border-radius:12px; padding:6px; }
  html[data-skin="classic2"] .app .header .profile-btn { font-weight:700; background:var(--input-bg); }
  html[data-skin="classic2"] .app .header #quickAddBtn { background:var(--accent) !important; color:#fff !important; }
  html[data-skin="classic2"] .app .header .nav-pills { background:var(--input-bg); border-radius:9px; }
  html[data-skin="classic2"] .app .header .nav-pill.on { background:var(--accent); color:#fff; }
  html[data-skin="classic2"] .app .grid, html[data-skin="classic2"] .app .sec-grid { gap:7px; }
  html[data-skin="classic2"] .app .it { min-height:calc(var(--btn-h, 30px) + 12px); gap:8px; padding-left:6px; border:1px solid var(--border); border-radius:10px; box-shadow:inset 0 1px 0 rgba(255,255,255,0.07), 0 2px 0 rgba(0,0,0,0.35); }
  html[data-skin="classic2"] .app .it::before { content:""; position:absolute; left:12px; right:12px; bottom:-1px; height:2px; border-radius:2px; background:var(--accent); transform:scaleX(0); transition:transform .18s; }
  html[data-skin="classic2"] .app .it:hover { border-color:var(--accent) !important; transform:translateY(-1px); }
  html[data-skin="classic2"] .app .it:hover::before { transform:scaleX(1); }
  html[data-skin="classic2"] .app .it:active { transform:translateY(2px); box-shadow:none; }
  html[data-skin="classic2"] .app .it .ico { width:calc(var(--btn-ico, 16px) + 12px); height:calc(var(--btn-ico, 16px) + 12px); border-radius:8px; box-shadow:var(--ico-ring); }
  html[data-skin="classic2"] .app .it .lbl { font-weight:600; }
  html[data-skin="classic2"] .app .it .accent-bar { position:absolute; right:7px; top:7px; bottom:auto; left:auto; margin-top:0; width:5px; height:5px; border-radius:50%; }
  html[data-skin="classic2"] .app .it.has-mods::after { top:auto; bottom:5px; right:7px; }
  html[data-skin="classic2"] .app .sec-hdr { display:flex; align-items:center; gap:8px; color:var(--text); font-size:12px; font-weight:700; }
  html[data-skin="classic2"] .app .sec-hdr::after { content:""; order:1; flex:1; height:1px; background:var(--border); }
  html[data-skin="classic2"] .app .sec-hdr span:last-child { order:2; }
  html[data-skin="classic2"] .app .settings-bar, html[data-skin="classic2"] .app .ctx { border:1px solid var(--border); border-radius:12px; }
  html[data-skin="classic2"] .app .icon-btn.primary { background:var(--accent); color:#fff; }
  html[data-skin="nord"] { --bg:#0b1115 !important; --header-bg:#121c22 !important; --surface:#152028 !important; --surface-hover:#1c2b35 !important; --input-bg:#0d151a !important; --sub-bg:#101920 !important; --border:rgba(125,211,199,0.16) !important; --text:#e8f5f3 !important; --muted:#86a8aa !important; --accent:#2dd4bf !important; --accent-hover:#5eead4 !important; --soft:rgba(45,212,191,0.18); }
  html[data-skin="nord"] body { background:radial-gradient(72% 40% at 14% 0%, rgba(45,212,191,0.16), transparent 66%), radial-gradient(56% 42% at 88% 6%, rgba(56,189,248,0.14), transparent 66%), linear-gradient(180deg,#111d24,#0b1115 54%,#080d11) !important; }
  html[data-skin="nord"] .app { background:transparent; }
  html[data-skin="nord"] .app .header { background:rgba(18,28,34,0.92); border:1px solid var(--border); border-radius:12px; padding:6px; box-shadow:0 8px 24px rgba(0,0,0,0.32), inset 0 1px 0 rgba(255,255,255,0.05); }
  html[data-skin="nord"] .app .header .profile-btn { height:32px; font-weight:700; background:rgba(9,15,19,0.72); border:1px solid var(--border); border-radius:9px; color:#e8f5f3; }
  html[data-skin="nord"] .app .header .profile-btn:hover { border-color:rgba(94,234,212,0.42); background:#132028; }
  html[data-skin="nord"] .app .header #quickAddBtn { background:linear-gradient(135deg,#2dd4bf,#0ea5e9) !important; color:#052026 !important; font-weight:700; border-radius:9px; box-shadow:0 4px 14px rgba(45,212,191,0.28); }
  html[data-skin="nord"] .app .header .nav-pills { background:rgba(8,13,17,0.75); border:1px solid rgba(125,211,199,0.12); border-radius:9px; padding:3px; }
  html[data-skin="nord"] .app .header .nav-pill { border-radius:6px; color:var(--muted); }
  html[data-skin="nord"] .app .header .nav-pill.on { background:linear-gradient(135deg,rgba(45,212,191,0.22),rgba(56,189,248,0.18)); color:#ecfeff; box-shadow:inset 0 0 0 1px rgba(94,234,212,0.38); }
  html[data-skin="nord"] .app .grid, html[data-skin="nord"] .app .sec-grid { gap:7px; }
  html[data-skin="nord"] .app .it { min-height:calc(var(--btn-h, 30px) + 14px); padding:6px 9px 9px; gap:8px; border:1px solid var(--border); border-radius:10px; background-image:linear-gradient(160deg,rgba(94,234,212,0.065),rgba(255,255,255,0) 62%) !important; box-shadow:inset 0 1px 0 rgba(255,255,255,0.055), 0 2px 8px rgba(0,0,0,0.22); transition:transform .14s, border-color .14s, box-shadow .14s; }
  html[data-skin="nord"] .app .it:hover { border-color:#2dd4bf !important; transform:translateY(-1px); box-shadow:0 0 0 1px rgba(45,212,191,0.28), 0 7px 18px rgba(14,165,233,0.18); }
  html[data-skin="nord"] .app .it:active { transform:scale(0.98); }
  html[data-skin="nord"] .app .it.sel-on, html[data-skin="nord"] .app .it.mod-active { border-color:#5eead4 !important; background-color:rgba(45,212,191,0.18) !important; box-shadow:0 0 0 1px rgba(94,234,212,0.34); }
  html[data-skin="nord"] .app .it .ico { width:calc(var(--btn-ico, 16px) + 10px); height:calc(var(--btn-ico, 16px) + 10px); border-radius:8px; box-shadow:inset 0 0 0 1px rgba(255,255,255,0.12); }
  html[data-skin="nord"] .app .it .lbl { font-weight:600; color:#e8f5f3; }
  html[data-skin="nord"] .app .it .accent-bar { position:absolute; top:7px; right:7px; bottom:auto; left:auto; margin-top:0; width:5px; height:5px; border-radius:50%; opacity:0.9; }
  html[data-skin="nord"] .app .it.has-mods::after { top:auto; bottom:5px; right:7px; }
  html[data-skin="nord"] .app.icon-only .it .accent-bar { top:4px; right:4px; bottom:auto; left:auto; margin-top:0; width:4px; height:4px; }
  html[data-skin="nord"] .app .sec-hdr { display:flex; align-items:center; gap:8px; font-size:11px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#7dd3c7; }
  html[data-skin="nord"] .app .sec-hdr::after { content:""; flex:1; height:1px; background:linear-gradient(90deg,rgba(94,234,212,0.32),transparent); }
  html[data-skin="nord"] .app .sx-tile { border:1px solid rgba(45,212,191,0.28); border-radius:10px; background:linear-gradient(135deg,rgba(45,212,191,0.12),rgba(56,189,248,0.08)); color:#dffaf6; }
  html[data-skin="nord"] .app .sx-tile:hover { border-color:#5eead4; background:linear-gradient(135deg,rgba(45,212,191,0.2),rgba(56,189,248,0.15)); }
  html[data-skin="nord"] .icon-btn.primary { background:linear-gradient(135deg,#2dd4bf,#0ea5e9); color:#052026; font-weight:700; }
  html[data-skin="nord"] input, html[data-skin="nord"] select, html[data-skin="nord"] textarea { border:1px solid var(--border); border-radius:9px; }
  html[data-skin="nord"] select option { background:#101920; color:#e8f5f3; }
  html[data-skin="nord"] .settings-bar, html[data-skin="nord"] .ctx, html[data-skin="nord"] .sx-box, html[data-skin="nord"] .card { background:#101920 !important; border:1px solid var(--border); border-radius:12px; }
  html[data-skin="nord"] input[type="checkbox"], html[data-skin="nord"] input[type="range"] { accent-color:#2dd4bf; }
  .sx-pop { position:fixed; inset:0; z-index:50; background:rgba(0,0,0,.55); display:flex; align-items:center; justify-content:center; padding:10px; }
  .sx-pop.hidden { display:none; }
  .sx-box { width:300px; max-height:100%; overflow-y:auto; background:var(--header-bg); border:1px solid var(--border); border-radius:10px; padding:8px; }
  .sx-ease { display:grid; grid-template-columns:repeat(5,1fr); gap:4px; }
  .sx-ease button { height:46px; min-width:0; padding:3px; background:var(--input-bg); border:1px solid var(--border); border-radius:6px; cursor:pointer; color:var(--text); font-size:20px; }
  .sx-ease button:hover, .sx-tile:hover { border-color:var(--accent-hover); }
  .sx-ease svg { width:100%; height:100%; display:block; }
  .sx-hint { margin-top:6px; font-size:11px; color:var(--muted); }
  .sx-tile { display:flex; align-items:center; justify-content:center; gap:6px; min-height:var(--btn-h,30px); background:var(--surface); border:1px solid var(--border); border-radius:8px; color:var(--text); font:600 var(--btn-font,11px) inherit; cursor:pointer; }
  .app.icon-only .sx-tile span { display:none; }
  .sx-box { max-width:100%; }
  .sx-head, .sx-row, .sx-size { display:flex; align-items:center; gap:4px; margin-bottom:6px; }
  .sx-head b { flex:1; } .sx-size { font-size:11px; color:var(--muted); } .sx-size input { flex:1; }
  .sx-ease button { height:auto; aspect-ratio:1; }
  #sxInstant.hidden, #sxPresets.hidden { display:none; }
  #sxEd { width:100%; display:block; margin-bottom:6px; touch-action:none; background:var(--input-bg); border-radius:6px; }
  #sxNum { flex:1; min-width:0; text-align:center; user-select:text; }
  #sxGo { flex:1; }
</style>
</head>
<body>
<div class="sx-pop hidden" id="apPop"><div class="sx-box" style="width:210px">
  <div class="sx-head"><b>Опорная точка</b></div>
  <div id="apGrid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:6px"></div>
  <button type="button" class="icon-btn" id="apCenter" style="width:100%">Слой в центр кадра</button>
</div></div>
<div class="sx-pop hidden" id="sxPop"><div class="sx-box" id="sxBox">
  <div class="sx-head"><b id="sxTitle">Пресеты кривых</b><button type="button" class="icon-btn" id="sxMode">Instant Curve →</button></div>
  <label class="sx-size">Размер <input type="range" id="sxSize" min="180" max="600" step="10" value="300"></label>
  <div id="sxPresets">
    <div class="sx-ease" id="sxEase"></div>
    <div class="sx-hint">+ сохраняет кривую с выделенных ключей. Правый клик: кнопка в панель. Alt+клик: удалить свою.</div>
  </div>
  <div id="sxInstant" class="hidden">
    <svg id="sxEd" viewBox="-6 -56 112 212"></svg>
    <div class="sx-row"><input id="sxNum" spellcheck="false"><button type="button" class="icon-btn" id="sxCopy">Copy</button><button type="button" class="icon-btn" id="sxPaste">Paste</button></div>
    <div class="sx-row"><button type="button" class="icon-btn primary" id="sxGo">Применить кривую</button><button type="button" class="icon-btn" id="sxSave">В пресеты</button></div>
  </div>
</div></div>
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
    <button class="icon-btn" id="settingsBtn" title="Настройки вида и размера" aria-label="Настройки"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 4.5h6M12 4.5h2M2 11.5h2M8 11.5h6"/><circle cx="10" cy="4.5" r="1.9"/><circle cx="6" cy="11.5" r="1.9"/></svg></button>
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
    <div class="row-between">
      <span class="lbl-sm">Тема оформления</span>
      <select id="skinSel" style="width:auto;padding:3px 6px;font-size:10.5px">
        <option value="classic">Классика</option>
        <option value="classic2">Классика v2 (тест)</option>
        <option value="launcher">Лаунчер (тест)</option>
        <option value="amber">Янтарь (тест)</option>
        <option value="timeline">Таймлайн (тест)</option>
        <option value="nord">Север</option>
      </select>
    </div>
    <div style="border-top:1px solid var(--border);padding-top:5px;display:flex;flex-direction:column;gap:4px">
      <div class="row-between">
        <span class="lbl-sm" id="lblBackup">Версии и бэкапы</span>
        <span class="lbl-sm" id="panelVerBadge" style="font-family:Consolas,monospace">${SAER_DISPLAY_VERSION} · #${SAER_HOST_VER}</span>
      </div>
      <div class="row" style="gap:4px">
        <button type="button" class="icon-btn" id="bakNowBtn" style="flex:1;padding:3px 5px;font-size:10.5px">+ Версия</button>
        <button type="button" class="icon-btn" id="verToggleBtn" style="flex:1;padding:3px 5px;font-size:10.5px">История ▾</button>
        <button type="button" class="icon-btn" id="bakRestoreBtn" style="padding:3px 6px;font-size:10.5px">Импорт</button>
        <button type="button" class="icon-btn" id="bakFolderBtn" style="padding:3px 6px;font-size:10.5px">Папка</button>
      </div>
      <div class="row hidden" id="verSaveRow" style="gap:4px">
        <input id="verLabelInput" maxlength="40" placeholder="Имя версии (например: Перед монтажом)" style="flex:1;padding:3px 6px;font-size:10.5px" />
        <button type="button" class="icon-btn primary" id="verSaveConfirmBtn" style="padding:3px 8px;font-size:10.5px">OK</button>
      </div>
      <div class="ver-list hidden" id="verList"></div>
    </div>
  </div>

  <!-- VIEW 1: PANEL -->
  <div class="view" id="viewPanel">
    
    <div class="panel-tools" id="panelTools">
      <div class="row">
        <input id="q" placeholder="Поиск кнопок..." style="flex:1;min-width:0" />
        <button type="button" class="icon-btn" id="selModeBtn" title="Выделить несколько кнопок и кинуть в другую библиотеку">Выбрать</button>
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
      <div class="recent hidden" id="recentRow">
        <span class="recent-lbl" id="recentLbl">Недавние</span>
        <div class="recent-list" id="recentList"></div>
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
        <button type="button" class="icon-btn" id="sxFxBtn" style="width:100%">Взять эффект с настройками</button>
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
        <div class="row mod-row"><input id="edShiftLbl" /><textarea id="edShift" rows="1"></textarea></div>
        <div class="row mod-row"><input id="edAltLbl" /><textarea id="edAlt" rows="1"></textarea></div>
        <div class="row mod-row"><input id="edCtrlLbl" /><textarea id="edCtrl" rows="1"></textarea></div>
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
<div class="undo-bar" id="undoBar" role="status"><span id="undoTxt"></span><button type="button" class="icon-btn primary" id="undoBtn"></button></div>
<div class="ctx" id="ctx"></div>
<input type="file" id="saerFileInput" accept=".saer,.json" style="display:none" />

<script>
(function(){
  var DEFAULT_PROFILES = ${serializedProfiles};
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
    ['bookmark', 'Маркер', 'Bookmark'],
    ['music', 'Музыка', 'Music'],
    ['mic', 'Микрофон', 'Mic'],
    ['volume', 'Звук', 'Volume'],
    ['play', 'Старт', 'Play'],
    ['pause', 'Пауза', 'Pause'],
    ['clock', 'Время', 'Clock'],
    ['key', 'Ключ', 'Key'],
    ['plus', 'Плюс', 'Plus'],
    ['check', 'Галочка', 'Check'],
    ['trash', 'Корзина', 'Trash'],
    ['download', 'Скачать', 'Download'],
    ['upload', 'Загрузить', 'Upload'],
    ['search', 'Поиск', 'Search'],
    ['link', 'Связь', 'Link'],
    ['drop', 'Капля', 'Drop'],
    ['circle', 'Круг', 'Circle'],
    ['triangle', 'Треугольник', 'Triangle'],
    ['globe', 'Глобус', 'Globe'],
    ['cloud', 'Облако', 'Cloud'],
    ['moon', 'Луна', 'Moon'],
    ['gift', 'Подарок', 'Gift'],
    ['user', 'Человек', 'User'],
    ['chat', 'Диалог', 'Chat'],
    ['arrow', 'Стрелка', 'Arrow'],
    ['mouse', 'Курсор', 'Mouse']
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
      case 'music': return svgWrap('<path d="M6 12V4l7-1.5v8M6 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM13 10.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"/>');
      case 'mic': return svgWrap('<path d="M6 3.5a2 2 0 0 1 4 0V8a2 2 0 0 1-4 0zM3.5 8a4.5 4.5 0 0 0 9 0M8 12.5V14.5"/>');
      case 'volume': return svgWrap('<path d="M2.5 6h2.5l3-3v10l-3-3H2.5zM10.5 5.5a3.5 3.5 0 0 1 0 5"/>');
      case 'play': return svgWrap('<path d="M5 3l8 5-8 5z"/>');
      case 'pause': return svgWrap('<path d="M5 3v10M11 3v10"/>');
      case 'clock': return svgWrap('<path d="M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0zM8 4.5V8l2.5 1.5"/>');
      case 'key': return svgWrap('<path d="M8 2l5 6-5 6-5-6z"/>');
      case 'plus': return svgWrap('<path d="M8 3v10M3 8h10"/>');
      case 'check': return svgWrap('<path d="M3 8.5l3.5 3.5L13 4.5"/>');
      case 'trash': return svgWrap('<path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.5 9h6l.5-9"/>');
      case 'download': return svgWrap('<path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M3 13.5h10"/>');
      case 'upload': return svgWrap('<path d="M8 10.5v-8M4.5 6L8 2.5 11.5 6M3 13.5h10"/>');
      case 'search': return svgWrap('<path d="M11 7A4 4 0 1 1 3 7a4 4 0 0 1 8 0zM10 10l3.5 3.5"/>');
      case 'link': return svgWrap('<path d="M6.5 9.5l3-3M7 4.5l1.5-1.500a2.800 2.800 0 0 1 4 4L11 8.500M9 11.500L7.500 13a2.800 2.800 0 0 1-4-4L5 7.500"/>');
      case 'drop': return svgWrap('<path d="M8 2s4.5 5 4.500 7.500a4.500 4.500 0 0 1-9 0C3.500 7 8 2 8 2z"/>');
      case 'circle': return svgWrap('<path d="M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0z"/>');
      case 'triangle': return svgWrap('<path d="M8 2.500L14 13H2z"/>');
      case 'globe': return svgWrap('<path d="M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0zM2 8h12M8 2c2.500 3 2.500 9 0 12M8 2c-2.500 3-2.500 9 0 12"/>');
      case 'cloud': return svgWrap('<path d="M4.500 12.500a3 3 0 0 1 0-6 4 4 0 0 1 7.500 1 2.500 2.500 0 0 1 0 5z"/>');
      case 'moon': return svgWrap('<path d="M13 9.500A5.500 5.500 0 0 1 6.500 3a5.500 5.500 0 1 0 6.500 6.500z"/>');
      case 'gift': return svgWrap('<path d="M2.500 6h11v2.500h-11zM3.500 8.500v5h9v-5M8 6v7.500M8 6C4 6 4.500 1.500 8 6c3.500-4.500 4-0 0 0"/>');
      case 'user': return svgWrap('<path d="M10.500 5a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM3 14c0-6 10-6 10 0"/>');
      case 'chat': return svgWrap('<path d="M2.500 3h11v8H7l-3.500 2.500V11h-1z"/>');
      case 'arrow': return svgWrap('<path d="M2.500 8h11M9.500 4l4 4-4 4"/>');
      case 'mouse': return svgWrap('<path d="M4 2.500l8.500 6-4 .500 2 4-2 1-2-4-2.500 2.500z"/>');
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
    if (vl.indexOf('splittext') === 0 || vl.indexOf('split') === 0) return { svg: svgWrap('<path d="M3 3h10M3 8h10M3 13h10"/><path d="M6 1.5v13"/>'), color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' };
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
    ['nulFit', '3D Camera Null под слой', '3D Camera Null Fitted to Layer'],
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
    ['anchorTopLeft', 'Якорь: верх-слева', 'Anchor: Top Left'],
    ['anchorTop', 'Якорь: верх', 'Anchor: Top'],
    ['anchorTopRight', 'Якорь: верх-справа', 'Anchor: Top Right'],
    ['anchorLeft', 'Якорь: слева', 'Anchor: Left'],
    ['anchorMid', 'Якорь: центр', 'Anchor: Center'],
    ['anchorRight', 'Якорь: справа', 'Anchor: Right'],
    ['anchorBottomLeft', 'Якорь: низ-слева', 'Anchor: Bottom Left'],
    ['anchorDown', 'Якорь: низ', 'Anchor: Bottom'],
    ['anchorBottomRight', 'Якорь: низ-справа', 'Anchor: Bottom Right'],
    ['splitLines', 'Разбить текст по строкам', 'Split Text by Lines'],
    ['splitWords', 'Разбить текст по словам', 'Split Text by Words'],
    ['splitLetters', 'Разбить текст по буквам', 'Split Text by Letters'],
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
    'm-nul': { name: 'Parent Null', desc: '3D Null at comp center & duration · Shift: selection center · Alt: camera orbit · Ctrl: 3D Camera Null (copies previous Null position & chains camera)', shift: 'Selection Null', alt: 'Camera Orbit Null', ctrl: 'Camera Null Chain' },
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

  var SAER_VERSION = '${SAER_VERSION}';
  var SAER_CHANNEL = '${SAER_CHANNEL}';
  var SAER_HOST_VER = ${SAER_HOST_VER};
  var SAER_DISPLAY_VERSION = '${SAER_DISPLAY_VERSION}';
  var STATE_KEY = 'saer_panel_v4_state';
  var SNAPSHOT_INTERVAL_MS = 15 * 60 * 1000;
  var AUTO_KEEP_MAX = 12;
  var RELEASE_KEEP_MAX = 15;

  var saerStorage = (function() {
    var fsApi = (window.cep && window.cep.fs) ? window.cep.fs : null;
    var enc = (window.cep && window.cep.encoding && window.cep.encoding.UTF8) ? window.cep.encoding.UTF8 : 'UTF8';
    var baseDir = '';
    var legacyBackupDir = '';
    var versionsDir = '';
    var tierDirs = { pinned: '', release: '', auto: '' };
    var statePath = '';
    var bakPath = '';
    var tmpPath = '';
    var recentPath = '';
    var recentTmpPath = '';
    var saveTimer = null;
    var pendingStateJson = '';
    var lastSnapshotAt = 0;

    function normPath(p) {
      var s = String(p || '');
      if (s.indexOf('file:///') === 0) s = decodeURIComponent(s.slice(8));
      else if (s.indexOf('file://') === 0) s = decodeURIComponent(s.slice(7));
      return s.replace(/\\\\/g, '/').replace(/\\/+$/, '');
    }

    function initPaths() {
      if (!fsApi || !window.__adobe_cep__ || typeof window.__adobe_cep__.getSystemPath !== 'function') return false;
      try {
        var ud = normPath(window.__adobe_cep__.getSystemPath('userData'));
        if (!ud) return false;
        baseDir = ud + '/Saer_Panel';
        legacyBackupDir = baseDir + '/backups';
        versionsDir = baseDir + '/versions';
        tierDirs = {
          pinned: versionsDir + '/pinned',
          release: versionsDir + '/releases',
          auto: versionsDir + '/auto'
        };
        statePath = baseDir + '/state.json';
        bakPath = baseDir + '/state.bak.json';
        tmpPath = baseDir + '/state.tmp';
        recentPath = baseDir + '/recent.json';
        recentTmpPath = baseDir + '/recent.tmp';
        return true;
      } catch (e) { return false; }
    }

    var diskReady = initPaths();

    function ensureDirs() {
      if (!diskReady) return false;
      try { fsApi.makedir(baseDir); } catch (e1) {}
      try { fsApi.makedir(legacyBackupDir); } catch (e2) {}
      try { fsApi.makedir(versionsDir); } catch (e3) {}
      try { fsApi.makedir(tierDirs.pinned); } catch (e4) {}
      try { fsApi.makedir(tierDirs.release); } catch (e5) {}
      try { fsApi.makedir(tierDirs.auto); } catch (e6) {}
      return true;
    }

    function readRaw(path) {
      if (!diskReady || !path) return null;
      try {
        var r = fsApi.readFile(path, enc);
        if (r && r.err === 0 && typeof r.data === 'string' && r.data.length > 0) return r.data;
      } catch (e) {}
      return null;
    }

    function parseValidStateObj(obj) {
      if (!obj || typeof obj !== 'object') return null;
      if (!Array.isArray(obj.profiles) || !obj.profiles.length) return null;
      for (var i = 0; i < obj.profiles.length; i++) {
        if (!obj.profiles[i] || !Array.isArray(obj.profiles[i].items)) return null;
      }
      return obj;
    }

    function parseValidState(raw) {
      if (!raw || typeof raw !== 'string') return null;
      try {
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        if (parsed.state && parseValidStateObj(parsed.state)) return parsed.state;
        return parseValidStateObj(parsed);
      } catch (e) { return null; }
    }

    function countState(st) {
      var libs = (st && Array.isArray(st.profiles)) ? st.profiles.length : 0;
      var btns = 0;
      if (st && Array.isArray(st.profiles)) {
        for (var i = 0; i < st.profiles.length; i++) {
          if (st.profiles[i] && Array.isArray(st.profiles[i].items)) btns += st.profiles[i].items.length;
        }
      }
      return { libs: libs, btns: btns };
    }

    function parseVersionRecord(raw, tier, fileName, fullPath) {
      if (!raw || typeof raw !== 'string') return null;
      try {
        var parsed = JSON.parse(raw);
        var st = null;
        var isWrapped = !!(parsed && parsed.state && parseValidStateObj(parsed.state));
        st = isWrapped ? parsed.state : parseValidStateObj(parsed);
        if (!st) return null;
        var cnt = countState(st);
        return {
          tier: isWrapped && parsed.tier ? parsed.tier : tier,
          fileName: fileName || '',
          path: fullPath || '',
          label: isWrapped && parsed.label ? String(parsed.label) : '',
          panelVersion: (isWrapped && parsed.panelVersion) ? String(parsed.panelVersion) : String(st.panelVersion || 'legacy'),
          hostVer: (isWrapped && parsed.hostVer) ? Number(parsed.hostVer) : Number(st.hostVer || 0),
          savedAt: (isWrapped && parsed.savedAt) ? String(parsed.savedAt) : '',
          libCount: (isWrapped && typeof parsed.libCount === 'number') ? parsed.libCount : cnt.libs,
          btnCount: (isWrapped && typeof parsed.btnCount === 'number') ? parsed.btnCount : cnt.btns,
          state: st,
          recentRuns: (isWrapped && Array.isArray(parsed.recentRuns)) ? parsed.recentRuns : null
        };
      } catch (e) { return null; }
    }

    function writeAtomic(target, tmp, data, prevBakTarget) {
      if (!diskReady || !ensureDirs()) return false;
      try {
        var w = fsApi.writeFile(tmp, data, enc);
        if (!w || w.err !== 0) return false;
        var verify = fsApi.readFile(tmp, enc);
        if (!verify || verify.err !== 0 || verify.data.length !== data.length) return false;
        if (prevBakTarget) {
          var prevRaw = readRaw(target);
          if (prevRaw && parseValidState(prevRaw)) {
            try { fsApi.writeFile(prevBakTarget, prevRaw, enc); } catch (be) {}
          }
        }
        try { fsApi.deleteFile(target); } catch (de) {}
        var rn = fsApi.rename(tmp, target);
        if (rn && rn.err === 0) return true;
        var fw = fsApi.writeFile(target, data, enc);
        try { fsApi.deleteFile(tmp); } catch (ce) {}
        return !!(fw && fw.err === 0);
      } catch (e) { return false; }
    }

    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function stampNow() {
      var d = new Date();
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
        '_' + pad2(d.getHours()) + '-' + pad2(d.getMinutes()) + '-' + pad2(d.getSeconds());
    }
    function safeSlug(s) {
      return String(s || '').replace(/[^a-zA-Z0-9_\\u0400-\\u04FF-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
    }

    function preserveCorrupt(raw) {
      if (!diskReady || !raw) return;
      try {
        ensureDirs();
        fsApi.writeFile(baseDir + '/state.corrupt_' + stampNow() + '.json', raw, enc);
      } catch (e) {}
    }

    function listJsonInDir(dirPath) {
      if (!diskReady || !ensureDirs() || !dirPath) return [];
      try {
        var rd = fsApi.readdir(dirPath);
        if (!rd || rd.err !== 0 || !Array.isArray(rd.data)) return [];
        return rd.data.filter(function(name) { return /\\.json$/i.test(name); }).sort();
      } catch (e) { return []; }
    }

    function saveVersion(stateObj, opts) {
      opts = opts || {};
      var tier = opts.tier || 'auto';
      if (!tierDirs[tier]) tier = 'auto';
      var force = !!opts.force;
      var now = Date.now();
      if (tier === 'auto' && !force && lastSnapshotAt > 0 && (now - lastSnapshotAt) < SNAPSHOT_INTERVAL_MS) return null;
      var valid = parseValidStateObj(stateObj);
      if (!diskReady || !valid || !ensureDirs()) return null;
      try {
        var cnt = countState(valid);
        var verTag = String(opts.panelVersion || valid.panelVersion || SAER_VERSION).replace(/[^a-zA-Z0-9.-]/g, '');
        var label = String(opts.label || '').trim();
        var slug = label ? ('_' + safeSlug(label)) : '';
        var fileName = 'v' + verTag + '_' + stampNow() + slug + '.json';
        var fullPath = tierDirs[tier] + '/' + fileName;
        var record = {
          format: 'saer-panel-version',
          fullBackup: true,
          tier: tier,
          label: label,
          panelVersion: verTag,
          hostVer: Number(opts.hostVer || valid.hostVer || SAER_HOST_VER),
          savedAt: new Date(now).toISOString(),
          libCount: cnt.libs,
          btnCount: cnt.btns,
          state: valid,
          recentRuns: Array.isArray(opts.recentRuns) ? opts.recentRuns : undefined
        };
        var res = fsApi.writeFile(fullPath, JSON.stringify(record, null, 2), enc);
        if (!res || res.err !== 0) return null;
        if (tier === 'auto') {
          lastSnapshotAt = now;
          var autos = listJsonInDir(tierDirs.auto);
          while (autos.length > AUTO_KEEP_MAX) {
            var oldAuto = autos.shift();
            try { fsApi.deleteFile(tierDirs.auto + '/' + oldAuto); } catch (de1) {}
          }
        } else if (tier === 'release') {
          var rels = listJsonInDir(tierDirs.release);
          while (rels.length > RELEASE_KEEP_MAX) {
            var oldRel = rels.shift();
            try { fsApi.deleteFile(tierDirs.release + '/' + oldRel); } catch (de2) {}
          }
        }
        return { tier: tier, fileName: fileName, path: fullPath, label: label, panelVersion: verTag, savedAt: record.savedAt };
      } catch (e) { return null; }
    }

    function writeSnapshot(json, force) {
      var st = parseValidState(json);
      if (!st) return false;
      return !!saveVersion(st, { tier: 'auto', force: !!force });
    }

    function listVersions() {
      var out = { pinned: [], release: [], auto: [] };
      if (!diskReady || !ensureDirs()) return out;
      ['pinned', 'release', 'auto'].forEach(function(tier) {
        var names = listJsonInDir(tierDirs[tier]).reverse();
        names.forEach(function(nm) {
          var p = tierDirs[tier] + '/' + nm;
          var rec = parseVersionRecord(readRaw(p), tier, nm, p);
          if (rec) out[tier].push(rec);
        });
      });
      var legacy = listJsonInDir(legacyBackupDir).reverse();
      legacy.forEach(function(nm) {
        if (!/^state_.*\\.json$/.test(nm)) return;
        var lp = legacyBackupDir + '/' + nm;
        var lrec = parseVersionRecord(readRaw(lp), 'auto', nm, lp);
        if (lrec) out.auto.push(lrec);
      });
      return out;
    }

    function deleteVersion(fullPath) {
      if (!diskReady || !fullPath) return false;
      if (fullPath.indexOf(versionsDir + '/') !== 0 && fullPath.indexOf(legacyBackupDir + '/') !== 0) return false;
      try {
        var r = fsApi.deleteFile(fullPath);
        return !!(r && r.err === 0);
      } catch (e) { return false; }
    }

    function loadState() {
      var primaryRaw = readRaw(statePath);
      var parsed = parseValidState(primaryRaw);
      if (parsed) return { state: parsed, source: 'disk' };
      if (primaryRaw) preserveCorrupt(primaryRaw);

      var bakRaw = readRaw(bakPath);
      parsed = parseValidState(bakRaw);
      if (parsed) return { state: parsed, source: 'bak' };

      var tiers = ['auto', 'release', 'pinned'];
      for (var t = 0; t < tiers.length; t++) {
        var names = listJsonInDir(tierDirs[tiers[t]]);
        for (var i = names.length - 1; i >= 0; i--) {
          parsed = parseValidState(readRaw(tierDirs[tiers[t]] + '/' + names[i]));
          if (parsed) return { state: parsed, source: 'snapshot' };
        }
      }

      var leg = listJsonInDir(legacyBackupDir);
      for (var li = leg.length - 1; li >= 0; li--) {
        parsed = parseValidState(readRaw(legacyBackupDir + '/' + leg[li]));
        if (parsed) return { state: parsed, source: 'snapshot' };
      }

      try {
        var lsRaw = localStorage.getItem(STATE_KEY);
        parsed = parseValidState(lsRaw);
        if (parsed) return { state: parsed, source: diskReady ? 'migrated' : 'local' };
      } catch (le) {}

      return { state: null, source: 'default' };
    }

    function flushState(jsonOverride) {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      var json = jsonOverride || pendingStateJson;
      pendingStateJson = '';
      var st = parseValidState(json);
      if (!st) return false;
      try { localStorage.setItem(STATE_KEY, json); } catch (le) {}
      if (!diskReady) return false;
      var ok = writeAtomic(statePath, tmpPath, json, bakPath);
      if (ok) saveVersion(st, { tier: 'auto', force: false });
      return ok;
    }

    function scheduleSave(stateObj, immediate) {
      var json = '';
      try {
        stateObj.panelVersion = SAER_VERSION;
        stateObj.hostVer = SAER_HOST_VER;
        json = JSON.stringify(stateObj);
      } catch (e) { return false; }
      if (!parseValidState(json)) return false;
      try { localStorage.setItem(STATE_KEY, json); } catch (le) {}
      pendingStateJson = json;
      if (!diskReady) return true;
      if (immediate) return flushState(json);
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function() { flushState(); }, 250);
      return true;
    }

    function loadRecent(fallbackKey) {
      var raw = readRaw(recentPath);
      if (raw) {
        try {
          var arr = JSON.parse(raw);
          if (Array.isArray(arr)) return arr;
        } catch (e) {}
      }
      try {
        var ls = JSON.parse(localStorage.getItem(fallbackKey));
        if (Array.isArray(ls)) return ls;
      } catch (e2) {}
      return [];
    }

    function saveRecent(arr, fallbackKey) {
      var json = '[]';
      try { json = JSON.stringify(arr); } catch (e) { return; }
      try { localStorage.setItem(fallbackKey, json); } catch (le) {}
      if (diskReady) writeAtomic(recentPath, recentTmpPath, json, null);
    }

    return {
      isDiskReady: function() { return diskReady; },
      getDir: function() { return baseDir; },
      loadState: loadState,
      scheduleSave: scheduleSave,
      flushState: flushState,
      saveVersion: saveVersion,
      writeSnapshot: writeSnapshot,
      listVersions: listVersions,
      deleteVersion: deleteVersion,
      parseValidState: parseValidState,
      loadRecent: loadRecent,
      saveRecent: saveRecent
    };
  })();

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
  var loadedInfo = saerStorage.loadState();
  var bootNotice = '';
  if (loadedInfo.state) {
    state = loadedInfo.state;
    var prevPanelVer = String(state.panelVersion || 'legacy');
    if (prevPanelVer !== SAER_VERSION && saerStorage.isDiskReady()) {
      try {
        saerStorage.saveVersion(state, {
          tier: 'release',
          panelVersion: prevPanelVer === 'legacy' ? 'pre-' + SAER_VERSION : prevPanelVer,
          hostVer: Number(state.hostVer || 0),
          label: prevPanelVer === 'legacy' ? 'До ' + SAER_DISPLAY_VERSION : 'Обновление с v' + prevPanelVer,
          force: true
        });
      } catch (eRelSnap) {}
    }
    state.panelVersion = SAER_VERSION;
    state.hostVer = SAER_HOST_VER;
    if (loadedInfo.source === 'bak' || loadedInfo.source === 'snapshot') {
      bootNotice = 'recovered';
      saerStorage.scheduleSave(state, true);
    } else if (loadedInfo.source === 'migrated' || prevPanelVer !== SAER_VERSION) {
      saerStorage.scheduleSave(state, true);
      if (loadedInfo.source === 'migrated') {
        try { saerStorage.writeSnapshot(JSON.stringify(state), true); } catch (eMigSnap) {}
      }
    }
  } else {
    state.panelVersion = SAER_VERSION;
    state.hostVer = SAER_HOST_VER;
    if (saerStorage.isDiskReady()) {
      saerStorage.scheduleSave(state, true);
    }
  }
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
    BOUNCE: '// Saer Bounce\\namp = 0.05;\\nfreq = 3.0;\\ndecay = 5.0;\\nn = 0;\\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }',
    TASTY: '// Saer TASTY Bounce\\namp = 0.09;\\nfreq = 2.5;\\ndecay = 4.0;\\nn = 0;\\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }',
    BOUNCE_SOFT: '// Saer Soft Bounce\\namp = 0.03;\\nfreq = 2.0;\\ndecay = 6.0;\\nn = 0;\\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\\nif (n > 0) {\\n  t = time - key(n).time;\\n  if (t > 0 && t < 10) {\\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\\n  } else { value; }\\n} else { value; }'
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
            it10.description = '3D Null строго по центру и длительности компа · Shift: центр слоёв · Alt: орбита камеры · Ctrl: подогнать под слой';
            it10.modifiers = it10.modifiers || {};
            if (!it10.modifiers.shift) it10.modifiers.shift = { label: 'Null по слоям', value: 'nulSel' };
            if (!it10.modifiers.alt) it10.modifiers.alt = { label: 'Null камеры', value: 'nulCam' };
            it10.modifiers.ctrl = { label: 'Подогнать под слой', value: 'nulFit' };
          }
        });
      });
      state.v10Orbit = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e7) {}
    }
    if (!state.v12Tools) {
      var v12Ids = ['m-anchor-tl','m-anchor-t','m-anchor-tr','m-anchor-l','m-anchor-r','m-anchor-bl','m-anchor-b','m-anchor-br','m-split-lines','m-split-words','m-split-letters'];
      var v12Defs = [
        ['m-anchor-tl', 'Якорь ↖', 'act', 'anchorTopLeft'], ['m-anchor-t', 'Якорь ↑', 'act', 'anchorTop'], ['m-anchor-tr', 'Якорь ↗', 'act', 'anchorTopRight'],
        ['m-anchor-l', 'Якорь ←', 'act', 'anchorLeft'], ['m-anchor-r', 'Якорь →', 'act', 'anchorRight'], ['m-anchor-bl', 'Якорь ↙', 'act', 'anchorBottomLeft'],
        ['m-anchor-b', 'Якорь ↓', 'act', 'anchorDown'], ['m-anchor-br', 'Якорь ↘', 'act', 'anchorBottomRight'],
        ['m-split-lines', 'Текст: строки', 'act', 'splitLines'], ['m-split-words', 'Текст: слова', 'act', 'splitWords'], ['m-split-letters', 'Текст: буквы', 'act', 'splitLetters']
      ];
      state.profiles.forEach(function(pr12) {
        if (!Array.isArray(pr12.items)) return;
        var have12 = {}; pr12.items.forEach(function(it12) { have12[it12.id] = true; });
        v12Defs.forEach(function(d12) {
          if (!have12[d12[0]]) pr12.items.push({ id: d12[0], name: d12[1], type: d12[2], value: d12[3], description: d12[1] });
        });
      });
      state.v12Tools = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e12) {}
    }
    if (!state.v13NullCtrl) {
      state.profiles.forEach(function(pr13) {
        if (!Array.isArray(pr13.items)) return;
        pr13.items.forEach(function(it13) {
          if (it13.id === 'm-nul') {
            it13.description = '3D Null под выбранный слой · Shift: центр слоёв · Alt: орбита камеры · Ctrl: подогнать под слой';
            it13.modifiers = it13.modifiers || {};
            it13.modifiers.ctrl = { label: 'Подогнать под слой', value: 'nulFit' };
          }
        });
      });
      state.v13NullCtrl = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e13) {}
    }
    if (!state.v14NullFit) {
      state.profiles.forEach(function(pr14) {
        if (!Array.isArray(pr14.items)) return;
        pr14.items.forEach(function(it14) {
          if (it14.id === 'm-nul') {
            it14.description = '3D Null под выбранный слой · Shift: центр слоёв · Alt: орбита камеры · Ctrl: подогнать под слой';
            it14.modifiers = it14.modifiers || {};
            it14.modifiers.ctrl = { label: 'Подогнать под слой', value: 'nulFit' };
          }
        });
      });
      state.v14NullFit = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e14) {}
    }
    if (!state.v15CamNullFit) {
      state.profiles.forEach(function(pr15) {
        if (!Array.isArray(pr15.items)) return;
        pr15.items.forEach(function(it15) {
          if (it15.id === 'm-nul') {
            it15.description = '3D Null строго по центру и длительности компа · Shift: центр слоёв · Alt: орбита камеры · Ctrl: 3D Camera Null под слой';
            it15.modifiers = it15.modifiers || {};
            if (!it15.modifiers.shift) it15.modifiers.shift = { label: 'Null по слоям', value: 'nulSel' };
            if (!it15.modifiers.alt) it15.modifiers.alt = { label: 'Null камеры', value: 'nulCam' };
            it15.modifiers.ctrl = { label: 'Камера-Null по слою', value: 'nulFit' };
          }
        });
      });
      state.v15CamNullFit = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e15) {}
    }
    if (!state.v16CamNullChain) {
      state.profiles.forEach(function(pr16) {
        if (!Array.isArray(pr16.items)) return;
        pr16.items.forEach(function(it16) {
          if (it16.id === 'm-nul') {
            it16.description = '3D Null по центру компа · Shift: центр слоёв · Alt: орбита камеры · Ctrl: Camera Null (копирует Position прошлого Null и привязывает)';
            it16.modifiers = it16.modifiers || {};
            it16.modifiers.ctrl = { label: 'Camera Null + прошлый Pos', value: 'nulFit' };
          }
        });
      });
      state.v16CamNullChain = true;
      try { localStorage.setItem('saer_panel_v4_state', JSON.stringify(state)); } catch (e16) {}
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

  function saveState(immediate) {
    saerStorage.scheduleSave(state, !!immediate);
  }

  window.addEventListener('beforeunload', function() { saerStorage.flushState(); });
  window.addEventListener('pagehide', function() { saerStorage.flushState(); });
  document.addEventListener('visibilitychange', function() {
    if (document.hidden) saerStorage.flushState();
  });

  function clampByte(n) { return Math.max(0, Math.min(255, Math.round(n))); }
  function rgbStr(r, g, b) { return 'rgb(' + clampByte(r) + ',' + clampByte(g) + ',' + clampByte(b) + ')'; }

  function syncAeHostTheme() {
    var docStyle = document.documentElement.style;
    if (state.themeMode === 'dark' || !window.__adobe_cep__ || !window.__adobe_cep__.getHostEnvironment) {
      docStyle.setProperty('--bg', '#1b1c1e');
      docStyle.setProperty('--header-bg', '#232427');
      docStyle.setProperty('--surface', '#2c2d31');
      docStyle.setProperty('--surface-hover', '#3a3b40');
      docStyle.setProperty('--input-bg', '#131416');
      docStyle.setProperty('--sub-bg', '#1b1c1e');
      docStyle.setProperty('--border', 'rgba(255,255,255,0.08)');
      docStyle.setProperty('--text', '#ececee');
      docStyle.setProperty('--muted', '#a2a3a8');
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
          docStyle.setProperty('--text', '#ececee');
          docStyle.setProperty('--muted', '#a8a8a8');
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
    var h = Math.round(38 * sc);
    var fontPx = Math.max(10, Math.round(12 * (0.35 + 0.65 * sc)));
    var icoPx = Math.max(14, Math.round((state.iconOnly ? 24 : 20) * sc));
    var padX = state.iconOnly ? Math.max(3, Math.round(5 * sc)) : Math.max(4, Math.round(7 * sc));
    var gapPx = state.iconOnly ? 0 : Math.max(3, Math.round(5 * sc));
    var rootStyle = $('root').style;
    rootStyle.setProperty('--btn-w', w + 'px');
    rootStyle.setProperty('--btn-h', h + 'px');
    rootStyle.setProperty('--btn-lines', sc < 0.9 ? 1 : 2);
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
    if ($('selModeBtn')) $('selModeBtn').textContent = t('Выбрать', 'Pick');
    if ($('selAllBtn')) $('selAllBtn').textContent = t('Все', 'All');
    if ($('selNoneBtn')) $('selNoneBtn').textContent = t('Снять', 'Clear');
    if ($('selCopyBtn')) $('selCopyBtn').textContent = t('Копировать →', 'Copy →');
    if ($('selMoveBtn')) $('selMoveBtn').textContent = t('Перенести →', 'Move →');
    if ($('selNewLibInput')) $('selNewLibInput').placeholder = t('Имя новой библиотеки...', 'New library name...');
    $('modHint').textContent = t('Удерживай для доп. действия', 'Hold for alternate action');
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
    MOD_KEYS.forEach(function(mk) { $(mk[1] + 'Lbl').placeholder = t('Подпись ', 'Label ') + mk[2]; });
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
    if ($('lblBackup')) $('lblBackup').textContent = t('Версии и бэкапы', 'Versions & Backups');
    if ($('bakNowBtn')) $('bakNowBtn').textContent = t('+ Версия', '+ Version');
    if ($('verToggleBtn')) $('verToggleBtn').textContent = verListOpen ? t('История ▴', 'History ▴') : t('История ▾', 'History ▾');
    if ($('bakRestoreBtn')) $('bakRestoreBtn').textContent = t('Импорт', 'Import');
    if ($('bakFolderBtn')) $('bakFolderBtn').textContent = t('Папка', 'Folder');
    if ($('verLabelInput')) $('verLabelInput').placeholder = t('Имя версии (например: Перед монтажом)', 'Version name (optional)');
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
    saveState(true);
    syncAeHostTheme();
  });

  var verListOpen = false;
  var verSaveOpen = false;

  function fmtVerDate(iso, fileName) {
    if (iso) {
      var d = new Date(iso);
      if (!isNaN(d.getTime())) {
        var p = function(n) { return (n < 10 ? '0' : '') + n; };
        return p(d.getDate()) + '.' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
      }
    }
    var m = /(\\d{4})-(\\d{2})-(\\d{2})_(\\d{2})-(\\d{2})/.exec(fileName || '');
    return m ? (m[3] + '.' + m[2] + ' ' + m[4] + ':' + m[5]) : '';
  }

  function applyRestoredState(nextState, nextRecent) {
    state = nextState;
    state.panelVersion = SAER_VERSION;
    state.hostVer = SAER_HOST_VER;
    if (typeof state.cleanMode !== 'boolean') state.cleanMode = false;
    if (typeof state.iconOnly !== 'boolean') state.iconOnly = false;
    if (typeof state.groupSections !== 'boolean') state.groupSections = false;
    if (typeof state.showLibsTab !== 'boolean') state.showLibsTab = true;
    if (state.themeMode !== 'auto' && state.themeMode !== 'dark') state.themeMode = 'auto';
    if (typeof state.btnScale !== 'number') state.btnScale = 100;
    if (state.lang !== 'en' && state.lang !== 'ru') state.lang = 'ru';
    if (Array.isArray(nextRecent)) {
      recentRuns = nextRecent.filter(function(r) { return r && r.p && r.id; });
      saerStorage.saveRecent(recentRuns, RECENT_KEY);
    }
    saveState(true);
    syncAeHostTheme();
    applyLangUI();
    renderLibs();
    renderGrid();
  }

  function renderVersionList() {
    var box = $('verList');
    if (!box) return;
    box.classList.toggle('hidden', !verListOpen);
    if ($('verToggleBtn')) $('verToggleBtn').textContent = verListOpen ? t('История ▴', 'History ▴') : t('История ▾', 'History ▾');
    if (!verListOpen) return;
    box.innerHTML = '';
    if (!saerStorage.isDiskReady()) {
      var na = document.createElement('div');
      na.className = 'ver-empty';
      na.textContent = t('История файлов доступна внутри After Effects', 'File history is available inside After Effects');
      box.appendChild(na);
      return;
    }
    var grouped = saerStorage.listVersions();
    var sections = [
      ['pinned', t('Закреплённые', 'Pinned')],
      ['release', t('Релизы (авто при обновлении)', 'Releases (auto on upgrade)')],
      ['auto', t('Авто-снимки', 'Auto snapshots')]
    ];
    var total = 0;
    sections.forEach(function(sec) {
      var tier = sec[0];
      var items = grouped[tier] || [];
      if (!items.length) return;
      total += items.length;
      var grp = document.createElement('div');
      grp.className = 'ver-group';
      var lbl = document.createElement('div');
      lbl.className = 'ver-group-lbl';
      lbl.textContent = sec[1] + ' (' + items.length + ')';
      grp.appendChild(lbl);
      items.forEach(function(rec) {
        var row = document.createElement('div');
        row.className = 'ver-row';
        var meta = document.createElement('div');
        meta.className = 'ver-meta';
        var nm = document.createElement('div');
        nm.className = 'ver-name';
        nm.textContent = rec.label || (fmtVerDate(rec.savedAt, rec.fileName) || rec.fileName);
        var sub = document.createElement('div');
        sub.className = 'ver-sub';
        var when = fmtVerDate(rec.savedAt, rec.fileName);
        sub.textContent = 'v' + rec.panelVersion + (when ? ' · ' + when : '') + ' · ' + rec.libCount + '/' + rec.btnCount;
        meta.appendChild(nm);
        meta.appendChild(sub);
        var swBtn = document.createElement('button');
        swBtn.type = 'button';
        swBtn.className = 'icon-btn';
        swBtn.style.cssText = 'padding:2px 6px;font-size:10px';
        swBtn.textContent = t('Перекл.', 'Switch');
        swBtn.onclick = function() {
          try { saerStorage.saveVersion(state, { tier: 'auto', label: 'Перед откатом', recentRuns: recentRuns, force: true }); } catch (ePreSw) {}
          applyRestoredState(rec.state, rec.recentRuns);
          renderVersionList();
          $('msg').textContent = t('Переключено на версию: ', 'Switched to version: ') + (rec.label || ('v' + rec.panelVersion));
        };
        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'icon-btn danger';
        delBtn.style.cssText = 'padding:2px 5px;font-size:10px';
        delBtn.textContent = '×';
        delBtn.onclick = function() {
          saerStorage.deleteVersion(rec.path);
          renderVersionList();
        };
        row.appendChild(meta);
        row.appendChild(swBtn);
        row.appendChild(delBtn);
        grp.appendChild(row);
      });
      box.appendChild(grp);
    });
    if (!total) {
      var emp = document.createElement('div');
      emp.className = 'ver-empty';
      emp.textContent = t('Сохранённых версий пока нет', 'No saved versions yet');
      box.appendChild(emp);
    }
  }

  function commitPinnedVersion(customLabel) {
    var cleanLabel = String(customLabel || '').trim();
    var jsonStr = JSON.stringify(state);
    saerStorage.flushState(jsonStr);
    var savedRec = saerStorage.saveVersion(state, {
      tier: 'pinned',
      label: cleanLabel,
      panelVersion: SAER_VERSION,
      hostVer: SAER_HOST_VER,
      recentRuns: recentRuns,
      force: true
    });
    var payload = {
      format: 'saer-panel-version',
      fullBackup: true,
      tier: 'pinned',
      label: cleanLabel,
      panelVersion: SAER_VERSION,
      hostVer: SAER_HOST_VER,
      savedAt: new Date().toISOString(),
      state: state,
      recentRuns: recentRuns
    };
    if (!saerStorage.isDiskReady()) {
      var d = new Date();
      var p2 = function(n) { return (n < 10 ? '0' : '') + n; };
      var fname = 'SaerPanel_v' + SAER_VERSION + '_' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '.json';
      saveFileText(fname, JSON.stringify(payload, null, 2), t('Скачана версия ', 'Downloaded version ') + fname);
    } else if (savedRec) {
      $('msg').textContent = t('Сохранена версия: ', 'Saved version: ') + (cleanLabel || savedRec.fileName);
      verListOpen = true;
      renderVersionList();
    } else {
      $('msg').textContent = t('Ошибка сохранения версии', 'Failed to save version');
    }
    verSaveOpen = false;
    if ($('verSaveRow')) $('verSaveRow').classList.add('hidden');
    if ($('verLabelInput')) $('verLabelInput').value = '';
  }

  if ($('bakNowBtn')) $('bakNowBtn').onclick = function() {
    verSaveOpen = !verSaveOpen;
    if ($('verSaveRow')) $('verSaveRow').classList.toggle('hidden', !verSaveOpen);
    if (verSaveOpen && $('verLabelInput')) $('verLabelInput').focus();
  };
  if ($('verSaveConfirmBtn')) $('verSaveConfirmBtn').onclick = function() {
    commitPinnedVersion($('verLabelInput') ? $('verLabelInput').value : '');
  };
  if ($('verLabelInput')) $('verLabelInput').addEventListener('keydown', function(ev) {
    if (ev.key === 'Enter') commitPinnedVersion(this.value);
    else if (ev.key === 'Escape') {
      verSaveOpen = false;
      $('verSaveRow').classList.add('hidden');
    }
  });
  if ($('verToggleBtn')) $('verToggleBtn').onclick = function() {
    verListOpen = !verListOpen;
    renderVersionList();
  };

  if ($('bakRestoreBtn')) $('bakRestoreBtn').onclick = function() {
    $('saerFileInput').click();
  };

  if ($('bakFolderBtn')) $('bakFolderBtn').onclick = function() {
    ensureHostLoaded(function(ok, err) {
      if (!ok) { $('msg').textContent = err; return; }
      window.__adobe_cep__.evalScript('saerOpenDataFolder("' + state.lang + '")', function(r) {
        if (r && r !== 'ok') $('msg').textContent = decodeURIComponent(r);
        else $('msg').textContent = t('Открыта папка Saer_Panel', 'Opened Saer_Panel folder');
      });
    });
  };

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
    var chkCmd = '(typeof saerRunSmart === "function" && typeof SAER_HOST_VER !== "undefined" && SAER_HOST_VER === ${SAER_HOST_VER}) ? "ok" : "stale"';
    window.__adobe_cep__.evalScript(chkCmd, function(res) {
      if (res === 'ok') { cb(true); return; }
      var rawPath = '';
      try { rawPath = window.__adobe_cep__.getSystemPath('extension') || ''; } catch (e) {}
      var extPath = decodeURIComponent(rawPath).replace(/^file:\\/\\/\\//i, '').replace(/\\\\/g, '/');
      var loadFileCmd = 'try { var f = new File("' + extPath.replace(/"/g, '\\\\"') + '/host.jsx"); if (f.exists) { $.evalFile(f); } ' + chkCmd + '; } catch(e) { "ERR:" + e.message; }';
      window.__adobe_cep__.evalScript(loadFileCmd, function(res2) {
        if (res2 === 'ok') { cb(true); return; }
        cb(false, (res2 && res2.indexOf('ERR:') === 0) ? res2.slice(4) : t('host.jsx не найден рядом с index.html или старой версии', 'host.jsx is missing next to index.html or outdated'));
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
    var runProfId = state.activeId;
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
          noteRecent(runProfId, it.id, doneVar ? usedMod : '', ev && ev.fromRecent);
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
    if (it.id === 'm-anchor-mid') { delete it.modifiers; it.name = 'Anchor'; it.description = 'Опорная точка: сетка 3×3'; }
    if (it.type === 'act' && it.value === 'nul') { delete it.modifiers; it.description = 'Нуль по длительности слоя в его опорной точке'; }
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
      bgP.style.color = it.accent || 'var(--text)';
      lblRow.appendChild(bgP);
    }
    txt.appendChild(lblRow);

    var hitMod = activeVariant ? '' : searchMods[it.id];
    if (it.hotkey || hitMod) {
      var sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = hitMod ? modName(hitMod) + ': ' + actionLabel(it, hitMod) : it.hotkey;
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

  var searchMods = {};
  var searchFirst = null;
  var RECENT_KEY = 'saer_panel_recent';
  var RECENT_MAX = 8;
  var recentRuns = saerStorage.loadRecent(RECENT_KEY);
  if (!Array.isArray(recentRuns)) recentRuns = [];
  recentRuns = recentRuns.filter(function(r) { return r && r.p && r.id; });

  function modName(mk) { return mk.charAt(0).toUpperCase() + mk.slice(1); }
  function modEvent(mk) { return { shiftKey: mk === 'shift', altKey: mk === 'alt', ctrlKey: mk === 'ctrl' }; }
  function hasModHeld(ev) { return ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey; }
  function actionLabel(it, mk) {
    var v = mk && it.modifiers && it.modifiers[mk];
    var base = locBtn(it, 'base', it.name);
    return v ? locBtn(it, mk, v.label || base) : base;
  }
  function searchNorm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); }
  function builtinName(type, val) {
    if (type !== 'act') return '';
    var a = BUILTIN_ACTS.filter(function(x) { return x[0] === val; })[0];
    return a ? a[1] + ' ' + a[2] : '';
  }

  // null — не найдено; rank — порядок в выдаче; mod — какое действие запустит Enter
  function searchHit(it, q) {
    var words = searchNorm(q).split(/\\s+/).filter(Boolean);
    function has(s) { s = searchNorm(s); return words.every(function(w) { return s.indexOf(w) >= 0; }); }
    var name = [locBtn(it, 'base', it.name), it.name, it.hotkey || ''].join(' ');
    if (has(name)) return { rank: 0, mod: '' };

    var en = state.lang === 'en' && BTN_EN[it.id];
    var base = name + ' ' + builtinName(it.type, it.value);
    var modDesc = { shift: '', alt: '', ctrl: '' };
    [it.description, en && en.desc].join(' · ').split('·').forEach(function(part) {
      var m = /^\\s*((?:shift|alt|ctrl)(?:\\s*[\\/+]\\s*(?:shift|alt|ctrl))*)\\s*:(.*)$/i.exec(part);
      if (!m) { base += ' ' + part; return; }
      ['shift', 'alt', 'ctrl'].forEach(function(mk) {
        if (m[1].toLowerCase().indexOf(mk) >= 0) modDesc[mk] += ' ' + m[2];
      });
    });

    var byLabel = '', byText = '', all = base;
    ['shift', 'alt', 'ctrl'].forEach(function(mk) {
      var v = it.modifiers && it.modifiers[mk];
      var label = v ? [actionLabel(it, mk), v.label, builtinName(v.type || it.type, v.value)].join(' ') : '';
      var text = mk + ' ' + label + ' ' + modDesc[mk];
      if (v || modDesc[mk]) all += ' ' + text;
      if (!v) return;
      if (!byLabel && has(label)) byLabel = mk;
      if (!byText && has(base + ' ' + text)) byText = mk;
    });
    if (has(base)) return { rank: byLabel ? 1 : 2, mod: '' };
    if (byLabel || byText) return { rank: byLabel ? 1 : 2, mod: byLabel || byText };
    return has(all) ? { rank: 3, mod: '' } : null;
  }

  function markFirstResult(q) {
    searchFirst = null;
    var hint = t('Удерживай для доп. действия', 'Hold for alternate action');
    var el = q && !selectMode ? $('grid').querySelector('.it') : null;
    if (el) {
      var it = activeProfile().items[Number(el.dataset.idx)];
      searchFirst = { it: it, mod: searchMods[it.id] || '' };
      el.classList.add('enter-hit');
      var held = modState.shift ? 'shift' : (modState.alt ? 'alt' : (modState.ctrl ? 'ctrl' : ''));
      hint = 'Enter: ' + actionLabel(it, held || searchFirst.mod);
    }
    $('modHint').textContent = hint;
    $('modHint').title = hint;
  }

  function noteRecent(profId, id, mk, keepOrder) {
    function same(r) { return r.p === profId && r.id === id && (r.m || '') === mk; }
    if (keepOrder && recentRuns.some(same)) return;
    var left = RECENT_MAX - 1;
    recentRuns = recentRuns.filter(function(r) { return !same(r) && (r.p !== profId || left-- > 0); });
    recentRuns.unshift({ p: profId, id: id, m: mk });
    saerStorage.saveRecent(recentRuns, RECENT_KEY);
    renderRecent();
  }

  function renderRecent() {
    var prof = activeProfile();
    var tmp = document.createElement('div');
    recentRuns.forEach(function(r) {
      if (r.p !== prof.id) return;
      var it = prof.items.filter(function(x) { return x.id === r.id; })[0];
      var v = it && r.m ? it.modifiers && it.modifiers[r.m] : null;
      if (!it || (r.m && !v)) return;
      var label = actionLabel(it, r.m);
      var vis = getBtnVisual((v && v.type) || it.type, v ? v.value : it.value, label, it.icon, it.accent);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rc';
      b.dataset.id = it.id;
      b.dataset.mod = r.m || '';
      b.title = label + (r.m ? ' — ' + modName(r.m) + ' + ' + actionLabel(it, '') : '');
      var ico = document.createElement('i');
      ico.className = 'ico';
      ico.innerHTML = vis.svg;
      ico.style.color = vis.color;
      ico.style.background = vis.bg;
      var txt = document.createElement('span');
      txt.textContent = label;
      b.appendChild(ico);
      b.appendChild(txt);
      tmp.appendChild(b);
    });
    var list = $('recentList');
    if (list.innerHTML !== tmp.innerHTML) list.innerHTML = tmp.innerHTML;
    $('recentLbl').textContent = t('Недавние', 'Recent');
    $('recentRow').classList.toggle('hidden', !list.children.length || selectMode || !!$('q').value.trim());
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

    var ranked = [[], [], [], []];
    searchMods = {};
    prof.items.forEach(function(it, idx) {
      if (state.groupSections && activeSection !== 'all' && getSectionId(it.type) !== activeSection) return;
      var hit = q ? searchHit(it, q) : { rank: 0, mod: '' };
      if (!hit) return;
      if (hit.mod) searchMods[it.id] = hit.mod;
      ranked[hit.rank].push({ item: it, idx: idx });
    });
    var filtered = ranked[0].concat(ranked[1], ranked[2], ranked[3]);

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

    if (!filtered.length) {
      var empty = document.createElement('div');
      empty.className = 'grid-empty';
      empty.textContent = prof.items.length ? t('Ничего не найдено', 'Nothing found') : t('Здесь пока нет кнопок. Нажми + вверху', 'No buttons yet. Press + above');
      frag.appendChild(empty);
    }
    gridEl.appendChild(frag);
    $('cnt').textContent = filtered.length + '/' + prof.items.length;
    markFirstResult(q);
    renderRecent();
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
      bg.style.color = edAccent || 'var(--text)';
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

  var MOD_KEYS = [['shift', 'edShift', 'Shift'], ['alt', 'edAlt', 'Alt'], ['ctrl', 'edCtrl', 'Ctrl']];
  var edLoaded = {};
  function rememberLoadedEditor(it) {
    MOD_KEYS.forEach(function(mk) {
      var m = it && it.modifiers && it.modifiers[mk[0]];
      $(mk[1] + 'Lbl').value = m && m.label ? locBtn(it, mk[0], m.label) : '';
    });
    edLoaded = {};
    ['edName', 'edVal'].concat(MOD_KEYS.map(function(mk) { return mk[1]; }), MOD_KEYS.map(function(mk) { return mk[1] + 'Lbl'; }))
      .forEach(function(id) { edLoaded[id] = $(id).value; });
  }
  function edUnchanged(id) { return $(id).value === edLoaded[id]; }
  function buildModifier(mk, orig, newType, btnName) {
    var val = $(mk[1]).value.trim();
    if (!val) return null;
    var old = orig && orig.modifiers && orig.modifiers[mk[0]];
    var m = old ? JSON.parse(JSON.stringify(old)) : {};
    if (!old || !edUnchanged(mk[1])) { m.value = val; delete m.assetData; }
    else if (!m.type && orig.type !== newType) { m.type = orig.type; }
    if (!old || !edUnchanged(mk[1] + 'Lbl')) m.label = $(mk[1] + 'Lbl').value.trim() || btnName + ' (' + mk[2] + ')';
    return m;
  }

  var UNDO_MS = 7000;
  var undoTimer = null;
  var deletedStack = [];
  function hideUndoBar() {
    clearTimeout(undoTimer);
    deletedStack = [];
    $('undoBar').classList.remove('show');
  }
  function deleteButton(prof, id) {
    var idx = prof.items.map(function(x) { return x.id; }).indexOf(id);
    if (idx < 0) return;
    var item = prof.items.splice(idx, 1)[0];
    deletedStack.push({ profId: prof.id, idx: idx, item: item });
    saveState();
    renderGrid();
    $('undoTxt').textContent = deletedStack.length > 1
      ? t('Удалено кнопок: ', 'Buttons deleted: ') + deletedStack.length
      : t('Удалено: ', 'Deleted: ') + locBtn(item, 'base', item.name);
    $('undoBtn').textContent = t('Отменить', 'Undo');
    $('undoBar').classList.add('show');
    clearTimeout(undoTimer);
    undoTimer = setTimeout(hideUndoBar, UNDO_MS);
  }
  $('undoBtn').onclick = function() {
    while (deletedStack.length) {
      var d = deletedStack.pop();
      var prof = state.profiles.filter(function(p) { return p.id === d.profId; })[0];
      if (prof) prof.items.splice(Math.min(d.idx, prof.items.length), 0, d.item);
    }
    hideUndoBar();
    saveState();
    renderGrid();
    if (curView === 'libs') renderLibs();
    $('msg').textContent = t('Удаление отменено', 'Deletion undone');
  };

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
    rememberLoadedEditor(it);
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
      try { saerStorage.writeSnapshot(JSON.stringify(state), true); } catch (eDelSnap) {}
      state.profiles = state.profiles.filter(function(x){ return x.id !== targ.dataset.delProf; });
      if (state.activeId === targ.dataset.delProf) state.activeId = state.profiles[0].id;
      saveState(true); renderLibs(); renderGrid();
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
    var bundle = { format: 'saer-pack-v2', version: SAER_VERSION, exportedAt: new Date().toISOString(), profile: prof };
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
        if (qVal && !searchHit(it, qVal)) return;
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
        deleteButton(activeProfile(), btnObj.id);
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
  $('q').addEventListener('keydown', function(ev) {
    if (recMode || ev.isComposing || (ev.key !== 'Escape' && ev.key !== 'Enter')) return;
    ev.preventDefault();
    if (ev.repeat) return;
    clearTimeout(searchTimer);
    if (ev.key === 'Escape') this.value = '';
    renderGrid();
    if (ev.key === 'Enter' && searchFirst) runButton(searchFirst.it, hasModHeld(ev) ? ev : modEvent(searchFirst.mod));
  });
  $('recentList').addEventListener('click', function(ev) {
    var b = ev.target.closest('.rc');
    if (!b) return;
    var it = activeProfile().items.filter(function(x) { return x.id === b.dataset.id; })[0];
    var run = hasModHeld(ev) ? ev : modEvent(b.dataset.mod);
    run.fromRecent = true;
    if (it) runButton(it, run);
  });
  $('recentList').addEventListener('wheel', function(ev) {
    ev.preventDefault();
    this.scrollLeft += ev.deltaY || ev.deltaX;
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
          renderEditorPreview();
          var fileCnt = Number(parts[3]) || 0, missCnt = Number(parts[4]) || 0;
          $('msg').textContent = t('Прекомпоз захвачен: ', 'Grabbed precomp: ') + parts[2] + (fileCnt ? t(' · внешних файлов: ', ' · external files: ') + fileCnt : '') + (missCnt ? t(', не найдено: ', ', missing: ') + missCnt : '');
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
    var srcProf = editingId && state.profiles.filter(function(p){ return p.id === (editingOrigProfId || state.activeId); })[0];
    var orig = srcProf ? srcProf.items.filter(function(x){ return x.id === editingId; })[0] : null;
    if (orig && edUnchanged('edName')) n = orig.name;
    if (orig && edUnchanged('edVal')) v = orig.value;
    var mods = {};
    MOD_KEYS.forEach(function(mk) {
      var m = buildModifier(mk, orig, tVal, n);
      if (m) mods[mk[0]] = m;
    });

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
    if (orig) {
      var merged = JSON.parse(JSON.stringify(orig));
      Object.keys(obj).forEach(function(k) { merged[k] = obj[k]; });
      if (orig.type !== tVal || orig.value !== v) delete merged.assetData;
      obj = merged;
    }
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
    deleteButton(prof, editingId);
    switchView('panel');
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
    ev.target.value = '';
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function() {
      try {
        var data = JSON.parse(String(rd.result));
        var restoredState = null;
        if (data && data.fullBackup && data.state && saerStorage.parseValidState(JSON.stringify(data.state))) {
          restoredState = data.state;
        } else if (data && saerStorage.parseValidState(JSON.stringify(data))) {
          restoredState = data;
        }
        if (restoredState) {
          try { saerStorage.saveVersion(state, { tier: 'auto', label: 'Перед импортом', recentRuns: recentRuns, force: true }); } catch (ePreRes) {}
          applyRestoredState(restoredState, data && data.recentRuns);
          try { saerStorage.saveVersion(state, { tier: 'pinned', label: (data && data.label) || 'Импорт', recentRuns: recentRuns, force: true }); } catch (ePostRes) {}
          renderVersionList();
          $('msg').textContent = t('Восстановлено библиотек: ', 'Restored libraries: ') + state.profiles.length;
        } else if (data && data.profile) {
          data.profile.id = 'p_' + Date.now();
          state.profiles.push(data.profile);
          state.activeId = data.profile.id;
          saveState(true); renderLibs(); renderGrid();
          $('msg').textContent = t('Загружена библиотека: ', 'Loaded library: ') + data.profile.name;
        } else {
          $('msg').textContent = t('Ошибка .saer файла', 'Invalid .saer file');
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
  if (bootNotice === 'recovered') {
    $('msg').textContent = t('Восстановлено из резервной копии', 'Recovered from backup');
  }
})();
</script>
<script>
(function () {
  var sel = document.getElementById('skinSel'), saved = 'classic';
  try { saved = localStorage.getItem('saer_skin') || 'classic'; } catch (e) {}
  if (saved === 'manga') saved = 'amber';
  if (!sel.querySelector('option[value="' + saved + '"]')) saved = 'classic';
  function apply(v) { document.documentElement.setAttribute('data-skin', v); }
  sel.value = saved; apply(saved);
  sel.addEventListener('change', function () {
    apply(sel.value);
    try { localStorage.setItem('saer_skin', sel.value); } catch (e) {}
  });
})();
</script>
<script>
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var C = [[.09,.64,.5,1],[.17,0,0,1],[1,0,.5,1],[0,.97,.2,1],[1,0,0,1],[.55,0,.11,1],[0,.55,.45,1],[.55,0,1,.45],[.2,.8,.8,.2],[.59,0,.29,1],[.333,.333,.667,.667]];
  function host(cmd, cb) {
    if (!window.__adobe_cep__) { $('msg').textContent = 'Доступно внутри AE'; return; }
    window.__adobe_cep__.evalScript(cmd, cb);
  }
  var own = [];
  try { own = JSON.parse(localStorage.getItem('saer_curves')) || []; } catch (e) {}
  function store() { try { localStorage.setItem('saer_curves', JSON.stringify(own)); } catch (e) {} }
  function cmd(c) {
    return 'saerEase(' + [Math.max(.001, Math.min(.999, c[0])), c[1], Math.max(.001, Math.min(.999, c[2])), c[3]].join(',') + ')';
  }
  function close() { $('sxPop').classList.add('hidden'); }
  function svg(c) {
    var x1 = c[0] * 80 + 10, y1 = 90 - c[1] * 80, x2 = c[2] * 80 + 10, y2 = 90 - c[3] * 80;
    return '<svg viewBox="-5 -15 110 130" fill="none"><path d="M10 90C' + x1 + ' ' + y1 + ' ' + x2 + ' ' + y2 + ' 90 10" stroke="#7a52ff" stroke-width="7"/><path d="M10 90L' + x1 + ' ' + y1 + 'M90 10L' + x2 + ' ' + y2 + '" stroke="currentColor" stroke-width="4"/><g fill="currentColor"><circle cx="' + x1 + '" cy="' + y1 + '" r="7"/><circle cx="' + x2 + '" cy="' + y2 + '" r="7"/></g></svg>';
  }
  function tile(html, click) {
    var b = document.createElement('button');
    b.type = 'button'; b.innerHTML = html; b.onclick = click;
    $('sxEase').appendChild(b);
    return b;
  }
  function draw() {
    $('sxEase').innerHTML = '';
    C.concat(own).forEach(function (c, i) {
      var b = tile(svg(c), function (ev) {
        if (ev.altKey && i >= C.length) { own.splice(i - C.length, 1); store(); draw(); return; }
        close();
        host(cmd(c), function (r) {
          var x = String(r).split('|');
          $('msg').textContent = x[0] === 'OK' && x[1] > 0 ? 'Кривая применена' : 'Выделите хотя бы два соседних ключа';
        });
      });
      b.oncontextmenu = function (ev) {
        ev.preventDefault(); close();
        $('quickAddBtn').click();
        $('edType').value = 'script';
        $('edType').dispatchEvent(new Event('change', { bubbles: true }));
        $('edName').value = 'Кривая ' + (i + 1);
        $('edVal').value = cmd(c) + ';';
        $('edVal').dispatchEvent(new Event('input', { bubbles: true }));
      };
    });
    var free = Math.max(1, 25 - C.length - own.length);
    for (var n = 0; n < free; n++) tile('+', save).title = 'Сохранить кривую с выделенных ключей';
  }
  function save() {
      host('saerReadCurve()', function (r) {
        var x = String(r).split('|');
        if (x[0] !== 'OK') { close(); $('msg').textContent = 'Выделите два соседних ключа с разными значениями'; return; }
        own.push(x[1].split(',').map(Number)); store(); draw();
      });
  }
  var cur = [.2, .8, .8, .2], drag = -1;
  function show() {
    var c = cur, X1 = c[0] * 100, Y1 = 100 - c[1] * 100, X2 = c[2] * 100, Y2 = 100 - c[3] * 100, g = '';
    for (var i = 0; i <= 100; i += 25) g += 'M' + i + ' 0V100M0 ' + i + 'H100';
    $('sxEd').innerHTML = '<path d="' + g + '" stroke="currentColor" stroke-opacity=".18" fill="none"/>' +
      '<path d="M0 100C' + X1 + ' ' + Y1 + ' ' + X2 + ' ' + Y2 + ' 100 0" stroke="currentColor" stroke-width="1.6" fill="none"/>' +
      '<path d="M0 100L' + X1 + ' ' + Y1 + 'M100 0L' + X2 + ' ' + Y2 + '" stroke="#7a52ff" stroke-width="2.2"/>' +
      '<circle cx="' + X1 + '" cy="' + Y1 + '" r="4.5" fill="#7a52ff"/><circle cx="' + X2 + '" cy="' + Y2 + '" r="4.5" fill="#7a52ff"/>';
    $('sxNum').value = c.map(function (v) { return v.toFixed(2); }).join(', ');
  }
  function point(ev) {
    var p = $('sxEd').createSVGPoint();
    p.x = ev.clientX; p.y = ev.clientY;
    return p.matrixTransform($('sxEd').getScreenCTM().inverse());
  }
  function move(ev) {
    if (drag < 0) return;
    var p = point(ev);
    cur[drag] = Math.max(0, Math.min(1, p.x / 100));
    cur[drag + 1] = Math.max(-.5, Math.min(1.5, (100 - p.y) / 100));
    show();
  }
  $('sxEd').onmousedown = function (ev) {
    var p = point(ev);
    function dist(i) { return Math.hypot(p.x - cur[i] * 100, p.y - (100 - cur[i + 1] * 100)); }
    drag = dist(0) <= dist(2) ? 0 : 2;
    move(ev);
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', function () { drag = -1; });
  $('sxNum').onchange = function () {
    var v = this.value.split(/[,; ]+/).filter(Boolean).map(Number);
    if (v.length === 4 && v.every(isFinite)) cur = [Math.max(0, Math.min(1, v[0])), v[1], Math.max(0, Math.min(1, v[2])), v[3]];
    show();
  };
  $('sxCopy').onclick = function () { $('sxNum').select(); document.execCommand('copy'); };
  $('sxPaste').onclick = function () {
    $('sxNum').select();
    if (document.execCommand('paste')) $('sxNum').onchange(); else $('msg').textContent = 'Нажмите Ctrl+V в поле и Enter';
  };
  $('sxGo').onclick = function () {
    host(cmd(cur), function (r) {
      var x = String(r).split('|');
      $('msg').textContent = x[0] === 'OK' && x[1] > 0 ? 'Кривая применена' : 'Выделите хотя бы два соседних ключа';
    });
  };
  $('sxSave').onclick = function () { own.push(cur.slice()); store(); draw(); $('sxMode').click(); };
  $('sxMode').onclick = function () {
    var toInstant = $('sxInstant').classList.contains('hidden');
    $('sxInstant').classList.toggle('hidden', !toInstant);
    $('sxPresets').classList.toggle('hidden', toInstant);
    $('sxTitle').textContent = toInstant ? 'Instant Curve' : 'Пресеты кривых';
    $('sxMode').textContent = toInstant ? '← Пресеты' : 'Instant Curve →';
  };
  function size(v) { $('sxBox').style.width = v + 'px'; $('sxSize').value = v; }
  try { size(localStorage.getItem('saer_curve_size') || 300); } catch (e) {}
  $('sxSize').onchange = function () {
    size(this.value);
    try { localStorage.setItem('saer_curve_size', this.value); } catch (e) {}
  };
  show();
  draw();
  $('sxPop').onclick = function (ev) { if (ev.target === $('sxPop')) close(); };
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
  function place() {
    var grid = $('grid');
    if (grid.querySelector('.sx-tile')) return;
    var box = grid.querySelector('.sec-grid') || grid;
    var t = document.createElement('button');
    t.type = 'button'; t.className = 'sx-tile';
    t.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 13C9 13 7 3 14 3"/></svg><span>Кривые</span>';
    t.onclick = function () { $('sxPop').classList.remove('hidden'); };
    box.insertBefore(t, box.firstChild);
  }
  new MutationObserver(place).observe($('grid'), { childList: true });
  place();
  $('sxFxBtn').onclick = function () {
    host('saerGrabFxFull()', function (r) {
      var x = String(r).split('|');
      if (x[0] !== 'OK') { $('msg').textContent = 'Выделите эффект на слое'; return; }
      $('edType').value = 'script';
      $('edType').dispatchEvent(new Event('change', { bubbles: true }));
      $('edName').value = decodeURIComponent(x[1]);
      $('edVal').value = decodeURIComponent(x[2]);
      $('edVal').dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
})();
</script>
<script>
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function close() { $('apPop').classList.add('hidden'); }
  function run(k) {
    close();
    if (!window.__adobe_cep__) { $('msg').textContent = 'Доступно внутри AE'; return; }
    window.__adobe_cep__.evalScript('saerRun("act","' + k + '","","","ru")', function (r) {
      var x = String(r);
      if (x !== 'ok') { try { x = decodeURIComponent(x); } catch (e) {} $('msg').textContent = x; }
    });
  }
  ['TopLeft', 'Top', 'TopRight', 'Left', 'Mid', 'Right', 'BottomLeft', 'Down', 'BottomRight'].forEach(function (n, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'icon-btn';
    b.style.cssText = 'height:52px;padding:0;background:var(--surface);color:var(--text);position:relative';
    b.innerHTML = '<i style="position:absolute;width:9px;height:9px;border-radius:50%;background:currentColor;left:calc(' + (i % 3) * 35 + '% + 11%);top:calc(' + Math.floor(i / 3) * 35 + '% + 8%)"></i>';
    b.onclick = function () { run('anchor' + n); };
    $('apGrid').appendChild(b);
  });
  $('apCenter').onclick = function () { run('center'); };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('#grid .it[data-id="m-anchor-mid"]');
    if (!b || !$('selBar').classList.contains('hidden')) return;
    ev.stopPropagation(); ev.preventDefault();
    $('apPop').classList.remove('hidden');
  }, true);
  $('apPop').onclick = function (ev) { if (ev.target === $('apPop')) close(); };
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
})();
</script>
</body>
</html>`;
}

export function generateInstallBat(): string {
  return `@echo off
chcp 65001 >nul
title Установка Saer Panel
set "SRC=%~dp0"
set "DST=%APPDATA%\\Adobe\\CEP\\extensions"
tasklist /FI "IMAGENAME eq AfterFX.exe" | find /I "AfterFX.exe" >nul && echo Сначала закройте After Effects. && pause && exit /b 1
for %%V in (9 10 11 12 13) do reg add HKCU\\Software\\Adobe\\CSXS.%%V /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
call :copy com.saer.panel
if exist "%DST%\\com.saer.panel.test" rmdir /S /Q "%DST%\\com.saer.panel.test"
if exist "%ProgramFiles(x86)%\\Common Files\\Adobe\\CEP\\extensions\\com.saer.panel" echo ВНИМАНИЕ: есть старая копия в Program Files (x86). Удалите её, чтобы не было дубля.
echo.
echo Готово. Откройте After Effects: Window - Extensions - Saer Panel
pause
exit /b

:copy
if not exist "%SRC%%1\\CSXS\\manifest.xml" echo Не найдена папка %1. Сначала распакуйте весь архив.& exit /b 1
if exist "%DST%\\%1" rmdir /S /Q "%DST%\\%1"
xcopy "%SRC%%1" "%DST%\\%1" /E /I /Y /Q >nul
if errorlevel 1 echo Ошибка копирования %1& exit /b 1
echo Установлено: %1
exit /b
`.replace(/\r?\n/g, '\r\n');
}

export function generateInstallMacCommand(): string {
  return `#!/bin/bash
printf '\\033]0;Установка Saer Panel\\007'

SRC="$(cd "$(dirname "$0")" && pwd)"
DST="$HOME/Library/Application Support/Adobe/CEP/extensions"
PANEL_ID="com.saer.panel"

pause_exit() {
  echo
  read -r -p "Нажмите Enter для закрытия..." _
  exit "$1"
}

if pgrep -f "After Effects.*\\.app/Contents/MacOS/" >/dev/null 2>&1; then
  echo "Сначала закройте Adobe After Effects."
  pause_exit 1
fi

if [ ! -f "$SRC/$PANEL_ID/CSXS/manifest.xml" ]; then
  echo "Не найдена папка $PANEL_ID. Сначала полностью распакуйте архив."
  pause_exit 1
fi

for V in 9 10 11 12 13; do
  defaults write "com.adobe.CSXS.$V" PlayerDebugMode 1
done

mkdir -p "$DST" || {
  echo "Не удалось создать папку: $DST"
  pause_exit 1
}

rm -rf "$DST/$PANEL_ID"
cp -R "$SRC/$PANEL_ID" "$DST/$PANEL_ID" || {
  echo "Ошибка копирования $PANEL_ID"
  pause_exit 1
}

xattr -cr "$DST/$PANEL_ID" 2>/dev/null || true
echo "Установлено: $PANEL_ID"

if [ -d "$DST/$PANEL_ID.test" ]; then
  rm -rf "$DST/$PANEL_ID.test"
fi

if [ -d "/Library/Application Support/Adobe/CEP/extensions/$PANEL_ID" ]; then
  echo "ВНИМАНИЕ: есть старая копия в /Library/Application Support/Adobe/CEP/extensions/$PANEL_ID."
  echo "Удалите её, чтобы не было дубля."
fi

echo
echo "Готово. Откройте After Effects: Window -> Extensions -> Saer Panel"
pause_exit 0
`;
}

export function generateReadmeTxt(): string {
  return `Saer Panel ${SAER_DISPLAY_VERSION} — Установка плагина в Adobe After Effects
=====================================================================

Автоматическая установка (Windows):
1. Полностью распакуйте архив (папка com.saer.panel и файл install.bat должны лежать рядом).
2. Закройте After Effects и запустите install.bat.
   Скрипт включит PlayerDebugMode для CSXS 9–13 и скопирует панель в:
   %APPDATA%\\Adobe\\CEP\\extensions\\com.saer.panel
3. Запустите After Effects и откройте:
   Window -> Extensions -> Saer Panel

Автоматическая установка (macOS):
1. Полностью распакуйте архив (папка com.saer.panel и файл install_mac.command должны лежать рядом).
2. Закройте After Effects и запустите install_mac.command.
   Если macOS заблокирует запуск: откройте Терминал в этой папке и выполните:
   chmod +x install_mac.command && xattr -d com.apple.quarantine install_mac.command 2>/dev/null; ./install_mac.command
   Скрипт включит PlayerDebugMode для CSXS 9–13, снимет карантин и скопирует панель в:
   ~/Library/Application Support/Adobe/CEP/extensions/com.saer.panel
3. Запустите After Effects и откройте:
   Window -> Extensions -> Saer Panel

Ручная установка:
- Windows: скопируйте папку com.saer.panel в %APPDATA%\\Adobe\\CEP\\extensions\\com.saer.panel
  и выполните в CMD:
  for %V in (9 10 11 12 13) do reg add HKCU\\Software\\Adobe\\CSXS.%V /v PlayerDebugMode /t REG_SZ /d 1 /f
- macOS: скопируйте папку com.saer.panel в ~/Library/Application Support/Adobe/CEP/extensions/com.saer.panel
  и выполните в Terminal:
  for v in 9 10 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done

Хранилище и резервные копии:
- Настройки, библиотеки, недавние действия и история версий сохраняются в:
  %APPDATA%\\Saer_Panel\\ (macOS: ~/Library/Application Support/Saer_Panel/)
- Файл SaerPanel_WinBinds.ahk: опциональный скрипт AutoHotkey v2 для глобальных горячих клавиш поверх таймлайна AE на Windows.`;
}
