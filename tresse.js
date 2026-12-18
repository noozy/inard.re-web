(function (G) {
  "use strict";
  var W = 1584, H = 396, XMAX = 1230, XFILS = 1010, PENTE = 0.42;
  var TEINTES = {
    nuit: { s: "#2F5BFF", o: "#F2B544", rs: "#1E3CC0", ro: "#C58A22", ls: "#8FA6FF", lo: "#FFE2A0",
            m: ["#1DCEF8", "#7A79B8", "#8445C4", "#B82C65", "#955536"], bs: "#5C7DFF", bo: "#F2B544",
            coeur: "#FFFFFF", halo: 0.16, lueur: 0.45 },
    clair: { s: "#2F5BFF", o: "#F2B544", rs: "#1E3CC0", ro: "#C58A22", ls: "#8FA6FF", lo: "#FFE2A0",
             m: ["#09657B", "#201F58", "#5F0DB2", "#B82C65", "#7A2A04"], bs: "#2F5BFF", bo: "#C58A22",
             coeur: null, halo: 0.12, lueur: 0.28 }
  };

  
  function axe(x) { return 135 + 0.12 * x + (x > 700 ? 0.00055 * (x - 700) * (x - 700) : 0); }
  function phase(x) { return 0.0085 * x + 0.0000032 * x * x + 0.35; }
  function amp(x) { return 92 + 10 * Math.sin(0.005 * x); }
  function brin(x, s, d) {
    var p = phase(x), c = Math.cos(p);
    return { y: axe(x) + s * amp(x) * Math.sin(p), w: (36 + 14 * Math.sin(0.0065 * x + d)) * (0.08 + 0.92 * Math.abs(c)),
             devant: s * c > 0, face: c > 0 };
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function hasard(g) { return function () { g |= 0; g = g + 0x6D2B79F5 | 0; var t = Math.imul(g ^ g >>> 15, 1 | g);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mele(a, b, u) {
    var r = "#";
    for (var i = 1; i < 7; i += 2) { var A = parseInt(a.substr(i, 2), 16), B = parseInt(b.substr(i, 2), 16);
      r += ("0" + Math.round(A + (B - A) * u).toString(16)).slice(-2); }
    return r;
  }
  function marque(m, u) { u = Math.max(0, Math.min(1, u)) * (m.length - 1); var i = Math.min(Math.floor(u), m.length - 2);
    return mele(m[i], m[i + 1], u - i); }
  function s(nom, at, dedans) { var r = "<" + nom; for (var k in at) r += " " + k + '="' + at[k] + '"';
    return r + (dedans === undefined ? "/>" : ">" + dedans + "</" + nom + ">"); }

  function segments(s, d) {
    var segs = [], cur = [], prev = null;
    for (var x = 0; x <= XMAX; x += 3) { var b = brin(x, s, d); b.x = x;
      if (prev && prev.face !== b.face) { segs.push(cur); cur = [prev]; } cur.push(b); prev = b; }
    segs.push(cur); return segs;
  }
  function poly(seg, plus) {
    var h = [], b = [];
    for (var i = 0; i < seg.length; i++) { h.push(r1(seg[i].x) + " " + r1(seg[i].y - seg[i].w / 2 - plus));
      b.unshift(r1(seg[i].x) + " " + r1(seg[i].y + seg[i].w / 2 + plus)); }
    return "M" + h.concat(b).join("L") + "Z";
  }

  
  function points(f, a, alea) {
    var n = a ? 10 : 2, out = [], dx = f.x2 - f.x, dy = f.y1 - f.y0, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
    if (!a) return "M" + r1(f.x) + " " + r1(f.y0) + "Q" + r1(f.qx) + " " + r1(f.qy) + " " + r1(f.x2) + " " + r1(f.y1);
    for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t,
        px = u * u * f.x + 2 * u * t * f.qx + t * t * f.x2, py = u * u * f.y0 + 2 * u * t * f.qy + t * t * f.y1,
        o = (i && i < n) ? (alea() * 2 - 1) * a * Math.sin(Math.PI * t) : 0;
      out.push(r1(px + nx * o) + " " + r1(py + ny * o)); }
    return "M" + out.join("L");
  }

  function dessine(svg, o) {
    o = o || {}; var T = TEINTES[o.fond === "clair" ? "clair" : "nuit"], alea = hasard(o.graine || 2026),
        piste = o.piste === "b" ? "b" : "a", reduit = !!o.reduit, id = o.id || "t";
    
    var D = [], R = [[], []], F = [];
    D.push(s("linearGradient", { id: id + "mg", gradientUnits: "userSpaceOnUse", x1: -80, x2: 0, y1: 0, y2: 0 },
      s("stop", { offset: 0, "stop-color": "#fff" }) + s("stop", { offset: 1, "stop-color": "#000" })));
    D.push(s("mask", { id: id + "m", maskUnits: "userSpaceOnUse", x: -20, y: -100, width: W + 40, height: H + 200 },
      s("rect", { x: -20, y: -100, width: W + 40, height: H + 200, fill: "url(#" + id + "mg)" })));

    
    [[T.s, T.rs, T.ls, 1, 0], [T.o, T.ro, T.lo, -1, 2.4]].forEach(function (r) {
      segments(r[3], r[4]).forEach(function (seg) {
        var mil = seg[seg.length >> 1], g = R[brin(mil.x, r[3], 0).devant ? 1 : 0];
        g.push(s("path", { d: poly(seg, 3), fill: r[0], "fill-opacity": T.halo }));
        g.push(s("path", { d: poly(seg, 0), fill: mil.face ? r[0] : r[1] }));
        if (mil.face) { var p = []; seg.forEach(function (b) { if (b.w > 4) p.push(r1(b.x) + " " + r1(b.y - b.w / 2 + 1.2)); });
          if (p.length > 1) g.push(s("path", { d: "M" + p.join("L"), fill: "none", stroke: r[2], "stroke-width": 1.2, "stroke-opacity": 0.8 })); }
      });
    });

    
    var fils = [], k = 0;
    for (var x = 8; x < XFILS; x += 10.5) {
      var b = brin(x, 1, 0), q = brin(x, -1, 2.4), hb = b.y < q.y, y0 = Math.min(b.y, q.y) + (hb ? b.w : q.w) / 2,
          x2 = x - PENTE * Math.abs(b.y - q.y), b2 = brin(x2, 1, 0), q2 = brin(x2, -1, 2.4),
          y1 = hb ? q2.y - q2.w / 2 : b2.y - b2.w / 2;
      if (!(y1 - y0 > 22 && (b2.y < q2.y) === hb && x2 > 0)) continue;
      var c = marque(T.m, x / XFILS), gid = id + "g" + k, st = "";
      [[0, hb ? T.bs : T.bo], [0.25, c], [0.75, c], [1, hb ? T.bo : T.bs]].forEach(function (v) {
        st += s("stop", { offset: v[0], "stop-color": v[1] }); });
      D.push(s("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: r1(y0), x2: 0, y2: r1(y1) }, st));
      var f = { x: x, x2: x2, y0: y0, y1: y1, qx: (x + x2) / 2 + 0.12 * (y1 - y0) * Math.cos(phase(x)), qy: (y0 + y1) / 2, c: c },
          long0 = Math.sqrt((x - x2) * (x - x2) + (y1 - y0) * (y1 - y0)), ar = alea();
      f.arc = long0 > 70 && ar < 0.25 ? Math.min(1 + ar * 5.6, long0 * 0.022) : 0;
      var d = points(f, f.arc, alea), op = (0.72 + alea() * 0.28).toFixed(2);
      f.L = long0 * 1.02; f.pl = 6 + alea() * 14; f.pos = 0.15 + alea() * 0.6;
      
      var lg = f.pl * 2.4, repos = -f.pos * f.L, h = "";
      h += s("path", { d: d, stroke: "url(#" + gid + ")", "stroke-width": T.coeur ? 5 : 4.5, "stroke-opacity": T.coeur ? 0.22 : T.halo });
      h += s("path", { d: d, stroke: "url(#" + gid + ")", "stroke-width": T.coeur ? 1.8 : 1.6, "stroke-opacity": op });
      h += s("path", { d: d, stroke: c, "stroke-width": T.coeur ? 5 : 4, "stroke-opacity": T.lueur, "stroke-dasharray": r1(lg) + " " + r1(f.L + lg), "stroke-dashoffset": r1(repos + (lg - f.pl) / 2) });
      h += s("path", { d: d, stroke: T.coeur || c, "stroke-width": T.coeur ? 1.3 : 2, "stroke-dasharray": r1(f.pl) + " " + r1(f.L + lg), "stroke-dashoffset": r1(repos) });
      f.dc = [(lg - f.pl) / 2, 0]; f.repos = repos;
      if (k % 3 === 0) (k % 2 === 0 ? [[x, y0], [x2, y1]] : [[x, y0]]).forEach(function (e) {
        h += s("circle", { cx: r1(e[0]), cy: r1(e[1]), r: 3.6, fill: T.coeur || c, "fill-opacity": T.halo });
        h += s("circle", { cx: r1(e[0]), cy: r1(e[1]), r: T.coeur ? 1.2 : 1.4, fill: T.coeur || c }); });
      F.push(s("g", {}, h)); fils.push(f); k++;
    }
    var tete = function (cl) { return s("g", { opacity: 0, "class": "tete" }, s("circle", { r: 9, fill: T.coeur || cl, "fill-opacity": 0.18 }) + s("circle", { r: 2.6, fill: T.coeur || cl })); };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = s("defs", {}, D.join("")) + s("g", { "class": "tout" }, s("g", {}, R[0].join("")) +
      s("g", { fill: "none", "stroke-linecap": "round" }, F.join("")) + s("g", {}, R[1].join(""))) + tete(T.s) + tete(T.o);
    var tout = svg.querySelector(".tout"), mg = svg.querySelector("[id='" + id + "mg']"), groupes = tout.children[1].children,
        tetes = svg.querySelectorAll(".tete");
    fils.forEach(function (f, i) { var t = groupes[i].children; f.p = [t[0], t[1]]; f.c = [t[2], t[3]];
      f.e = t.length > 4 ? Array.prototype.slice.call(t, 4) : null; });
    tetes = [tetes[0], tetes[1]];

    var bord = -1, vu = true, mvt = !reduit && typeof svg.animate === "function", tic = null, fini = false;
    function anime(f, de, a, ms) { if (!mvt) return;
      f.c.forEach(function (p, i) { p.animate([{ strokeDashoffset: r1(de + f.dc[i]) }, { strokeDashoffset: r1(a + f.dc[i]) }], { duration: ms, easing: "cubic-bezier(.3,.7,.4,1)" }); }); }
    function perle(f) { anime(f, f.pl * 2.4, f.repos, 520 + f.L * 2.4);
      if (f.e && mvt) f.e.forEach(function (e) { e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], { duration: 700 }); }); }

    
    function regle(p, vis) {
      var fin = Math.min(XMAX + 30, (vis || W) + 30), e = p >= 1 ? 1e4 : Math.max(bord, -10 + p * (fin + 90));
      if (p >= 1 || !mvt) { tout.removeAttribute("mask"); e = 1e4; } else { tout.setAttribute("mask", "url(#" + id + "m)");
        mg.setAttribute("x1", r1(e - 80)); mg.setAttribute("x2", r1(e)); }
      tetes.forEach(function (t, i) { var on = mvt && e > 0 && e < Math.min(XMAX, fin);
        t.setAttribute("opacity", on ? 1 : 0);
        if (on) { var y = brin(e - 40, i ? -1 : 1, 0).y; t.setAttribute("transform", "translate(" + r1(e - 40) + " " + r1(y) + ")"); } });
      fils.forEach(function (f) { if (!f.joue && f.x < e - 40) { f.joue = true; perle(f); } });
      bord = e; fini = e > XFILS + 40;
      if (piste === "b") vivant();
    }

    
    function vivant() {
      if (!mvt || tic || !fini || !vu || document.hidden) return;
      var t0 = 0, t1 = 0;
      tic = function (t) {
        if (!fini || !vu || document.hidden) { tic = null; return; }
        if (t - t0 > 130) { t0 = t; var f = fils[Math.floor(alea() * fils.length)];
          anime(f, f.pl * 2.4, -f.L, 600 + alea() * 500); }
        if (t - t1 > 90) { t1 = t; for (var i = 0; i < 2; i++) { var a = fils[Math.floor(alea() * fils.length)];
          if (a.arc) { var d = points(a, a.arc * (0.6 + alea() * 0.9), alea); a.p.concat(a.c).forEach(function (p) { p.setAttribute("d", d); }); } } }
        requestAnimationFrame(tic);
      };
      requestAnimationFrame(tic);
    }
    if (typeof IntersectionObserver === "function") new IntersectionObserver(function (es) { vu = es[0].isIntersecting;
      if (piste === "b") vivant(); }).observe(svg);
    document.addEventListener("visibilitychange", function () { if (piste === "b") vivant(); });

    return { regle: regle, fils: fils.length };
  }

  
  function repli() {
    return [[1, 0], [-1, 2.4]].map(function (r) { var p = [];
      for (var x = 0; x <= XMAX; x += 24) p.push(r1(x) + " " + r1(brin(x, r[0], r[1]).y)); return "M" + p.join("L"); });
  }

  G.TresseV1 = { dessine: dessine, repli: repli, W: W, H: H, XMAX: XMAX };
})(typeof window !== "undefined" ? window : globalThis);
