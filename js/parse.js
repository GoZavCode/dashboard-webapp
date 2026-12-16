/* Indlæsning af dataeksporter fra Instagram og TikTok (ZIP eller JSON).
   Alt sker i browseren. Parseren leder efter kendte nøgler uanset sti, store/små bogstaver
   og mellemrum, så den tåler omdøbte felter, manglende felter og både nyt og gammelt format. */
(function (global) {
  'use strict';

  var strictUtf8 = new TextDecoder('utf-8', { fatal: true });
  var MAX_JSON_BYTES = 200 * 1024 * 1024;

  function norm(k) { return String(k).toLowerCase().replace(/[^a-z0-9]/g, ''); }

  /* Instagram eksporterer ofte UTF-8 som Latin-1 ("Ã¦" i stedet for "æ"). Det rettes her. */
  function fixMojibake(s) {
    if (!/[Â-ô]/.test(s)) return s;
    var b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c > 255) return s;
      b[i] = c;
    }
    try { return strictUtf8.decode(b); } catch (e) { return s; }
  }

  function str(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'object') return '';
    return fixMojibake(String(v)).trim();
  }

  /* ---------- Instagram ---------- */
  var IG_KEYS = {
    impressionshistorypostsseen: 'vist',
    impressionshistoryvideoswatched: 'set',
    likesmedialikes: 'liket',
    savedsavedmedia: 'gemt',
    searchesuser: 'soegt',
    searcheskeyword: 'soegt',
    topicsyourtopics: 'emne'
  };
  var IG_PATH_HINTS = [
    [/posts?_viewed/i, 'vist'],
    [/videos?_watched/i, 'set'],
    [/liked_posts/i, 'liket'],
    [/saved_posts/i, 'gemt'],
    [/(profile|word_or_phrase)_searches|recent_searches/i, 'soegt'],
    [/your_topics/i, 'emne']
  ];

  function lookup(obj, names) {
    if (!obj || typeof obj !== 'object') return '';
    var keys = Object.keys(obj);
    for (var n = 0; n < names.length; n++) {
      for (var i = 0; i < keys.length; i++) {
        if (norm(keys[i]) === names[n]) {
          var v = obj[keys[i]];
          var s = (v && typeof v === 'object' && !Array.isArray(v)) ? str(v.value) : str(v);
          if (s) return s;
        }
      }
    }
    return '';
  }

  function igName(item) {
    if (!item || typeof item !== 'object') return str(item) || null;
    var t = str(item.title);
    if (t) return t;
    var smd = item.string_map_data || item.stringmapdata;
    if (smd) {
      var f = lookup(smd, ['author', 'search', 'name', 'username', 'account', 'owner']);
      if (f) return f;
    }
    var sld = item.string_list_data;
    if (Array.isArray(sld) && sld[0]) {
      var v = str(sld[0].value);
      if (v && /[a-zæøå0-9]/i.test(v)) return v;
    }
    var direct = lookup(item, ['author', 'search', 'name', 'username', 'searchterm']);
    return direct || null;
  }

  /* ---------- TikTok ---------- */
  var TT_CONTAINERS = {
    watchhistory: 'set',
    videobrowsinghistory: 'set',
    likelist: 'liket',
    likehistory: 'liket',
    searches: 'soegt',
    searchhistory: 'soegt',
    sharehistory: 'delt',
    favoritevideos: 'gemt'
  };

  function collectArrays(v, depth) {
    if (Array.isArray(v)) return [v];
    var out = [];
    if (v && typeof v === 'object' && depth < 3) {
      Object.keys(v).forEach(function (k) { out = out.concat(collectArrays(v[k], depth + 1)); });
    }
    return out;
  }

  function ttSearchTerm(item) {
    if (typeof item === 'string') return str(item) || null;
    return lookup(item, ['searchterm', 'term', 'query', 'search']) || null;
  }

  /* Gennemgår et parset JSON-dokument og samler poster. */
  function analyse(root, pathName) {
    var records = [];
    var platforms = {};
    var recognised = false;

    function add(platform, type, name) {
      records.push({ platform: platform, type: type, name: name || null });
      platforms[platform] = true;
    }

    function addList(platform, type, arr) {
      recognised = true;
      arr.forEach(function (item) {
        var name = null;
        if (platform === 'instagram') name = igName(item);
        else if (type === 'soegt') name = ttSearchTerm(item);
        add(platform, type, name);
      });
      if (!arr.length) platforms[platform] = true;
    }

    function walk(node, depth) {
      if (!node || typeof node !== 'object' || depth > 7) return;
      if (Array.isArray(node)) { return; }
      Object.keys(node).forEach(function (k) {
        var v = node[k], nk = norm(k);
        if (IG_KEYS[nk] && Array.isArray(v)) {
          addList('instagram', IG_KEYS[nk], v);
        } else if (TT_CONTAINERS[nk] && v && typeof v === 'object') {
          collectArrays(v, 0).forEach(function (arr) { addList('tiktok', TT_CONTAINERS[nk], arr); });
        } else if (nk === 'adinterestcategories') {
          var cats = Array.isArray(v) ? v.map(str) : str(v).split('|');
          cats = cats.map(function (c) { return c.trim(); }).filter(Boolean);
          recognised = true;
          cats.forEach(function (c) { add('tiktok', 'emne', c); });
          platforms.tiktok = true;
        } else if (v && typeof v === 'object') {
          walk(v, depth + 1);
        }
      });
    }

    walk(root, 0);

    if (!recognised) {
      // Fald tilbage på filnavnet, hvis filen kun består af én liste
      var hint = null;
      for (var i = 0; i < IG_PATH_HINTS.length; i++) {
        if (IG_PATH_HINTS[i][0].test(pathName)) { hint = IG_PATH_HINTS[i][1]; break; }
      }
      if (hint) {
        var arrs = collectArrays(root, 0);
        if (arrs.length) { addList('instagram', hint, arrs[0]); }
      }
    }

    return { recognised: recognised, records: records, platforms: Object.keys(platforms) };
  }

  /* ---------- Filhåndtering ---------- */
  var SKIP_PATH = /(^|\/)(messages|inbox|direct|chats?|location|your_places|login_and_account_creation|security_and_login_information)(\/|$)|(^|\/)message_\d+\.json$/i;
  var MEDIA_EXT = /\.(jpe?g|png|gif|webp|heic|mp4|mov|m4a|mp3|webm|avi|aac|wav)$/i;

  function platformLabel(list) {
    var t = list.indexOf('tiktok') >= 0, i = list.indexOf('instagram') >= 0;
    return t && i ? 'TikTok + Instagram' : t ? 'TikTok' : i ? 'Instagram' : '';
  }

  function processJsonText(text, displayName, result) {
    var root;
    try { root = JSON.parse(text); }
    catch (e) {
      result.files.push({ name: displayName, status: 'fejl', note: 'Ugyldig JSON' });
      return;
    }
    var a = analyse(root, displayName);
    if (a.recognised) {
      a.records.forEach(function (r) { result.records.push(r); });
      result.files.push({
        name: displayName, status: 'fundet', platform: platformLabel(a.platforms),
        count: a.records.length
      });
    } else {
      result.files.push({ name: displayName, status: 'ukendt', note: 'Ikke en fil, vi bruger' });
    }
  }

  async function processZip(file, result) {
    var entries;
    try { entries = await Zip.listEntries(file); }
    catch (e) {
      result.files.push({ name: file.name, status: 'fejl', note: e.message });
      return;
    }
    for (var i = 0; i < entries.length; i++) {
      var en = entries[i];
      if (en.isDir) continue;
      var shown = file.name + ' › ' + en.name;
      if (MEDIA_EXT.test(en.name)) { result.mediaSkipped++; continue; }
      if (!/\.json$/i.test(en.name)) {
        result.files.push({ name: shown, status: 'ukendt', note: 'Ikke en JSON-fil' });
        continue;
      }
      if (SKIP_PATH.test(en.name)) {
        result.files.push({ name: shown, status: 'ukendt', note: 'Ikke læst' });
        continue;
      }
      if (en.uncomp > MAX_JSON_BYTES) {
        result.files.push({ name: shown, status: 'fejl', note: 'Filen er for stor' });
        continue;
      }
      try {
        var buf = await Zip.readEntry(file, en);
        processJsonText(strictDecode(buf), shown, result);
      } catch (e) {
        result.files.push({ name: shown, status: 'fejl', note: e.message });
      }
    }
  }

  function strictDecode(buf) {
    try { return strictUtf8.decode(buf); }
    catch (e) { return new TextDecoder('windows-1252').decode(buf); }
  }

  async function readFiles(fileList) {
    var result = { files: [], records: [], mediaSkipped: 0 };
    var seen = {};
    var files = Array.prototype.slice.call(fileList);
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var key = f.name + '|' + f.size + '|' + f.lastModified;
      if (seen[key]) continue;
      seen[key] = true;
      if (/\.zip$/i.test(f.name) || f.type === 'application/zip' || f.type === 'application/x-zip-compressed') {
        await processZip(f, result);
      } else if (/\.json$/i.test(f.name) || f.type === 'application/json') {
        if (f.size > MAX_JSON_BYTES) {
          result.files.push({ name: f.name, status: 'fejl', note: 'Filen er for stor' });
          continue;
        }
        try { processJsonText(strictDecode(await f.arrayBuffer()), f.name, result); }
        catch (e) { result.files.push({ name: f.name, status: 'fejl', note: e.message }); }
      } else {
        result.files.push({ name: f.name, status: 'ukendt', note: 'Vælg ZIP eller JSON' });
      }
    }
    result.platforms = (function () {
      var p = {};
      result.records.forEach(function (r) { p[r.platform] = true; });
      return Object.keys(p);
    })();
    return result;
  }

  global.Parser = { readFiles: readFiles, platformLabel: platformLabel, analyse: analyse, fixMojibake: fixMojibake };
})(window);
