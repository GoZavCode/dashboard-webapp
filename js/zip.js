/* Minimal ZIP-læser. Læser kun den centrale fortegnelse og de poster, der bliver bedt om,
   så store ZIP-filer ikke skal ligge i hukommelsen. Understøtter ZIP64, lagret og deflate. */
(function (global) {
  'use strict';

  var strictUtf8 = new TextDecoder('utf-8', { fatal: true });
  var latin1 = new TextDecoder('windows-1252');

  async function listEntries(file) {
    var size = file.size;
    if (size < 22) throw new Error('Filen er for lille til at være en ZIP-fil.');
    var tailLen = Math.min(size, 65557);
    var tailBuf = await file.slice(size - tailLen, size).arrayBuffer();
    var tv = new DataView(tailBuf);
    var eocd = -1;
    for (var i = tailLen - 22; i >= 0; i--) {
      if (tv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Filen er ikke en gyldig ZIP-fil.');

    var count = tv.getUint16(eocd + 10, true);
    var cdSize = tv.getUint32(eocd + 12, true);
    var cdOff = tv.getUint32(eocd + 16, true);

    if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) {
      // ZIP64: find locator lige før EOCD
      var loc = eocd - 20;
      if (loc >= 0 && tv.getUint32(loc, true) === 0x07064b50) {
        var z64Off = Number(tv.getBigUint64(loc + 8, true));
        var z = new DataView(await file.slice(z64Off, z64Off + 56).arrayBuffer());
        if (z.getUint32(0, true) !== 0x06064b50) throw new Error('Ugyldig ZIP64-fortegnelse.');
        count = Number(z.getBigUint64(32, true));
        cdSize = Number(z.getBigUint64(40, true));
        cdOff = Number(z.getBigUint64(48, true));
      }
    }

    var cdBuf = await file.slice(cdOff, cdOff + cdSize).arrayBuffer();
    var dv = new DataView(cdBuf);
    var bytes = new Uint8Array(cdBuf);
    var entries = [];
    var p = 0;
    while (p + 46 <= cdBuf.byteLength && dv.getUint32(p, true) === 0x02014b50) {
      var flags = dv.getUint16(p + 8, true);
      var method = dv.getUint16(p + 10, true);
      var comp = dv.getUint32(p + 20, true);
      var uncomp = dv.getUint32(p + 24, true);
      var nameLen = dv.getUint16(p + 28, true);
      var extraLen = dv.getUint16(p + 30, true);
      var commentLen = dv.getUint16(p + 32, true);
      var localOff = dv.getUint32(p + 42, true);
      var nameBytes = bytes.subarray(p + 46, p + 46 + nameLen);
      var name;
      try { name = strictUtf8.decode(nameBytes); }
      catch (e) { name = latin1.decode(nameBytes); }

      // ZIP64 extra field
      var ep = p + 46 + nameLen, eEnd = ep + extraLen;
      while (ep + 4 <= eEnd) {
        var id = dv.getUint16(ep, true), len = dv.getUint16(ep + 2, true);
        if (id === 0x0001) {
          var q = ep + 4;
          if (uncomp === 0xffffffff) { uncomp = Number(dv.getBigUint64(q, true)); q += 8; }
          if (comp === 0xffffffff) { comp = Number(dv.getBigUint64(q, true)); q += 8; }
          if (localOff === 0xffffffff) { localOff = Number(dv.getBigUint64(q, true)); q += 8; }
        }
        ep += 4 + len;
      }

      entries.push({
        name: name, flags: flags, method: method, comp: comp, uncomp: uncomp,
        localOff: localOff, isDir: /\/$/.test(name)
      });
      p += 46 + nameLen + extraLen + commentLen;
    }
    return entries;
  }

  async function inflateRaw(buf) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Din browser kan ikke pakke ZIP-filer ud. Opdatér browseren, eller vælg JSON-filerne direkte.');
    }
    var stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(stream).arrayBuffer();
  }

  async function readEntry(file, entry) {
    if (entry.flags & 1) throw new Error('Filen er krypteret.');
    var h = new DataView(await file.slice(entry.localOff, entry.localOff + 30).arrayBuffer());
    if (h.getUint32(0, true) !== 0x04034b50) throw new Error('Ugyldig post i ZIP-filen.');
    var start = entry.localOff + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    var data = await file.slice(start, start + entry.comp).arrayBuffer();
    if (entry.method === 0) return data;
    if (entry.method === 8) return inflateRaw(data);
    throw new Error('Ukendt komprimeringsmetode.');
  }

  global.Zip = { listEntries: listEntries, readEntry: readEntry };
})(window);
