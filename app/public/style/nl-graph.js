/* AUZsStyle New Look: shared graph engine (Phase 8).
   One reusable, real-data-driven SVG chart system for every New Look page --
   line/area charts, sparklines, bar charts, donuts, skeleton/shimmer states,
   plus the animation lifecycle (line draw, area fade, bar grow, donut sweep)
   described in Animation spec.md. Native SVG + vanilla JS only, no library.

   Classic Look never loads this file (not in its own <script> list; New
   Look pages opt in explicitly), so nothing here can affect it.

   Usage (a page's own data adapter is responsible for fetching/normalizing;
   this module only renders):
     NLG.lineChart({ current, previous, labels, width, height, formatValue })
     NLG.sparkline({ values, width, height })
     NLG.barChart({ items, width, height, horizontal })
     NLG.donut({ segments, width, size })
     NLG.skeleton({ kind: 'line'|'bars'|'donut'|'rows', width, height })
   Each returns a DOM node (an <svg> or wrapper <div>) already animated on
   insertion; call .nlgUpdate(nextData) on the returned node to restart the
   chart's draw animation with new data in place (used by refresh/range
   changes so the rest of the page never remounts). */
'use strict';
(function (global) {
  if (global.__auzUiMode !== 'new') return;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function reducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function el(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    return n;
  }

  /* ---- Geometry: shared scale + smooth path construction (spec section 6) ---- */

  // Reference geometry, kept close to the spec's own numbers; callers may
  // pass a different width/height and everything scales via viewBox.
  var GEOM = { width: 360, height: 140, padL: 2, padR: 22, padT: 10, padB: 22 };

  function plot(width, height) {
    var padL = GEOM.padL, padR = GEOM.padR, padT = GEOM.padT, padB = GEOM.padB;
    return { padL: padL, padR: padR, padT: padT, padB: padB, w: width - padL - padR, h: height - padT - padB };
  }

  // One shared scale across current + previous (and, for signed series, a
  // real zero baseline rather than clipping negatives to zero -- spec 6/7).
  function sharedScale(seriesList, opts) {
    opts = opts || {};
    var all = [].concat.apply([], seriesList.filter(Boolean)).map(Number).filter(Number.isFinite);
    var hasNeg = opts.signed && all.some(function (v) { return v < 0; });
    var max = Math.max.apply(null, all.concat([0]));
    var min = hasNeg ? Math.min.apply(null, all.concat([0])) : 0;
    if (!hasNeg) max = Math.max(max, 1); // scaleMax: avoid divide-by-zero on all-zero data
    if (hasNeg && max === min) max = min + 1;
    return { min: min, max: max, span: (max - min) || 1 };
  }

  // Build complete calendar windows without treating an unavailable response
  // as zero. ISO dates are already resolved in the shop's calendar.
  function dailySeries(rows, from, to, key) {
    if (!Array.isArray(rows) || !from || !to) return null;
    var cursor = new Date(from + 'T12:00:00Z'), end = new Date(to + 'T12:00:00Z');
    if (!isFinite(cursor) || !isFinite(end) || cursor > end) return null;
    if (rows.some(row => !row || !(row.day || row.date) || row[key] == null || !Number.isFinite(Number(row[key])))) return null;
    var days = [], values = [], byDay = new Map();
    rows.forEach(function (row) {
      var day = String(row.day || row.date || '').slice(0, 10);
      if (row[key] != null && Number.isFinite(Number(row[key]))) byDay.set(day, (byDay.get(day) || 0) + Number(row[key]));
    });
    while (cursor <= end && days.length < 367) {
      var day = cursor.toISOString().slice(0, 10);
      days.push(day); values.push(byDay.get(day) || 0);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return cursor <= end || (rows.length && !days.some(d=>byDay.has(d))) ? null : { days: days, values: values };
  }
  function shiftDay(day, offset) {
    var date = new Date(day + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0,10);
  }

  function makeXY(n, width, height, scale) {
    var p = plot(width, height);
    var x = function (i) { return n <= 1 ? p.padL + p.w / 2 : p.padL + i * (p.w / (n - 1)); };
    var y = function (v) { return p.padT + (1 - (v - scale.min) / scale.span) * p.h; };
    return { x: x, y: y, plot: p };
  }

  // Catmull-Rom -> cubic Bezier, low tension, clamped so the curve can never
  // overshoot past the min/max of the two points it's drawn between (spec 6/8:
  // "no overshooting outside the valid data domain").
  function smoothPath(points, closeToBaseline, baselineY) {
    if (!points.length) return '';
    if (points.length === 1) return 'M' + points[0][0].toFixed(2) + ',' + points[0][1].toFixed(2);
    var d = 'M' + points[0][0].toFixed(2) + ',' + points[0][1].toFixed(2);
    var tension = 0.18; // low tension per spec
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) * tension;
      var c1y = p1[1] + (p2[1] - p0[1]) * tension;
      var c2x = p2[0] - (p3[0] - p1[0]) * tension;
      var c2y = p2[1] - (p3[1] - p1[1]) * tension;
      // Clamp control-point Y within the segment's own min/max so the curve
      // cannot bow outside the two real data values it connects.
      var lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]);
      c1y = Math.max(lo, Math.min(hi, c1y));
      c2y = Math.max(lo, Math.min(hi, c2y));
      d += ' C' + c1x.toFixed(2) + ',' + c1y.toFixed(2) + ' ' + c2x.toFixed(2) + ',' + c2y.toFixed(2) + ' ' + p2[0].toFixed(2) + ',' + p2[1].toFixed(2);
    }
    if (closeToBaseline) {
      var last = points[points.length - 1], first = points[0];
      d += ' L' + last[0].toFixed(2) + ',' + baselineY.toFixed(2) + ' L' + first[0].toFixed(2) + ',' + baselineY.toFixed(2) + ' Z';
    }
    return d;
  }

  /* ---- Animation (spec section 8) ---- */

  function drawLine(path, duration) {
    if (reducedMotion() || !path.animate) { path.style.strokeDasharray = ''; path.style.strokeDashoffset = ''; return; }
    var length = 0;
    try { length = path.getTotalLength(); } catch (e) { return; }
    if (!length) return;
    path.style.strokeDasharray = String(length);
    path.style.strokeDashoffset = String(length);
    var anim = path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: duration || 1100, easing: 'ease-out', fill: 'forwards' });
    anim.onfinish = function () { path.style.strokeDasharray = ''; path.style.strokeDashoffset = '0'; };
    return anim;
  }

  function fadeIn(node, duration, delay) {
    if (reducedMotion() || !node.animate) { node.style.opacity = node.dataset.finalOpacity || '1'; return; }
    node.style.opacity = '0';
    var target = node.dataset.finalOpacity || '1';
    node.animate([{ opacity: 0 }, { opacity: Number(target) }], { duration: duration || 600, delay: delay || 0, easing: 'ease-out', fill: 'forwards' });
  }

  function reveal(node, delay) {
    if (reducedMotion() || !node.animate) { node.style.opacity = '1'; return; }
    node.style.opacity = '0';
    node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: delay || 0, easing: 'ease-out', fill: 'forwards' });
  }

  /* ---- Line / area chart (the "Billed last 7 days" recipe, spec section 5) ---- */

  // data = { current:[nums], previous:[nums]|null, labels:[str], signed:bool }
  function buildLineSvg(svg, data, width, height) {
    svg.innerHTML = '';
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var existingClass = svg.getAttribute('class') || '';
    if (!/\bnlg-line-svg\b/.test(existingClass)) svg.setAttribute('class', (existingClass + ' nlg-line-svg').trim());
    var cur = (data.current || []).map(function(v){return Number.isFinite(Number(v)) ? Number(v) : 0;});
    var prev = Array.isArray(data.previous) && data.previous.length === cur.length && data.previous.every(v=>v!=null && Number.isFinite(Number(v))) ? data.previous.map(Number) : null;
    var scale = sharedScale([cur, prev || []], { signed: data.signed });
    var xy = makeXY(cur.length, width, height, scale);
    var p = xy.plot;

    // 4 faint dashed gridlines
    var grid = el('g', { class: 'nlg-grid' });
    for (var g = 0; g < 4; g++) {
      var gy = p.padT + (g / 3) * p.h;
      grid.appendChild(el('line', { x1: p.padL, x2: width - p.padR, y1: gy.toFixed(1), y2: gy.toFixed(1), class: 'nlg-gridline' }));
    }
    svg.appendChild(grid);
    if (scale.min < 0 && scale.max > 0) svg.appendChild(el('line',{x1:p.padL,x2:width-p.padR,y1:xy.y(0),y2:xy.y(0),class:'nlg-zero-line'}));

    var curPts = cur.map(function (v, i) { return [xy.x(i), xy.y(v)]; });
    var baselineY = xy.y(Math.max(scale.min, 0));

    if (prev && prev.length) {
      var prevPts = prev.map(function (v, i) { return [xy.x(i), xy.y(Number(v))]; });
      var prevPath = el('path', { d: smoothPath(prevPts), class: 'nlg-prev-line', fill: 'none' });
      svg.appendChild(prevPath);
    }

    var areaPath = el('path', { d: smoothPath(curPts, true, baselineY), class: 'nlg-area' });
    areaPath.dataset.finalOpacity = '0.07';
    svg.appendChild(areaPath);

    var linePath = el('path', { d: smoothPath(curPts), class: 'nlg-cur-line', fill: 'none' });
    svg.appendChild(linePath);

    // endpoint: solid dot + short dotted continuation, decorative only
    var endG = el('g', { class: 'nlg-endpoint' });
    if (curPts.length) {
      var last = curPts[curPts.length - 1];
      var prevPt = curPts[curPts.length - 2] || last;
      var slope = last[1] - prevPt[1];
      var dotX = last[0], dotY = last[1];
      var extX = Math.min(width - p.padR + 18, dotX + 18), extY = Math.max(2, dotY - Math.min(4, Math.abs(slope) * 0.1 + 2));
      endG.appendChild(el('line', { x1: dotX, y1: dotY, x2: extX, y2: extY, class: 'nlg-endpoint-ext' }));
      endG.appendChild(el('circle', { cx: dotX, cy: dotY, r: 4, class: 'nlg-endpoint-dot' }));
      svg.appendChild(endG);
    }

    svg.__nlgAnimate = function () {
      if (prevPath && prevPath.animate && !reducedMotion()) { prevPath.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}], {duration:1100,easing:'ease-out',fill:'forwards'}); }
      areaPath.style.opacity = '0';
      if (reducedMotion()) {
        linePath.style.strokeDasharray = ''; linePath.style.strokeDashoffset = '';
        areaPath.style.opacity = '0.07';
        endG.style.opacity = '1';
        return;
      }
      endG.style.opacity = '0';
      var anim = drawLine(linePath, 1100);
      var done = function () { fadeIn(areaPath, 600, 0); reveal(endG, 0); };
      if (anim) anim.onfinish = function () { linePath.style.strokeDasharray = ''; linePath.style.strokeDashoffset = '0'; done(); };
      else done();
    };
    return { curPts: curPts, xy: xy };
  }

  // container = { host(el to append labels/legend into), label, total, axisLabels,
  //   current, previous (optional), formatValue, showPreviousLegend, width, height }
  function lineChart(opts) {
    var width = opts.width || GEOM.width, height = opts.height || GEOM.height;
    var wrap = document.createElement('div');
    wrap.className = 'nlg-linewrap';
    var total = null;
    // noHead: the caller already renders its own title/value header around
    // this chart (e.g. nlReportCard) -- skip ours so it isn't duplicated.
    if (!opts.noHead) {
      var head = document.createElement('div'); head.className = 'nlg-head';
      var label = document.createElement('b'); label.className = 'nlg-label'; label.textContent = opts.label || '';
      total = document.createElement('strong'); total.className = 'nlg-total num'; total.textContent = opts.total != null ? opts.total : '';
      head.appendChild(label);
      if (opts.onEdit) {
        var editBtn = document.createElement('button'); editBtn.type = 'button'; editBtn.className = 'nlg-edit'; editBtn.setAttribute('aria-label', 'Edit range');
        editBtn.innerHTML = typeof icon === 'function' ? icon('edit', 15).outerHTML : '✎';
        editBtn.onclick = opts.onEdit; head.appendChild(editBtn);
      }
      head.appendChild(total);
      wrap.appendChild(head);
    }

    var svg = el('svg');
    svg.setAttribute('class', 'nlg-svg');
    wrap.appendChild(svg);

    var axis = document.createElement('div'); axis.className = 'nlg-axis';
    wrap.appendChild(axis);

    var legend = document.createElement('div'); legend.className = 'nlg-legend';
    wrap.appendChild(legend);

    function paint(data) {
      var previous = Array.isArray(data.previous) && data.previous.length === (data.current || []).length && data.previous.every(v=>v!=null && Number.isFinite(Number(v))) ? data.previous : null;
      buildLineSvg(svg, { current: data.current, previous: previous, signed: data.signed }, width, height);
      if (data.label && !opts.noHead) label.textContent = data.label;
      if (total) total.textContent = data.total != null ? data.total : '';
      axis.innerHTML = '';
      (data.axisLabels || []).forEach(function (txt) {
        var s = document.createElement('span'); s.textContent = txt; axis.appendChild(s);
      });
      legend.innerHTML = '';
      // noLegend: a single metric plotted over time/categories (e.g. a
      // Reports trend with no period-vs-period comparison) -- a "Current
      // period" dot would be misleading when there is no "previous" to
      // contrast it with.
      if (!opts.noLegend || (previous && previous.length)) {
        var curDot = document.createElement('span'); curDot.className = 'nlg-legend-item';
        var ci=document.createElement('i');ci.className='nlg-dot nlg-dot-cur';curDot.append(ci,document.createTextNode(data.curLabel || 'Current period'));
        legend.appendChild(curDot);
      }
      if (previous && previous.length) {
        var prevDot = document.createElement('span'); prevDot.className = 'nlg-legend-item';
        var pi=document.createElement('i');pi.className='nlg-dot nlg-dot-prev';prevDot.append(pi,document.createTextNode(data.prevLabel || 'Previous period'));
        legend.appendChild(prevDot);
      }
      svg.__nlgAnimate();
    }
    paint(opts);
    wrap.nlgUpdate = paint;
    return wrap;
  }

  /* ---- Sparkline (compact, same smooth-line system, no axes) ---- */

  function sparkline(opts) {
    var width = opts.width || 72, height = opts.height || 26;
    var svg = el('svg');
    svg.setAttribute('class', 'nlg-spark');
    function paint(vals) {
      svg.innerHTML = '';
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      if (!Array.isArray(vals) || vals.length < 2 || vals.some(v=>v==null || !Number.isFinite(Number(v)))) return;
      vals = vals.map(Number);
      var scale = sharedScale([vals], {signed:true});
      // Full chart's 32px padding inverted a 26px sparkline's Y-axis.
      // Use separate compact bounds; no endpoint, area, grid or fake points.
      var points = vals.map(function(v,i) {
        return [2 + i * (width - 4) / (vals.length - 1), 2 + (1 - (v-scale.min)/scale.span) * (height-4)];
      });
      var path = el('path', {d:smoothPath(points),'class':'nlg-cur-line',fill:'none'});
      svg.appendChild(path);
      drawLine(path,1100);
    }
    paint(opts.values);
    svg.nlgUpdate = paint;
    return svg;
  }

  /* ---- Bar chart (vertical or horizontal growth from baseline) ---- */

  function barChart(opts) {
    var horizontal = !!opts.horizontal;
    var width = opts.width || 320, height = opts.height || (opts.items.length * 32 + 10);
    var wrap = document.createElement('div'); wrap.className = 'nlg-bars' + (horizontal ? ' nlg-bars-h' : ' nlg-bars-v');
    // Long date ranges scroll inside the graph instead of compressing columns to zero.
    if(!horizontal){wrap.style.minWidth='0';wrap.style.gridAutoColumns='minmax(52px,1fr)';}
    function paint(items) {
      wrap.innerHTML = '';
      var scale = sharedScale([items.map(x=>Number(x.value))],{signed:true});
      if(Number.isFinite(opts.max)&&opts.max>scale.max){scale.max=opts.max;scale.span=scale.max-scale.min;}
      var zero = (0-scale.min)/scale.span*100;
      items.forEach(function (it) {
        var row = document.createElement('div'); row.className = 'nlg-bar-row';
        var lbl = document.createElement('span'); lbl.className = 'nlg-bar-label'; if(it.label&&it.label.nodeType)lbl.appendChild(it.label);else lbl.textContent = it.label == null ? '' : String(it.label); lbl.title=lbl.textContent;
        var track = document.createElement('span'); track.className = 'nlg-bar-track';
        var fill = document.createElement('span'); fill.className = 'nlg-bar-fill' + (it.value < 0 ? ' neg' : '') + (['red','orange','green','gray'].includes(it.tone)?' tone-'+it.tone:'');
        var pct = Math.abs(Number(it.value))/scale.span*100;
        var start = it.value < 0 ? zero-pct : zero;
        var pos = horizontal?'left':'bottom', prop = horizontal?'width':'height';
        fill.style[pos]=start+'%'; fill.style[prop]=pct+'%';
        if(scale.min<0){var base=document.createElement('i');base.className='nlg-bar-zero';base.style[pos]=zero+'%';track.appendChild(base);}
        track.appendChild(fill);
        var val = document.createElement('b'); val.className = 'nlg-bar-value num'; val.textContent = it.formatted != null ? it.formatted : it.value;
        row.appendChild(lbl); row.appendChild(track); row.appendChild(val);
        wrap.appendChild(row);
        if (fill.animate && !reducedMotion()) {
          fill.style.transformOrigin = horizontal ? (it.value<0?'right center':'left center') : (it.value<0?'center top':'center bottom');
          var initial=horizontal?'scaleX(0)':'scaleY(0)';
          fill.animate([{transform:initial},{transform:'none'}],{duration:750,easing:'cubic-bezier(.22,.9,.3,1)',fill:'backwards'});
        }
      });
    }
    paint(opts.items);
    wrap.nlgUpdate = paint;
    return wrap;
  }

  /* ---- Donut chart ---- */

  function donut(opts) {
    var size = opts.size || 120, r = size / 2 - size * 0.113, cx = size / 2, cy = size / 2;
    var circumference = 2 * Math.PI * r;
    var svg = el('svg'); svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size); svg.setAttribute('class', 'nlg-donut'); svg.setAttribute('aria-hidden', 'true');
    function paint(segments) {
      svg.innerHTML = '';
      svg.appendChild(el('circle', { cx: cx, cy: cy, r: r, fill: 'none', class: 'nlg-donut-track', 'stroke-width': size * 0.108 }));
      var total = segments.reduce(function (a, s) { return a + Math.max(0, Number(s.value) || 0); }, 0) || 1;
      var acc = 0;
      var arcs = segments.map(function (s) {
        var frac = Math.max(0, Number(s.value) || 0) / total;
        var dash = (frac * circumference).toFixed(1) + ' ' + circumference.toFixed(1);
        var off = (-acc * circumference).toFixed(1);
        acc += frac;
        var c = el('circle', { cx: cx, cy: cy, r: r, fill: 'none', stroke: s.color, 'stroke-width': size * 0.108, 'stroke-dasharray': dash, 'stroke-dashoffset': off, transform: 'rotate(-90 ' + cx + ' ' + cy + ')', class: 'nlg-donut-seg' });
        svg.appendChild(c);
        return c;
      });
      if (!reducedMotion() && svg.animate) {
        arcs.forEach(function (c) {
          var dash = c.getAttribute('stroke-dasharray');
          c.style.strokeDasharray = '0 ' + circumference.toFixed(1);
          c.animate([{ strokeDasharray: '0 ' + circumference.toFixed(1) }, { strokeDasharray: dash }], { duration: 900, easing: 'ease-out', fill: 'forwards' })
            .onfinish = function () { c.style.strokeDasharray = dash; };
        });
      }
    }
    paint(opts.segments);
    svg.nlgUpdate = paint;
    return svg;
  }

  /* ---- Skeleton / shimmer (first-load state, spec section 9) ---- */

  function skeleton(opts) {
    var wrap = document.createElement('div');
    wrap.className = 'nlg-skeleton nlg-skeleton-' + (opts.kind || 'line');
    wrap.style.height = (opts.height || 120) + 'px';
    wrap.setAttribute('aria-hidden', 'true');
    return wrap;
  }

  // Shared read-only report refresh lifecycle. Keep the last successful view
  // during refresh; a new request invalidates all earlier responses.
  function refreshController(host, load) {
    var row = h('div', {class:'nlg-refresh-row'});
    var status = h('span', {class:'nlg-refresh-status', role:'status','aria-live':'polite'});
    var button = h('button', {type:'button',class:'nlg-refresh-btn','aria-label':t('Refresh'),title:t('Refresh'),onclick:()=>{if(!button.disabled)load();}}, icon('refresh',18));
    row.append(status,button);
    var generation = 0, last = null;
    function current(token) { return token.id === generation && host.isConnected; }
    function settled() { button.disabled=false;button.removeAttribute('aria-busy');host.removeAttribute('aria-busy'); }
    return {node:row,current:current,
      begin(label) {
        var token={id:++generation,label:label};
        button.disabled=true;button.setAttribute('aria-busy','true');host.setAttribute('aria-busy','true');
        host.inert = true;
        status.textContent=last===null?t('Loading'):t('Refreshing')+' · '+t('Showing')+' '+last;
        if(last===null)host.replaceChildren(skeleton({height:120}));
        return token;
      },
      success(token) {
        if(!current(token))return;
        last=token.label;settled();host.inert=false;status.textContent=t('Updated')+' · '+last;
      },
      fail(token,error) {
        if(!current(token))return;
        settled();host.inert=last!==null && last!==token.label;
        status.textContent=t('Refresh failed')+(last===null?'':' · '+t('Showing')+' '+last);
        if(last===null)host.replaceChildren(h('p',{class:'muted pv-note'},error?.message || t('Could not load')));
      }
    };
  }

  global.NLG = {
    refreshController: refreshController,
    lineChart: lineChart,
    sparkline: sparkline,
    barChart: barChart,
    donut: donut,
    skeleton: skeleton,
    sharedScale: sharedScale,
    dailySeries: dailySeries,
    shiftDay: shiftDay,
    smoothPath: smoothPath,
    reducedMotion: reducedMotion,
  };
})(window);
