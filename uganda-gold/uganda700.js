(() => {
  "use strict";

  const IN = [
    "DR Congo",
    "Tanzania",
    "Zimbabwe",
    "Burkina Faso",
    "Mozambique",
    "South Africa",
    "Mali",
    "Gambia",
    "Kenya",
    "Ghana",
    "Namibia",
    "Domestic production",
  ];
  const OUT = ["UAE", "India", "Hong Kong"];
  const ALL = IN.concat(OUT);
  const N = null,
    Z = 0;
  // values in order of ALL; null = not reported, 0 = reported as zero
  const RAW = {
    uganda: {
      2020: [
        N,
        590e6,
        200e6,
        N,
        N,
        N,
        N,
        210e6,
        240e6,
        N,
        150e6,
        102977,
        1.82e9,
        N,
        N,
      ],
      2021: [
        N,
        500e6,
        230e6,
        60e6,
        N,
        N,
        N,
        140e6,
        80e6,
        N,
        N,
        N,
        1.03e9,
        N,
        N,
      ],
      2022: [4145837, N, 200e6, N, N, N, N, N, N, N, N, 102614, N, N, N],
      2023: [
        3498915,
        1.05e9,
        N,
        110e6,
        180e6,
        130e6,
        N,
        N,
        N,
        230e6,
        N,
        113050,
        1.31e9,
        640e6,
        290e6,
      ],
      2024: [
        N,
        1.25e9,
        N,
        430e6,
        360e6,
        400e6,
        360e6,
        N,
        N,
        N,
        N,
        N,
        2.53e9,
        350e6,
        480e6,
      ],
    },
    partners: {
      2020: [
        188093,
        28936406,
        127193890,
        Z,
        Z,
        Z,
        Z,
        Z,
        Z,
        Z,
        Z,
        102977,
        1.65e9,
        N,
        N,
      ],
      2021: [184984, 5601199, 4154911, Z, Z, Z, Z, Z, Z, Z, Z, N, 1.99e9, N, N],
      2022: [
        148676,
        3463223,
        Z,
        Z,
        Z,
        Z,
        Z,
        Z,
        Z,
        Z,
        Z,
        102614,
        1.19e9,
        420e6,
        310e6,
      ],
      2023: [N, Z, Z, Z, Z, Z, Z, Z, Z, Z, Z, 113050, 900e6, 780e6, 390e6],
      2024: [N, Z, Z, Z, Z, Z, Z, Z, Z, Z, Z, N, N, 340e6, 490e6],
    },
    adjusted: {
      all: [
        7644752, 3.39e9, 630e6, 600e6, 540e6, 530e6, 360e6, 350e6, 320e6, 230e6,
        150e6, 318641, 10.55e9, 2.54e9, 1.96e9,
      ],
    },
  };
  const YEARS = [2020, 2021, 2022, 2023, 2024];
  const SOURCES = [
    {
      id: "uganda",
      name: "Uganda’s declarations",
      short: "Declared by Uganda",
      note: "What Uganda itself declared: gold imported from each country and gold exported to each destination.",
    },
    {
      id: "partners",
      name: "Trading partners’ declarations",
      short: "Declared by trading partners",
      note: "Mirror data: what Uganda’s suppliers say they exported to Uganda, and what the buyers say they imported from Uganda.",
    },
    {
      id: "adjusted",
      name: "Adjusted for discrepancies",
      short: "Adjusted for discrepancies",
      note: "Figures adjusted for discrepancies between the two sources.",
    },
  ];
  // build all-years totals for per-year sources
  for (const s of ["uganda", "partners"]) {
    const a = ALL.map((_, i) => {
      let v = 0,
        any = false,
        zero = false;
      for (const y of YEARS) {
        const x = RAW[s][y][i];
        if (x === null) continue;
        if (x > 0) {
          v += x;
          any = true;
        } else zero = true;
      }
      return any ? v : zero ? 0 : null;
    });
    RAW[s].all = a;
  }
  function get(src, yr) {
    const d = RAW[src][yr];
    return d || null;
  }

  const COL = {
    drc: ["#B0453A", "#F6DDD8", "#8E2B20", "#8E2B20"],
    afr: ["#C08A28", "#F3E4C4", "#1C1B19", "#1C1B19"],
    dom: ["#8F8B83", "#E6E4E0", "#77736B", "#77736B"],
    out: ["#1C1B19", "#EFEDE8", "#1C1B19", "#1C1B19"],
  };
  const colOf = (n) =>
    n === "DR Congo"
      ? COL.drc
      : n === "Domestic production"
        ? COL.dom
        : OUT.includes(n)
          ? COL.out
          : COL.afr;
  const nf = (x, d) =>
    x
      .toFixed(d)
      .replace(/\.0+$/, "")
      .replace(/(\.\d*?)0+$/, "$1"); // drop trailing zeros: 630.0 -> 630
  function fmt(v) {
    if (v === null) return "not reported";
    if (v === 0) return "$0 declared";
    if (v >= 1e9) return "$" + nf(v / 1e9, 2) + "B";
    if (v >= 1e6) return "$" + nf(v / 1e6, 1) + "M";
    if (v >= 1e3) return "$" + nf(v / 1e3, 1) + "K";
    return "$" + v;
  }
  const fmtT = (v) =>
    v >= 1e9
      ? "$" + nf(v / 1e9, 2) + "B"
      : v >= 1e6
        ? "$" + nf(v / 1e6, 1) + "M"
        : "$" + Math.round(v).toLocaleString("en-US");

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("chart");
  const mobileSvg = document.getElementById("chart-mobile");
  const chartViewport = document.querySelector(".chart-viewport");
  const mobileLayout = window.matchMedia("(max-width: 699px)");
  function el(t, a, p) {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    (p || svg).appendChild(e);
    return e;
  }
  const F = 'franklin-gothic-urw, "Libre Franklin", sans-serif';
  const TOP = 24,
    STEP = (530 - 24) / 11,
    CY = 277,
    LX = 184,
    RX = 540,
    SQ = 1.25; // SQ: squares drawn 25% larger than their pipe, as the nearer face
  const inY = (i) => TOP + i * STEP,
    outY = [CY - 96, CY + 8, CY + 106];
  const RMAX = 34,
    RMIN = 4,
    RAD = (v) => (v > 0 ? Math.sqrt(v / 10.55e9) * RMAX : 0); // bubble area ∝ value, same scale in every view; flow width = bubble diameter
  const flows = {},
    vals = {},
    labs = {},
    bubs = {};
  let shareT;
  // texture: a fine speckle eroded out of the marks, like ink on uncoated paper
  const fdef = el("defs", {});
  fdef.innerHTML =
    '<filter id="ink" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1400" height="1100" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.5 1.68" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>';
  // pipes: tapered, see-through ribbons. Narrow and faint near Uganda (far away), widening to full size at the square (close up).
  // Each side is drawn in one group: thin outlines first, fills on top, then one opacity for the group,
  // so overlapping pipes merge and only the outer edge keeps its hairline. A gradient mask fades them into the distance.
  const UX = 362; // where flows meet inside Uganda
  const gdefs = el("defs", {});
  gdefs.innerHTML = `<linearGradient id="fadeL" gradientUnits="userSpaceOnUse" x1="${LX}" y1="0" x2="${UX}" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>
<linearGradient id="fadeR" gradientUnits="userSpaceOnUse" x1="${RX}" y1="0" x2="${UX}" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>
<mask id="mL" maskUnits="userSpaceOnUse" x="-50" y="-100" width="1200" height="1100"><rect x="-50" y="-100" width="1200" height="1100" fill="url(#fadeL)"/></mask>
<mask id="mR" maskUnits="userSpaceOnUse" x="-50" y="-100" width="1200" height="1100"><rect x="-50" y="-100" width="1200" height="1100" fill="url(#fadeR)"/></mask>`;
  const gIn = el("g", { opacity: 0.88, mask: "url(#mL)", filter: "url(#ink)" }),
    gOut = el("g", { opacity: 0.8, mask: "url(#mR)", filter: "url(#ink)" }),
    gDrc = el("g", { opacity: 0.95, filter: "url(#ink)" });
  const gInF = el("g", {}, gIn),
    gInL = el("g", {}, gIn),
    gOutF = el("g", {}, gOut),
    gOutL = el("g", {}, gOut); // faces, then the four edge lines on top
  const CTRL = {};
  IN.forEach((n, i) => {
    const y = inY(i);
    CTRL[n] = [
      [LX, y],
      [278, y],
      [278, CY],
      [UX, CY],
    ];
  });
  OUT.forEach((n, i) => {
    const y = outY[i];
    CTRL[n] = [
      [RX, y],
      [456, y],
      [462, CY],
      [UX, CY],
    ];
  }); // listed from the square towards Uganda
  // pipes start at the square's centre; their two edges are pinned to opposite corners of the square (see ribbon)
  const bz = (P, t) => {
    const u = 1 - t;
    return [0, 1].map(
      (k) =>
        u * u * u * P[0][k] +
        3 * u * u * t * P[1][k] +
        3 * u * t * t * P[2][k] +
        t * t * t * P[3][k],
    );
  };
  const bd = (P, t) => {
    const u = 1 - t;
    return [0, 1].map(
      (k) =>
        3 * u * u * (P[1][k] - P[0][k]) +
        6 * u * t * (P[2][k] - P[1][k]) +
        3 * t * t * (P[3][k] - P[2][k]),
    );
  };
  const FAR = 0.28; // size at the far (Uganda) end, as a share of the square's side
  // square tube in perspective: every cross-section is a square facing the viewer, shrinking as it recedes towards Uganda.
  // The four corners trace the tube's four edges; at the near end they land exactly on the four corners of the exit square.
  function tube(P, fw, S) {
    S = S || fw / 2;
    /* S: half-side of the exit square; the pipe flares out to meet it */ const N = 40,
      C = [[], [], [], []],
      sg = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]; // TL, TR, BR, BL
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        [x, y] = bz(P, t),
        [dx, dy] = bd(P, t),
        L = Math.hypot(dx, dy) || 1,
        T = [dx / L, dy / L],
        Nn = [-dy / L, dx / L],
        h = Math.max(0.5, S / (1 + (1 / FAR - 1) * t)); // perspective: the tube is exactly the square at the exit and shrinks with distance, fast at first then slower
      // corners in the path's own frame (along it and across it), so every edge is a smooth offset of the curve
      sg.forEach(([sx, sy], k) => {
        const f = sx > 0 ? h : 0; // back corners sit behind the square, so they never poke out past it
        C[k].push([
          x + f * T[0] + sy * h * Nn[0],
          y + f * T[1] + sy * h * Nn[1],
        ]);
      });
    }
    const pts = (a) =>
      a.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L");
    const face = (a, b) =>
      "M" + pts(C[a]) + "L" + pts(C[b].slice().reverse()) + "Z";
    return {
      faces: [face(3, 2), face(0, 3), face(1, 2), face(0, 1)], // bottom, left, right, top (top drawn last)
      edges: C.map((c) => "M" + pts(c)),
    };
  }
  const TFACE = {
    afr: Array(4).fill("#C4923A"),
    dom: Array(4).fill("#A19D96"),
    out: Array(4).fill("#2E2B27"),
  }; // one even tone, no internal facets
  const TEDGE = { afr: "#7E5A14", dom: "#6E6A63", out: "#000" };
  const tF = {},
    tE = {};
  ALL.forEach((n) => {
    const out = OUT.includes(n),
      k = n === "Domestic production" ? "dom" : out ? "out" : "afr",
      d = `M ${CTRL[n][0][0]} ${CTRL[n][0][1]} C ${CTRL[n][1].join(" ")}, ${CTRL[n][2].join(" ")}, ${CTRL[n][3].join(" ")}`;
    flows[n] = el(
      "path",
      { class: "flow", d, fill: "none", stroke: colOf(n)[0] },
      n === "DR Congo" ? gDrc : gInF,
    );
    flows[n].style.strokeWidth = 0;
    if (n === "DR Congo") return;
    const gf = el(
        "g",
        { class: "tube", id: "tf" + ALL.indexOf(n) },
        out ? gOutF : gInF,
      ),
      ge = el("g", { "data-n": n }, out ? gOutL : gInL);
    tF[n] = TFACE[k].map((c) => el("path", { class: "rib", fill: c }, gf));
    tE[n] = [0, 1, 2, 3].map(() =>
      el(
        "path",
        { class: "rib", fill: "none", stroke: TEDGE[k], "stroke-width": 0.9 },
        ge,
      ),
    );
  });
  // hide each tube's edge lines wherever another tube covers them, so merged areas stay clean
  {
    const md = el("defs", {});
    el("filter", { id: "toBlack" }, md).innerHTML =
      '<feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/>';
    document.querySelectorAll("g[data-n]").forEach((ge) => {
      const n = ge.dataset.n,
        side = OUT.includes(n) ? OUT : IN,
        i = ALL.indexOf(n);
      const m = el(
        "mask",
        {
          id: "me" + i,
          maskUnits: "userSpaceOnUse",
          x: -50,
          y: -100,
          width: 1200,
          height: 1100,
        },
        md,
      );
      el(
        "rect",
        { x: -50, y: -100, width: 1200, height: 1100, fill: "#fff" },
        m,
      );
      const g = el("g", { filter: "url(#toBlack)" }, m);
      side.forEach((o) => {
        if (o === n || o === "DR Congo") return;
        el("use", { href: "#tf" + ALL.indexOf(o) }, g);
      });
      ge.setAttribute("mask", `url(#me${i})`);
    });
  }
  // thick dotted line: DR Congo figures are volatile and uncertain
  flows["DR Congo"].setAttribute("stroke-linecap", "round");
  flows["DR Congo"].setAttribute("stroke-dasharray", "0.01 10");
  // Uganda node
  const UGD =
    "M661.7,500.5L657.0,500.5L649.1,500.5L641.3,500.5L633.6,500.5L625.7,500.5L617.9,500.5L610.0,500.5L602.3,500.5L594.5,500.5L586.6,500.5L578.8,500.5L570.9,500.5L563.2,500.5L555.4,500.5L547.5,500.5L539.8,500.5L532.0,500.5L527.3,500.5L526.5,500.3L525.9,500.1L522.9,500.7L519.9,502.6L516.5,503.5L513.1,503.1L512.6,503.3L510.8,503.2L508.3,503.2L506.1,503.6L504.4,505.4L502.5,508.2L499.3,511.5L496.8,514.4L494.7,516.6L489.8,520.0L487.1,521.0L485.9,520.8L485.1,520.2L483.5,515.8L482.5,515.1L473.0,517.3L471.6,517.4L471.8,516.0L471.1,505.7L471.0,499.3L472.3,495.4L472.9,490.8L473.0,486.8L474.8,480.0L474.2,475.9L476.4,461.4L477.0,459.1L477.8,452.1L479.2,450.0L480.5,449.2L482.1,444.9L485.2,438.0L487.4,434.5L487.0,426.8L487.3,421.6L487.8,420.4L492.3,418.5L498.3,413.7L500.7,408.0L504.4,404.4L511.2,402.0L511.3,402.0L531.7,382.5L541.2,372.0L545.3,366.6L545.5,364.7L546.3,362.1L544.5,360.2L542.6,358.3L542.0,356.7L540.3,355.9L537.7,355.9L536.1,354.7L534.4,352.4L532.5,350.9L526.7,351.0L522.2,348.6L522.2,345.3L524.1,338.8L527.4,331.3L527.6,329.3L527.1,327.6L526.3,326.1L524.8,324.5L523.3,322.8L524.4,317.4L526.7,312.2L528.4,309.6L530.1,306.7L529.5,304.3L527.1,303.1L528.4,300.7L531.1,296.8L536.3,292.8L540.9,290.1L543.9,290.1L549.9,292.2L555.3,294.7L558.3,294.9L561.8,293.8L569.2,289.4L570.9,290.8L573.2,293.5L575.5,297.9L580.3,300.0L582.5,301.4L584.1,301.8L585.0,301.4L586.8,297.9L588.8,296.0L592.9,293.6L601.6,291.7L607.8,291.1L610.5,290.7L614.9,289.5L621.9,285.9L628.8,290.6L636.3,291.5L643.5,291.4L645.8,290.1L647.0,289.0L654.6,281.4L664.9,271.0L671.8,285.6L674.1,286.4L673.7,287.7L673.3,288.9L677.7,292.4L683.2,294.3L685.1,296.0L685.4,298.0L683.5,306.5L683.9,308.9L685.6,317.4L688.9,319.4L691.9,328.0L697.8,331.6L698.6,332.6L700.0,336.8L701.7,341.3L703.2,342.4L704.0,342.7L705.7,347.5L704.7,350.2L706.2,358.5L708.4,365.8L708.9,374.6L709.0,378.5L708.9,380.9L708.4,384.3L707.3,386.2L705.4,388.1L703.3,391.0L701.6,394.2L700.5,395.8L701.3,400.5L701.1,401.7L700.6,402.3L697.9,403.1L694.5,404.4L692.4,405.6L689.6,408.1L687.2,410.6L684.0,418.3L678.8,424.3L678.0,426.3L673.1,429.9L670.9,434.2L669.5,439.6L667.6,443.5L663.5,448.8L662.5,457.2L662.7,473.9L661.6,492.9L661.7,500.5Z";
  el("path", {
    transform: `translate(${UX + 4},${CY}) scale(.62) translate(-594,-400)`,
    d: UGD,
    fill: "#34312C",
    stroke: "#34312C",
    "stroke-width": 2,
    "stroke-linejoin": "round",
  }); // solid backing: nothing shows through
  el("path", {
    filter: "url(#ink)",
    transform: `translate(${UX + 4},${CY}) scale(.62) translate(-594,-400)`,
    d: UGD,
    fill: "#1C1B19",
    stroke: "#1C1B19",
    "stroke-width": 2,
    "stroke-linejoin": "round",
  }); // Uganda outline, Natural Earth 1:50m
  const ut = (y, size, wt, fill, txt) => {
    const e = el("text", {
      x: UX + 8,
      y,
      "text-anchor": "middle",
      "font-size": size,
      "font-weight": wt,
      fill,
      "font-family": F,
    });
    if (txt) e.textContent = txt;
    return e;
  };
  ut(CY + 6, 16, 700, "#fff", "UGANDA").setAttribute("letter-spacing", "1.5");
  // country bubbles and labels
  function card(n, cx, y, left) {
    const c = colOf(n),
      g = el("g", { class: "bub" }, bubLayer),
      drc = n === "DR Congo";
    const back = el("rect", { x: cx, y, width: 0, height: 0, fill: "#fff" }, g); // solid backing so the pipe never shows through the speckle
    bubs[n] = el(
      "rect",
      {
        x: cx,
        y,
        width: 0,
        height: 0,
        "data-cx": cx,
        "data-cy": y,
        "fill-opacity": 1,
        filter: "url(#ink)",
      },
      g,
    );
    bubs[n].back = back; // square pipe mouth; side = flow width
    const lg = (labs[n] = el("g", { class: "lab" }, g)),
      tx = left ? 24 : cx + 10;
    el(
      "text",
      {
        x: tx,
        y: y - 3,
        "font-size": 15,
        "font-weight": drc ? 900 : 700,
        fill: c[2],
        "font-family": F,
      },
      lg,
    ).textContent = n;
    vals[n] = el(
      "text",
      {
        x: tx,
        y: y + 13,
        "font-size": 13.5,
        "font-weight": drc ? 700 : 500,
        fill: c[3],
        "font-family": F,
      },
      lg,
    );
    g.addEventListener("mousemove", (e) => showTip(e, n));
    g.addEventListener("mouseleave", hideTip);
    for (const p of [flows[n], ...(tF[n] || [])])
      if (p) {
        p.addEventListener("mousemove", (e) => showTip(e, n));
        p.addEventListener("mouseleave", hideTip);
      }
  }
  const bubLayer = el("g", {});
  // DR Congo annotation: points from open space to the red line
  const drcP = flows["DR Congo"],
    drcPt = (() => {
      const L = drcP.getTotalLength();
      let best = null;
      for (let i = 0; i <= 200; i++) {
        const p = drcP.getPointAtLength((L * i) / 200);
        if (!best || Math.abs(p.y - 92) < Math.abs(best.y - 92)) best = p;
      }
      return best;
    })();
  const annG = el("g", {});
  el(
    "path",
    {
      d: `M ${drcPt.x + 48} ${drcPt.y - 14} C ${drcPt.x + 30} ${drcPt.y - 14}, ${drcPt.x + 16} ${drcPt.y - 9}, ${drcPt.x + 5} ${drcPt.y - 1}`,
      fill: "none",
      stroke: "#8E2B20",
      "stroke-width": 1.2,
    },
    annG,
  );
  {
    const tx = el(
      "text",
      {
        x: drcPt.x + 53,
        y: drcPt.y - 10,
        "font-size": 13,
        "font-weight": 700,
        fill: "#8E2B20",
        "font-family": F,
      },
      annG,
    );
    shareT = el("tspan", {}, tx);
    const l2 = el("tspan", { x: drcPt.x + 53, dy: 15, "font-weight": 500 }, tx);
    l2.textContent = "of reported";
    const l3 = el("tspan", { x: drcPt.x + 53, dy: 15, "font-weight": 500 }, tx);
    l3.textContent = "inflow";
    shareT.l3 = l3;
    shareT.l2 = l2;
  }
  // column headings
  el("text", {
    x: 24,
    y: -10,
    "font-size": 12,
    "font-weight": 700,
    "letter-spacing": "1.4",
    fill: "#B07D1E",
    "font-family": F,
  }).textContent = "INFLOW / IMPORTS";
  el("text", {
    x: RX - 42,
    y: -10,
    "font-size": 12,
    "font-weight": 700,
    "letter-spacing": "1.4",
    fill: "#1C1B19",
    "font-family": F,
  }).textContent = "OUTFLOW / EXPORTS";
  IN.forEach((n, i) => card(n, LX, inY(i), true));
  OUT.forEach((n, i) => card(n, RX, outY[i], false));
  // summary: full-width bars; declared outflow spans the whole width, inflow is drawn against it, the hatched red part is the unexplained gap
  const BX = 392,
    BW = 284,
    R1 = 466,
    R2 = 492,
    BH = 20; // summary sits in the open space bottom right, under the exports
  const sumG = el("g", {});
  const defs = el("defs", {}, sumG),
    pat = el(
      "pattern",
      {
        id: "hatch",
        width: 7,
        height: 7,
        patternUnits: "userSpaceOnUse",
        patternTransform: "rotate(45)",
      },
      defs,
    );
  el("rect", { width: 7, height: 7, fill: "#F6DDD8" }, pat);
  el(
    "line",
    { x1: 0, y1: 0, x2: 0, y2: 7, stroke: "#96392E", "stroke-width": 2.2 },
    pat,
  );
  const barIn = el(
    "rect",
    {
      opacity: 0.82,
      filter: "url(#ink)",
      class: "seg",
      x: BX,
      y: R1,
      height: BH,
      width: 0,
      fill: "#C08A28",
    },
    sumG,
  );
  const barGap = el(
    "rect",
    {
      class: "seg",
      x: BX,
      y: R1 + 0.5,
      height: BH - 1,
      width: 0,
      fill: "url(#hatch)",
      stroke: "#96392E",
      "stroke-width": 1,
    },
    sumG,
  );
  const barOut = el(
    "rect",
    {
      opacity: 0.82,
      filter: "url(#ink)",
      class: "seg",
      x: BX,
      y: R2,
      height: BH,
      width: BW,
      fill: "#1C1B19",
    },
    sumG,
  );
  const lab = (x, y, an, name, col) => {
    const t = el("text", { x, y, "text-anchor": an, "font-family": F }, sumG);
    const a = el(
      "tspan",
      { "font-size": 12, "font-weight": 500, fill: "#57534A" },
      t,
    );
    a.textContent = name;
    const v = el(
      "tspan",
      { "font-size": 16, "font-weight": 700, fill: col, dx: 8 },
      t,
    );
    return v;
  };
  const inT = el("text", { x: BX, y: R1 - 9, "font-family": F }, sumG);
  const inV = el(
    "tspan",
    { "font-size": 16, "font-weight": 700, fill: "#B07D1E" },
    inT,
  );
  el(
    "tspan",
    { "font-size": 12, "font-weight": 500, fill: "#57534A", dx: 6 },
    inT,
  ).textContent = "Declared inflow";
  // gap label: two lines, right-aligned over the red end of the bar
  const gapT = el(
    "text",
    {
      x: BX + BW,
      y: R1 - 27,
      "text-anchor": "end",
      "font-family": F,
      fill: "#96392E",
    },
    sumG,
  );
  el(
    "tspan",
    { "font-size": 11.5, "font-weight": 500, "letter-spacing": "1.2" },
    gapT,
  ).textContent = "UNEXPLAINED GAP";
  const gapV = el(
    "tspan",
    { x: BX + BW, dy: 18, "font-size": 16, "font-weight": 700 },
    gapT,
  );
  const outV = lab(BX + BW, R2 + BH + 19, "end", "Declared outflow", "#1C1B19");
  function drawSummary(t) {
    const wi = t.o ? (Math.min(t.i, t.o) / t.o) * BW : 0;
    barIn.setAttribute("width", wi);
    barGap.setAttribute("x", BX + wi);
    barGap.setAttribute("width", BW - wi);
    inV.textContent = fmtT(t.i);
    outV.textContent = fmtT(t.o);
    gapV.textContent = fmtT(t.g) + " (" + Math.round(t.p) + "%)";
    // Keep the final glyph inside the cropped SVG edge with either font set.
    for (const label of [gapT, outV.parentNode]) {
      const bounds = label.getBBox();
      const overflow = Math.max(0, bounds.x + bounds.width - (BX + BW));
      label.setAttribute("transform", `translate(${-overflow},0)`);
    }
  }

  let S = "uganda",
    Y = "all";
  function totals(d) {
    let i = 0,
      o = 0;
    IN.forEach((n, k) => {
      if (d[k]) i += d[k];
    });
    OUT.forEach((n, k) => {
      const v = d[IN.length + k];
      if (v) o += v;
    });
    return { i, o, g: o - i, p: o ? ((o - i) / o) * 100 : 0 };
  }
  function renderMobile(d, t) {
    // Use the actual iframe container width, as the responsive ROK map does.
    // A portrait composition keeps labels readable without an oversized canvas.
    const width = Math.round(chartViewport.getBoundingClientRect().width);
    if (!width) return;
    const height = 670;
    const nodeX = width - 48;
    const nodeY = 207;
    const importX = 154;
    const exportY = 472;
    const exportX = [width / 6, width / 2, (width * 5) / 6];
    mobileSvg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    mobileSvg.replaceChildren();

    const mobileDefs = el("defs", {}, mobileSvg);
    mobileDefs.innerHTML = `
      <linearGradient id="mobile-in" gradientUnits="userSpaceOnUse" x1="${importX}" x2="${nodeX}">
        <stop stop-color="#C08A28" stop-opacity=".8"/>
        <stop offset="1" stop-color="#C08A28" stop-opacity=".12"/>
      </linearGradient>
      <linearGradient id="mobile-dom" gradientUnits="userSpaceOnUse" x1="${importX}" x2="${nodeX}">
        <stop stop-color="#8F8B83" stop-opacity=".8"/>
        <stop offset="1" stop-color="#8F8B83" stop-opacity=".12"/>
      </linearGradient>
      <linearGradient id="mobile-out" gradientUnits="userSpaceOnUse" x1="0" y1="${exportY}" x2="0" y2="${nodeY}">
        <stop stop-color="#1C1B19" stop-opacity=".7"/>
        <stop offset="1" stop-color="#1C1B19" stop-opacity=".1"/>
      </linearGradient>
      <pattern id="mobile-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="7" height="7" fill="#F6DDD8"/>
        <path d="M0 0V7" stroke="#96392E" stroke-width="2.2"/>
      </pattern>`;
    const pipes = el("g", {}, mobileSvg);
    const markers = el("g", {}, mobileSvg);
    const text = (content, x, y, options = {}, parent = mobileSvg) => {
      const label = el(
        "text",
        {
          x,
          y,
          "font-family": F,
          "font-size": 13,
          fill: "#1C1B19",
          ...options,
        },
        parent,
      );
      label.textContent = content;
      return label;
    };
    const marker = (name, value, cx, cy, labelX, labelY, anchor = "start") => {
      const color = colOf(name);
      const radius = RAD(value);
      const small = value > 0 && radius < RMIN;
      const side = value > 0 && !small ? radius * SQ : RMIN;
      const group = el(
        "g",
        {
          class: "mobile-country",
          "data-country": name,
          tabindex: 0,
          role: "button",
          "aria-label": `${name}: ${fmt(value)}. Compare sources.`,
        },
        markers,
      );
      el(
        "rect",
        {
          x: cx - side,
          y: cy - side,
          width: side * 2,
          height: side * 2,
          fill: value > 0 && !small ? color[0] : "#fff",
          stroke: value > 0 ? (small ? color[0] : "#fff") : "#B5AFA2",
          "stroke-width": small ? 1.8 : 1.2,
          "stroke-dasharray": value === null ? "2 3" : "",
        },
        group,
      );
      text(
        name,
        labelX,
        labelY,
        { "font-weight": 700, fill: color[2], "text-anchor": anchor },
        group,
      );
      text(
        fmt(value),
        labelX,
        labelY + 16,
        {
          "font-size": 12,
          "font-weight": name === "DR Congo" ? 700 : 500,
          "font-style": value === null ? "italic" : "normal",
          fill: color[3],
          "text-anchor": anchor,
        },
        group,
      );
      // Include the gap between a square and its label in the touch target.
      const bounds = group.getBBox();
      const targetX = Math.max(0, bounds.x);
      const hitArea = el(
        "rect",
        {
          x: targetX,
          y: bounds.y,
          width: Math.min(width, bounds.x + bounds.width) - targetX,
          height: bounds.height,
          fill: "transparent",
          "aria-hidden": "true",
        },
        group,
      );
      group.insertBefore(hitArea, group.firstChild);
      const compare = (event) => {
        const box = group.getBoundingClientRect();
        showTip(
          event.clientX || event.clientY
            ? event
            : {
                clientX: box.x + box.width / 2,
                clientY: box.y + box.height / 2,
              },
          name,
        );
      };
      group.addEventListener("click", compare);
      group.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          compare(event);
        }
      });
      group.addEventListener("blur", hideTip);
    };

    text("INFLOW / IMPORTS", 0, 12, {
      "font-size": 12,
      "font-weight": 700,
      "letter-spacing": "1.4",
      fill: "#B07D1E",
    });
    IN.forEach((name, i) => {
      const value = d[i];
      const y = 42 + i * 30;
      const drc = name === "DR Congo";
      if (value > 0) {
        el(
          "path",
          {
            d: `M${importX},${y} C${nodeX - 58},${y} ${nodeX - 58},${nodeY} ${nodeX},${nodeY}`,
            fill: "none",
            stroke: drc
              ? colOf(name)[0]
              : `url(#mobile-${name === "Domestic production" ? "dom" : "in"})`,
            "stroke-width": Math.max(drc ? 5 : 1.5, RAD(value) * 2),
            ...(drc
              ? { "stroke-linecap": "round", "stroke-dasharray": ".01 8" }
              : {}),
          },
          pipes,
        );
      }
      marker(name, value, importX, y, 0, y - 3);
    });
    OUT.forEach((name, i) => {
      const value = d[IN.length + i];
      if (value > 0) {
        el(
          "path",
          {
            d: `M${exportX[i]},${exportY} C${exportX[i]},410 ${nodeX},410 ${nodeX},${nodeY}`,
            fill: "none",
            stroke: "url(#mobile-out)",
            "stroke-width": Math.max(1.5, RAD(value) * 2),
          },
          pipes,
        );
      }
      marker(name, value, exportX[i], exportY, exportX[i], 531, "middle");
    });
    el(
      "path",
      {
        d: UGD,
        transform: `translate(${nodeX},${nodeY}) scale(.4) translate(-594,-400)`,
        fill: "#1C1B19",
        stroke: "#1C1B19",
        "stroke-width": 2,
        "stroke-linejoin": "round",
      },
      mobileSvg,
    );
    text("UGANDA", nodeX, nodeY + 4, {
      "font-size": 12,
      "font-weight": 700,
      "text-anchor": "middle",
      fill: "#fff",
    });
    const share = d[0] > 0 ? (d[0] / t.i) * 100 : 0;
    if (d[0] > 0) {
      [
        (share < 0.1 ? "<0.1" : nf(share, 1)) + "%",
        "of reported",
        "inflow",
      ].forEach((line, i) =>
        text(line, width - 2, 42 + i * 15, {
          "font-size": 12,
          "font-weight": i ? 500 : 700,
          "text-anchor": "end",
          fill: "#8E2B20",
        }),
      );
    }
    // Keep the section label readable where the export paths pass behind it.
    el(
      "rect",
      { x: 0, y: 402, width: 174, height: 21, fill: "#fff" },
      mobileSvg,
    );
    text("OUTFLOW / EXPORTS", 0, 417, {
      "font-size": 12,
      "font-weight": 700,
      "letter-spacing": "1.4",
    });

    const inflowWidth = t.o ? (Math.min(t.i, t.o) / t.o) * width : 0;
    el(
      "rect",
      { x: 0, y: 590, width: inflowWidth, height: 20, fill: "#C08A28" },
      mobileSvg,
    );
    el(
      "rect",
      {
        x: inflowWidth,
        y: 590.5,
        width: width - inflowWidth,
        height: 19,
        fill: "url(#mobile-hatch)",
        stroke: "#96392E",
      },
      mobileSvg,
    );
    el("rect", { x: 0, y: 616, width, height: 20, fill: "#1C1B19" }, mobileSvg);
    const inflowLabel = text(fmtT(t.i), 0, 581, {
      "font-size": 16,
      "font-weight": 700,
      fill: "#B07D1E",
    });
    const inflowDescription = el(
      "tspan",
      { dx: 6, "font-size": 12, "font-weight": 500, fill: "#57534A" },
      inflowLabel,
    );
    inflowDescription.textContent = "Declared inflow";
    text("UNEXPLAINED GAP", width, 563, {
      "font-size": 11.5,
      "text-anchor": "end",
      fill: "#96392E",
    });
    text(fmtT(t.g) + " (" + Math.round(t.p) + "%)", width, 581, {
      "font-size": 16,
      "font-weight": 700,
      "text-anchor": "end",
      fill: "#96392E",
    });
    text("Declared outflow " + fmtT(t.o), width, 655, {
      "font-size": 13,
      "font-weight": 700,
      "text-anchor": "end",
    });
    for (const label of mobileSvg.querySelectorAll("text")) {
      const box = label.getBBox();
      const shift = box.x < 0 ? -box.x : Math.min(0, width - box.x - box.width);
      if (shift) label.setAttribute("transform", `translate(${shift},0)`);
    }
  }
  function render() {
    const d = get(S, Y),
      t = totals(d);
    if (mobileLayout.matches) {
      renderMobile(d, t);
      srcBtns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === S));
      return;
    }
    // export labels share one left edge, just past the biggest export circle in this view
    const outR = Math.max(
      ...OUT.map((n, k) => {
        const v = d[IN.length + k],
          r = RAD(v);
        return v > 0 && r >= RMIN ? r * SQ : RMIN;
      }),
    );
    OUT.forEach((n) => (labs[n].style.transform = `translateX(${outR}px)`));
    ALL.forEach((n, k) => {
      const v = d[k],
        r = RAD(v),
        small = v > 0 && r < RMIN,
        b = bubs[n],
        c = colOf(n)[0],
        R = v > 0 && !small ? r : RMIN,
        drc = n === "DR Congo",
        out = OUT.includes(n);
      const fw = v > 0 ? Math.max(drc ? 5 : 1.5, 2 * r) : 0;
      if (drc) flows[n].style.strokeWidth = fw;
      else {
        const T =
            v > 0
              ? tube(CTRL[n], fw, v > 0 && !small ? R * SQ * 0.94 : fw / 2)
              : null /* tube starts at 94% of the square, so the square just frames it */,
          set = (p, d) => {
            p.setAttribute("d", d);
            p.style.d = `path("${d}")`;
            p.style.opacity = T ? 1 : 0;
          };
        tF[n].forEach((p, j) => set(p, T ? T.faces[j] : "M0,0Z"));
        tE[n].forEach((p, j) =>
          set(p, T && fw >= 5 && (j === 1 || j === 2) ? T.edges[j] : "M0,0"),
        ); /* only the two outer edges, which run straight from the square's corners */
      }
      {
        const bx = +b.dataset.cx,
          by = +b.dataset.cy,
          S = v > 0 && !small ? R * SQ : R;
        b.setAttribute("x", bx - S);
        b.setAttribute("y", by - S);
        b.setAttribute("width", 2 * S);
        b.setAttribute("height", 2 * S);
        for (const [k, val] of [
          ["x", bx - S],
          ["y", by - S],
          ["width", 2 * S],
          ["height", 2 * S],
        ])
          b.back.setAttribute(k, val);
        b.back.setAttribute(
          "fill",
          "#fff",
        ); /* white backing: the grain shows as paper specks, and the pipe stays hidden */
      }
      b.setAttribute("fill", v > 0 && !small ? c : "#fff");
      b.setAttribute(
        "stroke",
        v > 0 ? (small ? c : "#fff") : "#B5AFA2",
      ); /* thin white edge on filled squares */
      b.setAttribute("stroke-width", small ? (drc ? 3.2 : 1.8) : 1.2);
      b.setAttribute("stroke-dasharray", v === null ? "2 3" : "");
      if (drc) {
        const p = v > 0 ? (v / t.i) * 100 : 0;
        shareT.textContent = v > 0 ? (p < 0.1 ? "<0.1" : nf(p, 1)) + "%" : "";
        shareT.l2.style.display = shareT.l3.style.display = v > 0 ? "" : "none";
      }
      vals[n].textContent = fmt(v);
      vals[n].setAttribute("fill", colOf(n)[3]);
      vals[n].setAttribute("font-style", v === null ? "italic" : "normal");
      if (!out) {
        // Align the glyphs with the cropped edge even when a fallback overhangs.
        const leftEdge = svg.viewBox.baseVal.x;
        for (const text of labs[n].children) {
          text.setAttribute("x", leftEdge);
          const overhang = Math.max(0, leftEdge - text.getBBox().x);
          if (overhang) text.setAttribute("x", leftEdge + overhang);
        }
      }
    });
    drawSummary(t);
    srcBtns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === S));
  }
  const tip = document.getElementById("tip");
  function showTip(e, n) {
    const k = ALL.indexOf(n);
    let h = `<b>${n}</b><table>`;
    SOURCES.forEach((s) => {
      const d = get(s.id, Y);
      h += `<tr class="${s.id === S ? "cur" : ""}"><td>${s.short}</td><td>${d ? fmt(d[k]) : "—"}</td></tr>`;
    });
    tip.innerHTML = h + "</table>";
    tip.style.opacity = 1;
    const W = tip.offsetWidth,
      H = tip.offsetHeight;
    let x = e.clientX + 14,
      y = e.clientY + 14;
    if (x + W > innerWidth - 8) x = e.clientX - W - 14;
    if (y + H > innerHeight - 8) y = Math.max(8, e.clientY - H - 14);
    x = Math.max(8, Math.min(x, innerWidth - W - 8));
    y = Math.max(8, Math.min(y, innerHeight - H - 8));
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  function hideTip() {
    tip.style.opacity = 0;
  }
  function mk(id, items, cb) {
    const box = document.getElementById(id);
    return items.map(([v, l]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.v = v;
      b.textContent = l;
      b.onclick = () => cb(v);
      box.appendChild(b);
      return b;
    });
  }
  const srcBtns = mk(
    "srcSeg",
    SOURCES.map((s) => [s.id, s.name]),
    (v) => {
      S = v;
      hideTip();
      render();
    },
  );
  window.addEventListener("resize", hideTip);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideTip();
  });
  mobileSvg.addEventListener("click", (event) => {
    if (!event.target.closest(".mobile-country")) hideTip();
  });
  let chartWidth = chartViewport.clientWidth;
  new ResizeObserver(() => {
    const nextWidth = chartViewport.clientWidth;
    if (nextWidth !== chartWidth) {
      chartWidth = nextWidth;
      hideTip();
      render();
    }
  }).observe(chartViewport);
  render();
  // re-measure once the web font has loaded, so labels are placed with the real text widths
  try {
    document.fonts.ready.then(() => render());
  } catch (e) {}
})();
