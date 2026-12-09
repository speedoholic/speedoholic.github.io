/* Renders the InBody chart and table on /fitness/ from assets/scans.json */

(function () {
  var SVG_NS = "http://www.w3.org/2000/svg";

  // geometry, in viewBox units
  var W = 360, H = 318;
  var LEFT = 42, RIGHT = 312;
  var M_TOP = 16, M_BOT = 200;    // main panel
  var S_TOP = 252, S_BOT = 300;   // skeletal-muscle strip

  var FAT_LO = 15, FAT_HI = 40;   // body-fat axis
  var KG_LO = 60, KG_HI = 100;    // weight axis
  var SM_LO = 31.5, SM_HI = 35;   // muscle axis

  function el(name, attrs) {
    var n = document.createElementNS(SVG_NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function dayCount(iso) {
    var p = iso.split("-");
    return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000;
  }

  function draw(svg, rows) {
    var t0 = dayCount(rows[0].date);
    var span = Math.max(dayCount(rows[rows.length - 1].date) - t0, 1);

    function xOf(d) { return LEFT + (dayCount(d) - t0) / span * (RIGHT - LEFT); }
    function yFat(v) { return M_TOP + (FAT_HI - v) / (FAT_HI - FAT_LO) * (M_BOT - M_TOP); }
    function yKg(v) { return M_TOP + (KG_HI - v) / (KG_HI - KG_LO) * (M_BOT - M_TOP); }
    function ySm(v) { return S_TOP + (SM_HI - v) / (SM_HI - SM_LO) * (S_BOT - S_TOP); }

    var fatPts = rows.map(function (r) { return [xOf(r.date), yFat(r.fat)]; });
    var kgPts = rows.map(function (r) { return [xOf(r.date), yKg(r.weight)]; });
    var smPts = rows.map(function (r) { return [xOf(r.date), ySm(r.muscle)]; });

    function path(pts) {
      return pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    }

    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label",
      "Fourteen InBody scans: body fat falls from " + rows[0].fat + " to " + rows[rows.length - 1].fat +
      " percent, weight from " + rows[0].weight + " to " + rows[rows.length - 1].weight + " kilograms.");

    var gradient = el("linearGradient", { id: "fade", x1: "0", y1: "0", x2: "0", y2: "1" });
    gradient.appendChild(el("stop", { offset: "0%", "stop-color": "#0f7a5a", "stop-opacity": "0.15" }));
    gradient.appendChild(el("stop", { offset: "100%", "stop-color": "#0f7a5a", "stop-opacity": "0" }));
    var defs = el("defs", {});
    defs.appendChild(gradient);
    svg.appendChild(defs);

    // shaded area under the body-fat line
    var area = path(fatPts) + " L" + fatPts[fatPts.length - 1][0].toFixed(1) + " " + M_BOT +
      " L" + fatPts[0][0].toFixed(1) + " " + M_BOT + " Z";
    svg.appendChild(el("path", { d: area, fill: "url(#fade)" }));

    // gridlines and axis labels
    [20, 25, 30, 35, 40].forEach(function (v) {
      var y = yFat(v);
      svg.appendChild(el("line", { x1: LEFT, y1: y.toFixed(1), x2: RIGHT, y2: y.toFixed(1), stroke: "#e6e2da", "stroke-width": "1", "stroke-dasharray": "3 4" }));
      var t = el("text", { x: LEFT - 5, y: (y + 3).toFixed(1), "font-size": "8", fill: "#9aa3a7", "text-anchor": "end" });
      t.textContent = v + "%";
      svg.appendChild(t);
    });
    [70, 80, 90].forEach(function (v) {
      var t = el("text", { x: RIGHT + 5, y: (yKg(v) + 3).toFixed(1), "font-size": "8", fill: "#9aa3a7" });
      t.textContent = v;
      svg.appendChild(t);
    });

    // series
    svg.appendChild(el("polyline", {
      points: kgPts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "),
      fill: "none", stroke: "#2f4858", "stroke-width": "1.9", "stroke-linejoin": "round", "stroke-linecap": "round", opacity: "0.8"
    }));
    svg.appendChild(el("polyline", {
      points: fatPts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "),
      fill: "none", stroke: "#0f7a5a", "stroke-width": "2.4", "stroke-linejoin": "round", "stroke-linecap": "round"
    }));

    kgPts.forEach(function (p) {
      svg.appendChild(el("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: "2.1", fill: "#fff", stroke: "#2f4858", "stroke-width": "1.2", opacity: "0.8" }));
    });
    fatPts.forEach(function (p) {
      svg.appendChild(el("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: "2.4", fill: "#fff", stroke: "#0f7a5a", "stroke-width": "1.6" }));
    });

    // end labels, offset in opposite directions so they never collide
    var lastFat = fatPts[fatPts.length - 1];
    var lastKg = kgPts[kgPts.length - 1];
    svg.appendChild(el("circle", { cx: lastFat[0].toFixed(1), cy: lastFat[1].toFixed(1), r: "3.4", fill: "#0f7a5a" }));
    var fl = el("text", { x: (lastFat[0] - 4).toFixed(1), y: (lastFat[1] + 15).toFixed(1), "font-size": "9", "font-weight": "600", fill: "#0f7a5a", "text-anchor": "end" });
    fl.textContent = rows[rows.length - 1].fat + "%";
    svg.appendChild(fl);

    var wl = el("text", { x: (lastKg[0] - 6).toFixed(1), y: (lastKg[1] - 9).toFixed(1), "font-size": "9", "font-weight": "600", fill: "#2f4858", "text-anchor": "end" });
    wl.textContent = rows[rows.length - 1].weight.toFixed(1) + " kg";
    svg.appendChild(wl);

    // x axis ticks
    var tickLabels = { 0: "Dec '25", 3: "Jan", 5: "Mar", 8: "Jun", 10: "Sep", 11: "Oct" };
    var tickIdx = [0, 3, 5, 8, 10, 11, rows.length - 1];
    tickIdx.forEach(function (i) {
      if (i >= rows.length) return;
      var label = tickLabels[i];
      if (!label) {
        var d = new Date(rows[i].date + "T00:00:00Z");
        label = d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" });
      }
      if (i === rows.length - 1) label = "Dec '26";
      var t = el("text", { x: xOf(rows[i].date).toFixed(1), y: M_BOT + 16, "font-size": "8", fill: "#889195", "text-anchor": "middle" });
      t.textContent = label;
      svg.appendChild(t);
    });

    // muscle strip
    var cap = el("text", { x: LEFT, y: S_TOP - 8, "font-size": "8", fill: "#9aa3a7", "letter-spacing": "0.4" });
    cap.textContent = "SKELETAL MUSCLE · kg";
    svg.appendChild(cap);

    [32, 34].forEach(function (v) {
      svg.appendChild(el("line", { x1: LEFT, y1: ySm(v).toFixed(1), x2: RIGHT, y2: ySm(v).toFixed(1), stroke: "#efe9dc", "stroke-width": "1", "stroke-dasharray": "2 4" }));
      var t = el("text", { x: RIGHT + 5, y: (ySm(v) + 3).toFixed(1), "font-size": "8", fill: "#c9b48f" });
      t.textContent = v;
      svg.appendChild(t);
    });

    svg.appendChild(el("polyline", {
      points: smPts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "),
      fill: "none", stroke: "#c98a2b", "stroke-width": "1.9", "stroke-linejoin": "round", "stroke-linecap": "round"
    }));
    smPts.forEach(function (p) {
      svg.appendChild(el("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: "2.1", fill: "#fff", stroke: "#c98a2b", "stroke-width": "1.4" }));
    });

    var lastSm = smPts[smPts.length - 1];
    var sl = el("text", { x: (lastSm[0] - 8).toFixed(1), y: (lastSm[1] + 13).toFixed(1), "font-size": "9", "font-weight": "600", fill: "#c98a2b", "text-anchor": "end" });
    sl.textContent = rows[rows.length - 1].muscle.toFixed(1);
    svg.appendChild(sl);
  }

  function fillTable(tbody, rows) {
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      [r.date, r.weight.toFixed(1), r.fat.toFixed(1) + "%", r.fatMass.toFixed(1), r.muscle.toFixed(1), r.score]
        .forEach(function (v) {
          var td = document.createElement("td");
          td.textContent = v;
          tr.appendChild(td);
        });
      tbody.appendChild(tr);
    });
  }

  fetch("/assets/scans.json")
    .then(function (r) { return r.json(); })
    .then(function (rows) {
      var svg = document.getElementById("scans-chart");
      if (svg) draw(svg, rows);
      var tbody = document.getElementById("scans-body");
      if (tbody) fillTable(tbody, rows);
    })
    .catch(function (err) {
      console.error("scan data failed to load", err);
    });
})();