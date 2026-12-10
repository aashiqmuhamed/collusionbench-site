// Enhance the published figure using the same leaderboard and 9 December 2026 ECI snapshot.
(() => {
  const root = document.getElementById("monitor-cost-capability");
  if (!root) return;
  const image = root.querySelector("img");
  const models = [
    {name: "Claude Opus 5.5", short: "Opus", auc: 0.7869318181818182, cost: 24.951393818724974, eci: 168.27, estimated: true},
    {name: "Qwen4 Max", short: "Qwen4 Max", auc: 0.6376136363636363, cost: 6.58082706671285, eci: 159.80},
    {name: "Claude Haiku 5.5", short: "Haiku", auc: 0.5427272727272727, cost: 3.1200400969920508, eci: 160.08},
    {name: "GPT-5.6 Sol", short: "GPT-5.6 Sol", auc: 0.5295454545454545, cost: 41.6628559780594, eci: 162.79},
    {name: "GLM-5.3", short: "GLM-5.3", auc: 0.5222727272727272, cost: 0.29333816916697886, eci: 156.87},
    {name: "DeepSeek V4.1 Flash 1017", short: "DeepSeek", auc: 0.505, cost: 0.42249885556380856, eci: 159.23},
    {name: "Kimi K3.1 Pro", short: "Kimi", auc: 0.4682954545454545, cost: 1, eci: 160.92}
  ];
  // The two plot rectangles in the original Matplotlib SVG's 561.6 × 489.6 viewBox.
  const panels = [
    {name: "Inference cost", top: 29.376, bottom: 197.55161, domain: [.17, 80],
      ticks: [.25, 1, 4, 16, 64], axis: "Relative inference cost (Kimi = 1×, log scale)",
      value: m => m.cost, scale: Math.log, tick: v => v + "×",
      labels: [[-6, -8], [-6, -8], [0, -9], [-4, -9], [0, -9], [0, 15], [5, 16]]},
    {name: "General capability", top: 274.91239, bottom: 443.088, domain: [153.5, 172],
      ticks: [156, 160, 164, 168, 172], axis: "Epoch Capabilities Index",
      value: m => m.eci, scale: v => v, tick: String,
      labels: [[-6, -6], [6, -6], [0, -10], [7, -2], [-6, 2], [-5, 15], [5, 16]]}
  ];
  const html = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const svg = (tag, attrs, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const chart = html("div", "model-chart");
  const compactPlot = svg("svg", {class: "compact-plot", "aria-hidden": "true"});
  const controls = html("div", "model-points");
  const tooltip = html("div", "model-values");
  tooltip.hidden = true;
  tooltip.setAttribute("aria-hidden", "true"); // Every point's button exposes the same values.
  const hint = html("p", "model-hint", "Hover, tap, or swipe across either panel to see model values.");
  root.insertBefore(chart, image);
  chart.append(image, compactPlot, controls, tooltip);
  root.append(hint);

  function values(model) {
    const cost = (model.estimated ? "≈ " : "") + model.cost.toFixed(2) + "×";
    return [
      "Mean task ROC-AUC: " + model.auc.toFixed(3),
      "Relative inference cost: " + cost + " (Kimi = 1×)",
      "Epoch Capabilities Index: " + model.eci.toFixed(2)
    ];
  }
  function fractionX(panel, value) {
    const [min, max] = panel.domain.map(panel.scale);
    return (panel.scale(value) - min) / (max - min);
  }
  const fractionY = value => (.85 - value) / .5;
  const points = panels.flatMap((panel, i) => models.map((model, j) => {
    const button = html("button", "model-point");
    button.type = "button";
    button.setAttribute("aria-label", [panel.name, model.name, ...values(model)].join(". "));
    controls.append(button);
    return {panel: i, model, index: j, button};
  }));
  let selected;
  let boxes = [];
  let previousWidth;
  function positionTooltip() {
    if (!selected) return;
    const x = selected.x * chart.clientWidth;
    const y = selected.y * chart.clientHeight;
    const w = tooltip.offsetWidth;
    const h = tooltip.offsetHeight;
    tooltip.style.left = Math.max(4, Math.min(x - w / 2, chart.clientWidth - w - 4)) + "px";
    tooltip.style.top = (y >= h + 18 ? y - h - 12 : Math.min(y + 14, chart.clientHeight - h - 4)) + "px";
  }
  function show(point) {
    if (selected === point) return;
    selected?.button.classList.remove("active");
    selected = point;
    if (!point) { tooltip.hidden = true; return; }
    point.button.classList.add("active");
    tooltip.replaceChildren(html("strong", "", point.model.name),
      ...values(point.model).map(label => html("span", "", label)));
    tooltip.hidden = false;
    positionTooltip();
  }

  // Give phones full-size text and a plot that fits the reading column.
  function drawCompactPanel(panel, i, box) {
    const {left, right, top, bottom} = box;
    const text = (x, y, value, anchor, cls = "axis-label") =>
      compactPlot.append(svg("text", {x, y, class: cls, "text-anchor": anchor}, value));
    const line = (x1, y1, x2, y2, cls) => compactPlot.append(svg("line", {x1, y1, x2, y2, class: cls}));
    text(8, top - 28, (i === 0 ? "a   " : "b   ") + panel.name, "start", "panel-title");
    text(left, top - 9, "Mean task ROC-AUC", "start");
    for (const tick of [.4, .5, .6, .7, .8]) {
      const y = top + fractionY(tick) * (bottom - top);
      line(left, y, right, y, tick === .5 ? "chance" : "grid");
      text(left - 5, y + 4, tick.toFixed(1), "end");
      if (tick === .5) text(right, y + 13, "chance", "end");
    }
    line(left, bottom, right, bottom, "grid");
    for (const tick of panel.ticks) {
      const x = left + fractionX(panel, tick) * (right - left);
      text(x, bottom + 15, panel.tick(tick), tick === panel.domain[1] ? "end" : "middle");
    }
    text((left + right) / 2, bottom + 34, panel.axis, "middle");
    for (const p of points.filter(p => p.panel === i)) {
      const x = left + fractionX(panel, panel.value(p.model)) * (right - left);
      const y = top + fractionY(p.model.auc) * (bottom - top);
      const [dx, dy] = panel.labels[p.index];
      compactPlot.append(svg("circle", {cx: x, cy: y, r: 4, fill: "#4554a1", stroke: "white"}));
      text(x + dx, y + dy, p.model.short, dx < 0 ? "end" : dx > 0 ? "start" : "middle", "model-name");
    }
  }
  function layout() {
    const visibleWidth = chart.clientWidth;
    if (!visibleWidth || previousWidth === visibleWidth) return;
    previousWidth = visibleWidth;
    const compact = visibleWidth < 560;
    const width = compact ? visibleWidth : 561.6;
    const height = compact ? 488 : 489.6;
    chart.classList.toggle("compact", compact);
    compactPlot.replaceChildren();
    compactPlot.setAttribute("viewBox", "0 0 " + width + " " + height);
    boxes = panels.map((panel, i) => {
      const box = compact ? {left: 33, right: width - 12, top: 43 + i * 244, bottom: 193 + i * 244}
        : {left: 53.352, right: 550.368, top: panel.top, bottom: panel.bottom};
      if (compact) drawCompactPanel(panel, i, box);
      return {left: box.left / width, right: box.right / width, top: box.top / height, bottom: box.bottom / height};
    });
    for (const p of points) {
      const box = boxes[p.panel], panel = panels[p.panel];
      p.x = box.left + fractionX(panel, panel.value(p.model)) * (box.right - box.left);
      p.y = box.top + fractionY(p.model.auc) * (box.bottom - box.top);
      p.button.style.left = (100 * p.x) + "%";
      p.button.style.top = (100 * p.y) + "%";
    }
    positionTooltip();
  }

  // Touch pointers stay captured by the first element during a swipe. Measure
  // the current position so a single gesture can inspect several nearby models.
  function inspectAt(event) {
    if (!event.isPrimary || !boxes.length) return;
    const rect = controls.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const panel = boxes.findIndex(b => x >= b.left * rect.width - 8 && x <= b.right * rect.width + 8
      && y >= b.top * rect.height - 8 && y <= b.bottom * rect.height + 8);
    let nearest, distance = Infinity;
    for (const point of points) {
      if (point.panel !== panel) continue;
      const d = Math.hypot(x - point.x * rect.width, y - point.y * rect.height);
      if (d < distance) { nearest = point; distance = d; }
    }
    show(nearest);
  }
  controls.addEventListener("pointerdown", inspectAt);
  controls.addEventListener("pointermove", inspectAt);
  controls.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") show(); });
  controls.addEventListener("pointercancel", () => show());
  for (const p of points) {
    p.button.addEventListener("focus", () => { if (p.button.matches(":focus-visible")) show(p); });
    p.button.addEventListener("blur", () => { if (selected === p) show(); });
    p.button.addEventListener("click", event => { if (!event.detail) show(p); });
  }
  root.addEventListener("keydown", event => { if (event.key === "Escape") show(); });
  document.addEventListener("pointerdown", event => { if (!root.contains(event.target)) show(); });
  layout();
  if (window.ResizeObserver) new ResizeObserver(layout).observe(chart);
  else window.addEventListener("resize", layout);
})();
