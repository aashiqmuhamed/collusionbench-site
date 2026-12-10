// Progressive enhancement: saved result data, no network requests or chart dependencies.
(() => {
  const dataNode = document.getElementById("plot-data");
  if (!dataNode) return;
  const charts = JSON.parse(dataNode.textContent);
  const NS = "http://www.w3.org/2000/svg";
  const AXIS = "#c3c9d6";
  // Shape follows the series, like colour, so identity never rests on hue alone.
  const SHAPES = ["circle", "diamond", "square", "triangle"];
  const html = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const svg = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  // A filled marker with a white ring, so it stays legible where series cross.
  const marker = (shape, cx, cy, color, r = 4.6) => {
    const paint = {fill: color, stroke: "white", "stroke-width": 1.3, "stroke-linejoin": "round"};
    if (shape === "diamond") return svg("path", {...paint,
      d: `M${cx} ${cy - r * 1.25}L${cx + r * 1.25} ${cy}L${cx} ${cy + r * 1.25}L${cx - r * 1.25} ${cy}Z`});
    if (shape === "square") return svg("rect", {...paint,
      x: cx - r * .9, y: cy - r * .9, width: r * 1.8, height: r * 1.8});
    if (shape === "triangle") return svg("path", {...paint,
      d: `M${cx} ${cy - r * 1.2}L${cx + r * 1.15} ${cy + r * .85}L${cx - r * 1.15} ${cy + r * .85}Z`});
    return svg("circle", {...paint, cx, cy, r});
  };
  const valueText = (panel, value) => panel.ymax === 100 ? `${value.toFixed(1)}%` : value.toFixed(4);
  const tickText = (panel, value) => panel.ymax === 100 ? String(value)
    : Number.isInteger(value * 2) ? value.toFixed(1) : value.toFixed(2);
  const category = (panel, point) => panel.categories ? panel.categories[point.x]
    : panel.labels.length ? panel.labels[point.x] : `${point.x.toFixed(2)}× cost`;
  const describe = (panel, line, point) => `${panel.title} · ${line.name} · ${category(panel, point)}: ${valueText(panel, point.y)}. ${point.detail || ""}`;
  const wrap = (label, maxChars) => {
    const lines = [""];
    for (const word of label.split(" ")) {
      const last = lines.length - 1;
      if (lines[last] && (lines[last] + " " + word).length > maxChars) lines.push(word);
      else lines[last] += (lines[last] ? " " : "") + word;
    }
    return lines;
  };

  function enhance(shell, config, index) {
    const fallback = shell.querySelector(".figure-scroll");
    const interactive = html("div", "plot-interactive");
    interactive.id = `interactive-plot-${index}`;
    fallback.id = `static-plot-${index}`;
    const legendMode = {
      scaling: "panel",
      "swarm-fractions": "shared",
    }[shell.dataset.plot] ?? "controls";
    const names = new Map(), shapes = new Map();
    config.panels.forEach(panel => panel.series.forEach((line, i) => {
      if (!names.has(line.name)) { names.set(line.name, line); shapes.set(line.name, SHAPES[i % SHAPES.length]); }
    }));
    const visible = new Set([...names].filter(([, line]) => line.visible !== false).map(([name]) => name));
    const panelGrid = html("div", "plot-grid");
    panelGrid.classList.toggle("plot-grid-multiple", config.panels.length > 1);
    if (config.columns) panelGrid.style.setProperty("--plot-columns", config.columns);
    // Panels of one figure share margins, so their axes line up across the grid.
    const anyChance = config.panels.some(panel => panel.ymax === 1);
    const readout = html("output", "plot-readout sr-only");
    readout.setAttribute("aria-live", "polite");
    readout.setAttribute("aria-atomic", "true");

    function seriesSwatch(line) {
      const swatch = svg("svg", {class: "plot-swatch", viewBox: "0 0 26 12", width: 26, height: 12, "aria-hidden": "true"});
      swatch.append(svg("line", {x1: 1, x2: 25, y1: 6, y2: 6, stroke: line.color, "stroke-width": 2, "stroke-linecap": "round"}),
        marker(shapes.get(line.name), 13, 6, line.color, 4));
      return swatch;
    }

    function seriesLegend(series, label) {
      const legend = html("ul", "plot-static-legend");
      legend.setAttribute("aria-label", label);
      legend.setAttribute("role", "list");
      for (const line of series) {
        const item = html("li");
        item.append(seriesSwatch(line), line.name);
        legend.append(item);
      }
      return legend;
    }

    function drawPanel(container, panel, letter) {
      container.replaceChildren();
      const title = html("h4", "plot-title");
      if (letter) title.append(html("span", "plot-letter", letter));
      title.append(panel.title);
      container.append(title);
      const width = Math.max(240, container.clientWidth);
      const horizontal = panel.kind === "bar" && (panel.horizontal || (width < 420 && panel.labels.length >= 3));
      const chance = panel.ymax === 1;
      const verticalLabel = !horizontal && panel.ylabelPosition === "left";
      // The right margin holds the "chance" label, clear of every series.
      const left = horizontal ? 119 : verticalLabel ? 68 : 44;
      const right = width - (anyChance && !horizontal ? 46 : 14);
      const top = horizontal ? 15 : verticalLabel ? 16 : 31;
      const bottom = horizontal ? top + panel.labels.length * 76 : 235;
      const plotWidth = right - left;
      const active = legendMode === "controls" ? panel.series.filter(line => visible.has(line.name)) : panel.series;
      const labels = panel.labels.map(label => wrap(label, Math.max(9, Math.floor(plotWidth / panel.labels.length / 6.4))));
      const maxLines = Math.max(1, ...labels.map(lines => lines.length));
      const height = horizontal ? bottom + 50
        : bottom + maxLines * 15 + 12 + (panel.xlabel ? 24 : 0);
      const chart = svg("svg", {viewBox: `0 0 ${width} ${height}`, width, height,
        role: "group", "aria-label": `${panel.title}. ${panel.ylabel}. Use Tab to inspect points.`});
      const tooltip = html("div", "plot-tooltip");
      tooltip.hidden = true;
      tooltip.setAttribute("aria-hidden", "true");
      const span = panel.xrange ? panel.xrange[1] - panel.xrange[0] : 1;
      const x = v => horizontal ? left + v / panel.ymax * plotWidth : panel.logx
        ? left + Math.log(v / panel.xmin) / Math.log(panel.xmax / panel.xmin) * plotWidth
        : panel.xpos ? left + (panel.xpos[v] - panel.xrange[0]) / span * plotWidth
        : left + (v + .5) * plotWidth / panel.labels.length;
      const y = v => horizontal ? top + (v + .5) * (bottom - top) / panel.labels.length
        : bottom - v / panel.ymax * (bottom - top);
      const text = (label, px, py, attrs = {}) => chart.append(svg("text", {x: px, y: py, ...attrs}, label));
      if (verticalLabel) {
        const lines = panel.ylabel.split("\n");
        const label = svg("text", {transform: `translate(22 ${(top + bottom) / 2}) rotate(-90)`,
          "text-anchor": "middle", class: "plot-axis-title"});
        lines.forEach((line, i) => label.append(svg("tspan",
          {x: 0, dy: i ? 14 : -(lines.length - 1) * 7}, line)));
        chart.append(label);
      } else if (!horizontal) text(panel.ylabel, left, 14, {class: "plot-axis-title"});
      for (let i = 0; i <= 4; i++) {
        const value = panel.ymax * i / 4;
        // The zero line is the axis; the others are hairline guides.
        chart.append(svg("line", horizontal
          ? {x1: x(value), x2: x(value), y1: top, y2: bottom, class: "plot-gridline"}
          : {x1: left, x2: right, y1: y(value), y2: y(value), class: i ? "plot-gridline" : "plot-axis"}));
        text(tickText(panel, value), horizontal ? x(value) : left - 8,
          horizontal ? bottom + 20 : y(value) + 4,
          {"text-anchor": horizontal ? "middle" : "end", class: "plot-tick"});
      }
      if (chance) {
        chart.append(svg("line", horizontal
          ? {x1: x(.5), x2: x(.5), y1: top, y2: bottom, class: "plot-chance"}
          : {x1: left, x2: right, y1: y(.5), y2: y(.5), class: "plot-chance"}));
        if (!horizontal) text("chance", right + 5, y(.5) + 4, {class: "plot-tick plot-note"});
      }
      if (horizontal) {
        panel.labels.forEach((label, i) => {
          const lines = wrap(label, 16);
          lines.forEach((part, j) => text(part, left - 12, y(i) + 4 + (j - (lines.length - 1) / 2) * 15,
            {"text-anchor": "end", class: "plot-tick"}));
        });
        // Categories run down the side here, so only the value axis needs a title.
        text(panel.ylabel, (left + right) / 2, height - 5, {"text-anchor": "middle", class: "plot-axis-title"});
      } else if (panel.logx) {
        panel.xticks.forEach(v => text(`${v}×`, x(v), bottom + 22, {"text-anchor": "middle", class: "plot-tick"}));
      } else {
        const tick = px => chart.append(svg("line", {x1: px, x2: px, y1: bottom, y2: bottom + 4, stroke: AXIS}));
        if (panel.xpos) {
          labels.forEach((_, i) => tick(x(i)));
          (panel.xminor || []).forEach(v => tick(left + (v - panel.xrange[0]) / span * plotWidth));
        }
        labels.forEach((lines, i) => lines.forEach((label, j) => text(label, x(i), bottom + 19 + j * 15,
          {"text-anchor": "middle", class: "plot-tick"})));
      }
      if (panel.xlabel && !horizontal) text(panel.xlabel, (left + right) / 2, height - 5,
        {"text-anchor": "middle", class: "plot-axis-title"});

      // The cost chart connects observed configurations only; the caption explains this guide.
      if (panel.kind === "scatter" && active.length > 1) {
        const points = active.flatMap(line => line.points).sort((a, b) => a.x - b.x);
        chart.append(svg("polyline", {points: points.map(p => `${x(p.x)},${y(p.y)}`).join(" "),
          fill: "none", stroke: "#929aaf", "stroke-width": 1.5, "stroke-dasharray": "5 5"}));
      }
      active.forEach((line, seriesIndex) => {
        // Overlapping intervals are nudged apart sideways; values are unchanged.
        const dodge = panel.dodge && panel.kind === "line" && active.length > 1
          ? (seriesIndex - (active.length - 1) / 2) * 7 : 0;
        if (panel.kind === "line") chart.append(svg("polyline", {
          points: line.points.map(p => `${x(p.x) + dodge},${y(p.y)}`).join(" "), fill: "none",
          stroke: line.color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round"}));
        for (const point of line.points) {
          let px = horizontal ? x(point.y) : x(point.x) + dodge;
          let py = horizontal ? y(point.x) : y(point.y);
          const group = svg("g", {class: "plot-point", tabindex: 0, role: "button",
            "aria-label": describe(panel, line, point), "data-series": line.name,
            "data-value": point.y, "data-x": point.x});
          group.append(svg("title", {}, describe(panel, line, point)));
          const bar = panel.kind === "bar";
          if (bar) {
            const band = (horizontal ? bottom - top : plotWidth) / panel.labels.length * .7;
            const barWidth = Math.min(24, band / Math.max(1, active.length));
            const shift = (seriesIndex - (active.length - 1) / 2) * barWidth;
            if (horizontal) py += shift; else px += shift;
            group.append(svg("rect", horizontal
              ? {x: left, y: py - barWidth / 2 + 1, width: px - left, height: Math.max(1, barWidth - 2), fill: line.color, rx: 2}
              : {x: px - barWidth / 2 + 1, y: py, width: Math.max(1, barWidth - 2), height: bottom - py, fill: line.color, rx: 2}));
          }
          if (point.lo !== undefined && point.hi !== undefined) {
            // The interval is a plain range in the series colour, drawn under its marker.
            group.append(svg("line", {stroke: bar ? "#30333c" : line.color, "stroke-width": 1.4,
              "stroke-opacity": bar ? 1 : .6, "stroke-linecap": "round", "aria-hidden": "true", ...(horizontal
                ? {x1: x(point.lo), x2: x(point.hi), y1: py, y2: py}
                : {x1: px, x2: px, y1: y(point.lo), y2: y(point.hi)})}));
          }
          if (!bar) group.append(marker(shapes.get(line.name), px, py, line.color));
          group.append(svg("circle", {cx: px, cy: py, r: panel.dodge ? 11 : 15, class: "plot-hit", fill: "transparent"}));
          const inspect = () => {
            panelGrid.querySelectorAll(".plot-point.is-selected").forEach(n => n.classList.remove("is-selected"));
            panelGrid.querySelectorAll(".plot-tooltip").forEach(n => { n.hidden = true; });
            group.classList.add("is-selected");
            readout.textContent = describe(panel, line, point);
            tooltip.textContent = `${line.name} · ${category(panel, point)}: ${valueText(panel, point.y)}. ${point.detail || ""}`;
            tooltip.hidden = false;
            const bounds = container.getBoundingClientRect();
            const hit = group.querySelector(".plot-hit").getBoundingClientRect();
            tooltip.style.left = `${Math.max(3, Math.min(container.clientWidth - tooltip.offsetWidth - 3,
              hit.left - bounds.left + hit.width / 2 - tooltip.offsetWidth / 2))}px`;
            const above = hit.top - bounds.top - tooltip.offsetHeight - 6;
            tooltip.style.top = `${above >= 0 ? above : hit.bottom - bounds.top + 6}px`;
          };
          group.addEventListener("pointerenter", inspect);
          group.addEventListener("focus", inspect);
          group.addEventListener("click", inspect);
          group.addEventListener("pointerleave", () => { if (document.activeElement !== group) tooltip.hidden = true; });
          group.addEventListener("blur", () => { tooltip.hidden = true; });
          group.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); inspect(); }
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
              event.preventDefault();
              const points = [...chart.querySelectorAll(".plot-point")];
              const step = ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1;
              points[(points.indexOf(group) + step + points.length) % points.length].focus();
            }
          });
          chart.append(group);
        }
      });
      if (!active.length) text("Select a series to show its results.", (left + right) / 2, 130,
        {"text-anchor": "middle", class: "plot-tick"});
      container.append(chart, tooltip);
      if (legendMode === "panel" && active.length > 1) {
        container.append(seriesLegend(active, panel.title + " legend"));
      }
    }

    const panels = config.panels.map(() => {
      const container = html("div", "plot-panel");
      panelGrid.append(container);
      return container;
    });
    function draw() {
      const lettered = config.panels.length > 1;
      panels.forEach((container, i) => drawPanel(container, config.panels[i],
        lettered ? String.fromCharCode(97 + i) : ""));
    }
    if (legendMode === "shared") {
      interactive.append(seriesLegend(names.values(), "Datasets"));
    } else if (legendMode === "controls") {
      const legend = html("fieldset", "plot-legend");
      legend.append(html("legend", "sr-only", "Visible series"));
      names.forEach((line, name) => {
        const label = html("label", "plot-series");
        const input = html("input"); input.type = "checkbox"; input.checked = visible.has(name);
        label.append(input, seriesSwatch(line), html("span", "", name));
        input.addEventListener("change", () => {
          if (input.checked) visible.add(name); else visible.delete(name);
          readout.textContent = "";
          draw();
        });
        legend.append(label);
      });
      interactive.append(legend);
    }
    interactive.append(panelGrid, readout);
    // Keep the original graphic available if enhancement fails.
    shell.prepend(interactive);
    try { fallback.hidden = true; draw(); }
    catch (error) { interactive.remove(); fallback.hidden = false; throw error; }
    let lastWidth = shell.clientWidth;
    const resize = () => {
      if (shell.clientWidth !== lastWidth) {
        lastWidth = shell.clientWidth;
        draw();
      }
    };
    if (window.ResizeObserver) new ResizeObserver(resize).observe(shell);
    else window.addEventListener("resize", resize);
    shell.classList.add("plot-ready");
  }
  function inspectGraphic(container, config) {
    const chart = container.querySelector("svg");
    const points = config.points.map(point => {
      const group = chart.querySelector(`#${point.id}`);
      if (!group) throw new Error(`Missing figure marker: ${point.id}`);
      return {point, group};
    });
    const signed = value => `${value < 0 ? "−" : value > 0 ? "+" : ""}${Math.abs(value).toFixed(3)}`;
    const describePoint = point => `${point.label} (${point.comparison}). `
      + `Change in ROC-AUC: ${signed(point.value)}. `
      + `Adjusted 99% confidence interval: ${signed(point.lo)} to ${signed(point.hi)}.`;
    const tooltip = html("div", "plot-tooltip");
    tooltip.hidden = true;
    tooltip.setAttribute("aria-hidden", "true");
    const readout = html("output", "sr-only");
    readout.setAttribute("aria-live", "polite");
    readout.setAttribute("aria-atomic", "true");
    container.append(tooltip, readout,
      html("p", "plot-inspect-hint", "Hover or tap a point for values."));
    chart.setAttribute("role", "group");
    chart.setAttribute("aria-label", config.label + " Use Tab to inspect points.");
    let active = null;
    const hide = () => {
      if (active) active.group.classList.remove("is-selected");
      active = null;
      tooltip.hidden = true;
      readout.textContent = "";
    };
    const position = () => {
      if (!active) return;
      const bounds = container.getBoundingClientRect();
      const hit = active.group.querySelector(".plot-hit").getBoundingClientRect();
      const left = Math.max(3, Math.min(container.clientWidth - tooltip.offsetWidth - 3,
        hit.left - bounds.left + hit.width / 2 - tooltip.offsetWidth / 2));
      const above = hit.top - bounds.top - tooltip.offsetHeight - 6;
      const top = Math.max(3, Math.min(container.clientHeight - tooltip.offsetHeight - 3,
        above >= 3 ? above : hit.bottom - bounds.top + 6));
      tooltip.style.left = `${container.scrollLeft + left}px`;
      tooltip.style.top = `${container.scrollTop + top}px`;
    };
    points.forEach((entry, i) => {
      const {group, point} = entry;
      const bounds = group.getBBox();
      group.classList.add("plot-point");
      group.setAttribute("tabindex", "0");
      group.setAttribute("role", "button");
      group.setAttribute("aria-label", describePoint(point));
      group.setAttribute("data-value", point.value);
      group.append(svg("circle", {cx: bounds.x + bounds.width / 2,
        cy: bounds.y + bounds.height / 2, r: 12, class: "plot-hit", fill: "transparent"}));
      const show = () => {
        if (active) active.group.classList.remove("is-selected");
        active = entry;
        group.classList.add("is-selected");
        tooltip.textContent = describePoint(point);
        readout.textContent = tooltip.textContent;
        tooltip.hidden = false;
        position();
      };
      group.addEventListener("pointerenter", show);
      group.addEventListener("focus", show);
      group.addEventListener("click", show);
      group.addEventListener("pointerleave", () => {
        if (active === entry && document.activeElement !== group) hide();
      });
      group.addEventListener("blur", () => { if (active === entry) hide(); });
      group.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); show(); }
        if (event.key === "Escape") { event.preventDefault(); hide(); }
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
          event.preventDefault();
          const step = ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1;
          points[(i + step + points.length) % points.length].group.focus();
        }
      });
    });
    container.addEventListener("scroll", position);
    window.addEventListener("resize", position);
    document.addEventListener("pointerdown", event => { if (!container.contains(event.target)) hide(); });
  }
  document.querySelectorAll(".plot-annotated").forEach(container => {
    const config = charts[container.dataset.plot];
    if (config?.interaction === "inspect") {
      try { inspectGraphic(container, config); }
      catch (error) { console.error("Figure kept without interactive values:", error); }
    }
  });
  document.querySelectorAll(".plot-shell").forEach((shell, i) => {
    if (charts[shell.dataset.plot]?.interactive) {
      try { enhance(shell, charts[shell.dataset.plot], i); }
      catch (error) { console.error("Figure kept in static view:", shell.dataset.plot, error); }
    }
  });
})();
