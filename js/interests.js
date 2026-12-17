/* Fra poster til interesser. Alt her er gruppens eget estimat. Platformenes algoritmer kender vi ikke. */
(function (global) {
  'use strict';

  /* kw: søgeord der matches mod kontonavne og søgninger (korte ord <5 tegn kun i begyndelsen af et ord).
     topics: navne som platformene selv bruger for emner/reklamekategorier. */
  var TAXONOMY = [
    { id: 'gaming', name: 'Gaming', cat: 'Underholdning', ad: 'gaming',
      kw: ['gaming', 'gamer', 'game', 'spil', 'fortnite', 'warzone', 'minecraft', 'xbox', 'playstation', 'nintendo', 'valorant', 'roblox', 'twitch', 'steam', 'csgo', 'league of legends', 'fifa', 'esport', 'ps5', 'cod '],
      topics: ['games', 'gaming', 'videospil', 'video games', 'spil', 'computerspil'] },
    { id: 'hiphop', name: 'Hiphop & rap', cat: 'Musik', ad: 'hiphop og rap',
      kw: ['hiphop', 'hip hop', 'rap', 'rapnyheder', 'drake', 'kendrick', 'travis scott', 'r&b', 'trap', 'kanye', 'eminem', 'asap', 'cardi'],
      topics: ['rapmusik', 'hiphop', 'hip hop', 'rap', 'hip-hop', 'hip hop music'] },
    { id: 'musik', name: 'Musik', cat: 'Musik', ad: 'musik',
      kw: ['musik', 'music', 'beats', 'spotify', 'album', 'koncert', 'concert', 'festival', 'singer', 'dj ', 'band ', 'guitar', 'playlist'],
      topics: ['music & audio', 'musik', 'music', 'audio', 'musik og lyd'] },
    { id: 'fitness', name: 'Fitness & træning', cat: 'Sundhed', ad: 'fitness og træning',
      kw: ['fitness', 'gym', 'træning', 'traening', 'workout', 'calisthen', 'crossfit', 'protein', 'bodybuild', 'bryst', 'muscle', 'løb', 'running', 'yoga', 'pilates', 'sportswear'],
      topics: ['fitness', 'træning', 'health & fitness', 'workout', 'sundhed og fitness'] },
    { id: 'fodbold', name: 'Fodbold', cat: 'Sport', ad: 'fodbold',
      kw: ['fodbold', 'football', 'soccer', 'champions league', 'premier league', 'superliga', 'messi', 'ronaldo', 'fcb', 'fck', 'brøndby', 'brondby', 'fifa'],
      topics: ['fodbold', 'football', 'soccer'] },
    { id: 'sport', name: 'Sport & friluftsliv', cat: 'Sport', ad: 'sport og friluftsliv',
      kw: ['sport', 'outdoor', 'friluft', 'håndbold', 'basket', 'tennis', 'golf', 'ski ', 'cykel', 'cycling', 'vandring', 'hiking', 'surf', 'skate'],
      topics: ['sports & outdoors', 'sport', 'sports', 'outdoors', 'sport og friluftsliv'] },
    { id: 'hudpleje', name: 'Hudpleje & skønhed', cat: 'Livsstil', ad: 'hudpleje og skønhed',
      kw: ['hudpleje', 'skincare', 'skin care', 'hud ', 'cerave', 'ordinary', 'matas', 'niacin', 'serum', 'solcreme', 'spf', 'beauty', 'hyram', 'kosmetik', 'retinol', 'moisturi', 'cleanser'],
      topics: ['hudpleje', 'skincare', 'beauty & personal care', 'personal care', 'skønhed', 'beauty', 'skonhed'] },
    { id: 'makeup', name: 'Makeup', cat: 'Livsstil', ad: 'makeup',
      kw: ['makeup', 'make up', 'mascara', 'concealer', 'foundation', 'lipstick', 'eyeliner', 'sephora', 'mua '],
      topics: ['makeup', 'cosmetics', 'make-up'] },
    { id: 'mode', name: 'Mode & tøj', cat: 'Livsstil', ad: 'mode og tøj',
      kw: ['mode ', 'fashion', 'outfit', 'streetwear', 'zara', 'pieces', 'nike', 'adidas', 'dunk', 'sneaker', 'tøj', 'vintage', 'thrift', 'gymshark', 'asos', 'zalando', 'jack & jones', 'vero moda'],
      topics: ['mode ', 'fashion', 'apparel & accessories', 'apparel', 'tøj', 'streetwear'] },
    { id: 'mad', name: 'Mad & madlavning', cat: 'Livsstil', ad: 'mad og madlavning',
      kw: ['mad ', 'madblog', 'opskrift', 'recipe', 'tasty', 'cooking', 'kok ', 'bage', 'bake', 'foodie', 'restaurant', 'pasta', 'pizza', 'kage'],
      topics: ['madlavning', 'mad ', 'food & beverage', 'food', 'cooking', 'mad og drikke', 'food and beverage'] },
    { id: 'tech', name: 'Tech & gadgets', cat: 'Teknologi', ad: 'tech og gadgets',
      kw: ['tech', 'gadget', 'iphone', 'android', 'samsung', 'apple', 'laptop', 'pc ', 'elektronik', 'programm', 'coding', 'kode', 'ai ', 'robot', 'drone'],
      topics: ['consumer electronics', 'technology', 'teknologi', 'computers & electronics', 'elektronik', 'tech'] },
    { id: 'oekonomi', name: 'Personlig økonomi', cat: 'Økonomi', ad: 'økonomi og finans',
      kw: ['økonomi', 'okonomi', 'finans', 'finance', 'invest', 'aktie', 'crypto', 'bitcoin', 'spar ', 'nordnet', 'budget', 'bank ', 'mobilepay'],
      topics: ['financial services', 'finance', 'økonomi', 'finans', 'business & finance'] },
    { id: 'rejser', name: 'Rejser', cat: 'Livsstil', ad: 'rejser',
      kw: ['rejse', 'travel', 'ferie', 'backpack', 'hotel', 'airbnb', 'flight', 'fly ', 'destination', 'trip'],
      topics: ['travel', 'rejser', 'rejse', 'travel & tourism'] },
    { id: 'film', name: 'Film & serier', cat: 'Underholdning', ad: 'film og serier',
      kw: ['film', 'movie', 'netflix', 'serie', 'series', 'hbo', 'disney', 'marvel', 'anime', 'cinema', 'biograf', 'trailer'],
      topics: ['movies', 'film', 'tv', 'film og tv', 'tv & movies', 'entertainment', 'underholdning'] },
    { id: 'humor', name: 'Humor & memes', cat: 'Underholdning', ad: 'humor',
      kw: ['meme', 'humor', 'funny', 'comedy', 'joke', 'lol ', 'standup', 'stand up'],
      topics: ['humor', 'comedy', 'memes'] },
    { id: 'dyr', name: 'Kæledyr & dyr', cat: 'Livsstil', ad: 'kæledyr',
      kw: ['dog', 'hund', 'cat ', 'kat ', 'puppy', 'kitten', 'pet ', 'dyr ', 'animal', 'hvalp'],
      topics: ['pets', 'pets & animals', 'dyr ', 'kæledyr', 'animals'] },
    { id: 'mental', name: 'Mental sundhed & velvære', cat: 'Sundhed', ad: 'velvære og mental sundhed',
      kw: ['mental', 'wellness', 'velvære', 'mindful', 'meditat', 'selfcare', 'self care', 'terapi', 'therapy', 'stress', 'angst', 'psykolog'],
      topics: ['mental health', 'wellness', 'mental sundhed', 'sundhed', 'health'] },
    { id: 'biler', name: 'Biler & motor', cat: 'Teknologi', ad: 'biler',
      kw: ['bil ', 'car ', 'auto ', 'motor', 'bmw', 'audi ', 'tesla', 'formula', 'f1 ', 'racing', 'mekaniker', 'tuning'],
      topics: ['autos & vehicles', 'cars', 'biler', 'automotive', 'vehicles'] },
    { id: 'kunst', name: 'Kunst & design', cat: 'Kreativitet', ad: 'kunst og design',
      kw: ['kunst', 'art ', 'design', 'tegne', 'draw', 'foto', 'photo', 'illustr', 'interior', 'indretning', 'diy'],
      topics: ['art ', 'kunst', 'design', 'arts & entertainment', 'photography', 'fotografi'] },
    { id: 'viden', name: 'Uddannelse & viden', cat: 'Læring', ad: 'uddannelse og læring',
      kw: ['uddannelse', 'education', 'læring', 'study', 'studie', 'lektie', 'sprog', 'language', 'bog ', 'book', 'science', 'videnskab', 'historie', 'history'],
      topics: ['education', 'uddannelse', 'books & literature', 'bøger', 'science', 'videnskab', 'learning'] }
  ];

  /* Rækkefølgen styrer forklaringerne og vægtene i skønnet */
  var SIGNAL_ORDER = ['soegt', 'liket', 'gemt', 'set', 'vist', 'delt'];
  /* Point pr. handling. Handlinger, man selv vælger (søge, gemme, dele), vægter mest.
     At få noget vist vægter mindst, fordi det er platformen, der har valgt det. */
  var WEIGHT = { soegt: 8, liket: 4, gemt: 6, set: 2, vist: 1, delt: 6, emne: 40 };
  /* Grænser for niveauerne */
  var LEVELS = { middel: 40, staerkt: 120 };
  function levelFor(pts) {
    if (pts >= LEVELS.staerkt) return { key: 'staerkt', name: 'Stærkt', bars: 3 };
    if (pts >= LEVELS.middel) return { key: 'middel', name: 'Middel', bars: 2 };
    return { key: 'svagt', name: 'Svagt', bars: 1 };
  }

  var BASE_LABEL = {
    liket: ['like', 'likes'],
    soegt: ['søgning', 'søgninger'],
    gemt: ['gemt opslag', 'gemte opslag'],
    set: ['set video', 'sete videoer'],
    vist: ['vist opslag', 'viste opslag'],
    delt: ['deling', 'delinger']
  };

  function normText(s) {
    return ' ' + String(s).toLowerCase().replace(/[^a-z0-9æøåäö&]+/g, ' ').trim() + ' ';
  }

  function kwMatch(text, kw) {
    var whole = / $/.test(kw);
    var kt = normText(kw).trim();
    if (whole) return text.indexOf(' ' + kt + ' ') >= 0;
    if (kt.length >= 5) return text.indexOf(kt) >= 0;
    return text.indexOf(' ' + kt) >= 0;
  }

  function matchActivity(text) {
    var t = normText(text);
    for (var i = 0; i < TAXONOMY.length; i++) {
      var kws = TAXONOMY[i].kw;
      for (var j = 0; j < kws.length; j++) if (kwMatch(t, kws[j])) return TAXONOMY[i];
    }
    return null;
  }

  function matchTopic(label) {
    var t = normText(label).trim();
    for (var i = 0; i < TAXONOMY.length; i++) {
      var tops = TAXONOMY[i].topics;
      for (var j = 0; j < tops.length; j++) if (normText(tops[j]).trim() === t) return TAXONOMY[i];
    }
    return matchActivity(label);
  }

  function joinList(arr) {
    if (arr.length <= 1) return arr.join('');
    return arr.slice(0, -1).join(', ') + ' og ' + arr[arr.length - 1];
  }
  function quoted(names) { return names.map(function (n) { return '"' + n + '"'; }); }
  function plural(n, pair) { return n + ' ' + (n === 1 ? pair[0] : pair[1]); }
  var PLAT = { tiktok: 'TikTok', instagram: 'Instagram' };

  function topNames(map, max) {
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name); })
      .slice(0, max).map(function (o) { return o.name; });
  }

  function lineFor(type, platform, map, n) {
    var names = topNames(map, 3);
    var q = joinList(quoted(names));
    var shown = Object.keys(map).length;
    var text;
    if (type === 'soegt') {
      text = 'Søgte efter ' + q + (n > Math.min(shown, 3) ? ' (' + n + ' matchende søgninger i alt)' : '');
    } else {
      var single = shown === 1;
      var from = single ? 'fra kontoen ' : 'fra konti som ';
      var verb = {
        liket: 'Likede ' + n + (n === 1 ? ' opslag ' : ' opslag '),
        gemt: 'Gemte ' + n + ' opslag ',
        set: n === 1 ? 'Så 1 video ' : 'Så ' + n + ' videoer ',
        vist: n === 1 ? 'Fik vist 1 opslag ' : 'Fik vist ' + n + ' opslag ',
        delt: 'Delte ' + n + (n === 1 ? ' opslag ' : ' opslag ')
      }[type];
      text = verb + from + q;
    }
    return { type: type, platform: platform, n: n, text: text };
  }

  function build(records) {
    var map = {}; // id -> interesse

    function get(def) {
      if (!map[def.id]) {
        map[def.id] = { id: def.id, name: def.name, cat: def.cat, ad: def.ad,
          ev: {}, counts: {}, total: 0, platformLabels: [], status: 'udledt' };
      }
      return map[def.id];
    }

    records.forEach(function (r) {
      if (!r.name) return;
      if (r.type === 'emne') {
        var def = matchTopic(r.name) || { id: 'x:' + normText(r.name).trim(), name: r.name, cat: 'Andet', ad: r.name.toLowerCase() };
        var it = get(def);
        var dup = it.platformLabels.some(function (p) { return p.platform === r.platform && p.label === r.name; });
        if (!dup) it.platformLabels.push({ platform: r.platform, label: r.name });
        return;
      }
      var d = matchActivity(r.name);
      if (!d) return;
      var item = get(d);
      var key = r.type + '|' + r.platform;
      var m = item.ev[key] || (item.ev[key] = {});
      var low = r.name.toLowerCase();
      if (!m[low]) m[low] = { name: r.name, n: 0 };
      m[low].n++;
      item.counts[r.type] = (item.counts[r.type] || 0) + 1;
      item.total++;
    });

    var list = Object.keys(map).map(function (id) {
      var it = map[id];
      // Point: antal handlinger gange vægt, lagt sammen. Kan regnes efter i "Sådan er styrken regnet"
      var pts = 0;
      it.calc = [];
      if (it.platformLabels.length) {
        pts += WEIGHT.emne;
        var who = it.platformLabels.map(function (p) { return PLAT[p.platform]; })
          .filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' og ');
        it.calc.push({ type: 'emne', text: who + ' angiver selv emnet', pts: WEIGHT.emne });
      }
      ['soegt', 'liket', 'gemt', 'delt', 'set', 'vist'].forEach(function (t) {
        var c = it.counts[t] || 0;
        if (!c) return;
        pts += c * WEIGHT[t];
        it.calc.push({ type: t, text: plural(c, BASE_LABEL[t]) + ' × ' + WEIGHT[t] + ' point', pts: c * WEIGHT[t] });
      });
      it.points = pts;
      it.level = levelFor(pts);

      // "Baseret på"
      var parts = [];
      ['liket', 'soegt', 'gemt', 'set', 'vist', 'delt'].forEach(function (t) {
        if (it.counts[t]) parts.push(plural(it.counts[t], BASE_LABEL[t]));
      });
      it.basedOn = parts.length ? 'Baseret på ' + joinList(parts) : '';

      // Signaler til "Hvorfor?"
      it.lines = [];
      it.platformLabels.forEach(function (p) {
        it.lines.push({ type: 'emne', platform: p.platform, n: 0,
          text: p.platform === 'tiktok'
            ? 'TikTok angiver "' + p.label + '" som en af dine reklameinteresser'
            : PLAT[p.platform] + ' angiver "' + p.label + '" som et af dine emner' });
      });
      SIGNAL_ORDER.forEach(function (t) {
        ['tiktok', 'instagram'].forEach(function (pl) {
          var m = it.ev[t + '|' + pl];
          if (!m) return;
          var n = Object.keys(m).reduce(function (a, k) { return a + m[k].n; }, 0);
          it.lines.push(lineFor(t, pl, m, n));
        });
      });
      return it;
    });

    list.sort(function (a, b) { return b.points - a.points || b.total - a.total || a.name.localeCompare(b.name); });

    // Reklameeksempler på de stærkeste interesser
    var ads = list.slice(0, 5).map(function (it) { return { interestId: it.id, text: adText(it) }; });
    return { interests: list, ads: ads };
  }

  function adText(it) {
    var clauses = [];
    it.platformLabels.forEach(function (p) {
      clauses.push(p.platform === 'tiktok'
        ? 'TikTok angiver "' + p.label + '" som en af dine reklameinteresser'
        : PLAT[p.platform] + ' angiver "' + p.label + '" som et af dine emner');
    });
    var used = false;
    it.lines.forEach(function (l) {
      if (l.type === 'liket' && l.platform === 'instagram') {
        var q = l.text.replace(/^Likede (\d+) opslag /, '');
        clauses.push('du har liket ' + l.n + ' opslag ' + q + ' på Instagram'); used = true;
      } else if (l.type === 'soegt') {
        var s = l.text.replace(/^Søgte efter /, '');
        clauses.push('du har søgt efter ' + s + ' på ' + PLAT[l.platform]); used = true;
      }
    });
    if (!used) {
      var best = it.lines.filter(function (l) { return l.type !== 'emne'; })
        .sort(function (a, b) { return b.n - a.n; })[0];
      if (best) {
        var rest = best.text.replace(/^(Gemte|Så|Fik vist|Delte|Likede) \d+ (opslag|videoer|video) /, '');
        var what = { gemt: 'gemt', set: 'set', vist: 'fået vist', delt: 'delt', liket: 'liket' }[best.type];
        var noun = best.type === 'set' ? (best.n === 1 ? 'video' : 'videoer') : 'opslag';
        if (what) clauses.push('du har ' + what + ' ' + best.n + ' ' + noun + ' ' + rest + ' på ' + PLAT[best.platform]);
      }
    }
    return 'Reklamer om ' + it.ad + ' kan blive vist, fordi ' + joinList(clauses) + '.';
  }

  global.Interests = { build: build, TAXONOMY: TAXONOMY, WEIGHT: WEIGHT, LEVELS: LEVELS };
})(window);
