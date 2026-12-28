/* Saer Panel Host Engine v2.2.0 - Windows & ExtendScript ES3 */
var SAER_VERSION = "2.2.0";
var SAER_CHANNEL = "stable";
var SAER_HOST_VER = 18;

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
  var clean = b64.replace(/[^A-Za-z0-9+\/=]/g, "");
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
  return (str || "default").replace(/[\\\/:*?"<>|\s]+/g, "_");
}

function saerResolveAsset(val, b64, profileName, lang) {
  var direct = new File(val);
  if (direct.exists) return direct;
  var cleanProf = saerSafeName(profileName);
  var folder = new Folder(Folder.userData.fsName + "/Saer_Assets/" + cleanProf);
  if (!folder.exists) folder.create();
  var fileName = val.replace(/^.*[\\\/]/, "");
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
  var compName = comp.name.replace(/[|\r\n]+/g, " ");
  var ask = saerL(lang, "Перед захватом нужно сохранить проект.\n\nПанель сохранит его, запишет прекомпоз «" + compName + "» в отдельный файл и снова откроет твой проект. История Ctrl+Z очистится.\n\nСохранить и продолжить?", "The project must be saved before grabbing.\n\nThe panel will save it, write precomp \"" + compName + "\" to a separate file and reopen your project. Undo history will be cleared.\n\nSave and continue?");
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
      var re = /(?:comp|footage)\s*\(\s*(?:"([^"]+)"|'([^']+)')\s*\)/g, m;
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
      var dn = (ef.displayName || ef.matchName).replace(/[\r\n|]+/g, " ");
      var mn = ef.matchName.replace(/[\r\n|]+/g, " ");
      var cat = (ef.category || "").replace(/[\r\n|]+/g, " ");
      out.push(dn + "|" + mn + "|" + cat);
    }
    return encodeURIComponent(out.join("\n"));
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
      return encodeURIComponent("OK|" + firstProp.name + " Ease|// Keyframe Ease " + infIn + "/" + infOut + "\nvalue;");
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
  var q = (query || "").replace(/^\s+|\s+$/g, "").toLowerCase();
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
  BOUNCE: "// Saer Bounce\namp = 0.05;\nfreq = 3.0;\ndecay = 5.0;\nn = 0;\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\nif (n > 0) {\n  t = time - key(n).time;\n  if (t > 0 && t < 10) {\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\n  } else { value; }\n} else { value; }",
  TASTY: "// Saer TASTY Bounce\namp = 0.09;\nfreq = 2.5;\ndecay = 4.0;\nn = 0;\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\nif (n > 0) {\n  t = time - key(n).time;\n  if (t > 0 && t < 10) {\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\n  } else { value; }\n} else { value; }",
  BOUNCE_SOFT: "// Saer Soft Bounce\namp = 0.03;\nfreq = 2.0;\ndecay = 6.0;\nn = 0;\nfor (i = 1; i <= numKeys; i++) { if (key(i).time <= time) n = i; }\nif (n > 0) {\n  t = time - key(n).time;\n  if (t > 0 && t < 10) {\n    v = velocityAtTime(Math.max(0, key(n).time - thisComp.frameDuration / 10));\n    value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);\n  } else { value; }\n} else { value; }"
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
  if (mode === "lines") parts = text.split(/\r?\n/);
  else if (mode === "words") parts = text.match(/\S+/g) || [];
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
    var safeCompNm = String(c.name || "Comp").replace(/[\\\/:*?"<>|]+/g, "_");
    var fDef = new File(Folder.desktop.fsName + "/" + safeCompNm + ".png");
    var fPng = fDef.saveDlg(saerL(lang, "Сохранить кадр PNG", "Save Frame PNG"), "PNG:*.png");
    if (fPng) {
      if (!/\.png$/i.test(fPng.fsName)) fPng = new File(fPng.fsName + ".png");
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
      var baseNm = String(l.name || "Layer").replace(/[\r\n]+/g, " ");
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
            'var pad = [48, 28];\nvar w = value[0], h = value[1];\ntry {\n  var t = hasParent ? parent : thisComp.layer(index - 1);\n  if (t && t.index !== index) {\n    var r = t.sourceRectAtTime(time, false);\n    if (r) { w = Math.max(4, r.width + pad[0]); h = Math.max(4, r.height + pad[1]); }\n  }\n} catch (e) {}\n[w, h];';
        }
        if (psProp && psProp.canSetExpression) {
          psProp.expression =
            'var px = value[0], py = value[1];\ntry {\n  var t = hasParent ? parent : thisComp.layer(index - 1);\n  if (t && t.index !== index) {\n    var r = t.sourceRectAtTime(time, false);\n    if (r) { px = r.left + r.width / 2; py = r.top + r.height / 2; }\n  }\n} catch (e) {}\n[px, py];';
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
      var trimmedScript = val.replace(/^\s+|\s+$/g, "");
      if ((assetB64 && assetB64.length > 0) || /\.(jsx|jsxbin)$/i.test(trimmedScript)) {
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
        var rawFx = parts[0].replace(/^\s+|\s+$/g, "");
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
    var code = "if(!L.length) throw new Error('Выбери слой');\nfor(var k=0;k<L.length;k++){\n" +
      "var e=L[k].property('ADBE Effect Parade').addProperty(" + saerLit(fx.matchName) + ");\n" +
      "var g=function(a){var r=e;for(var n=0;n<a.length;n++)r=r.property(a[n]);return r;};\n" +
      "var bad=[];var v=function(a,val,nm){try{g(a).setValue(val);}catch(z){if(nm)bad.push(nm);}};\n" +
      "var x=function(a,s){try{g(a).expression=s;}catch(z){}};\n" + lines.join("\n") + "\nif(bad.length) throw new Error('Не перенеслись: '+bad.join(', '));\n}";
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
  return "decodeURIComponent(\"" + encodeURIComponent(String(x)) + "\")";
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
}
