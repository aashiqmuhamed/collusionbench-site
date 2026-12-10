// The full article, tables, and navigation remain available without JavaScript.
(() => {
  // Section links also reveal their subheadings in the desktop outline.
  // Native disclosure controls keep the outline usable without JavaScript.
  document.querySelectorAll(".contents details.toc-group").forEach(group => {
    group.querySelector("summary a").addEventListener("click", () => {
      group.open = true;
    });
  });

  // Keep margin notes clear of one another without stretching the article.
  // Without JavaScript, the CSS grid keeps every note readable in place.
  const notes = [...document.querySelectorAll(".method-note")];
  if (notes.length && window.ResizeObserver) {
    const wideNotes = window.matchMedia("screen and (min-width: 1400px)");
    const layoutNotes = () => {
      if (!wideNotes.matches) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const positions = notes.map(note => ({
        note,
        anchor: note.parentElement.getBoundingClientRect().top + .2 * rem,
        height: note.getBoundingClientRect().height,
      }));
      let previousBottom = -Infinity;
      for (const { note, anchor, height } of positions) {
        if (!height) continue;
        const top = Math.max(anchor, previousBottom + .8 * rem);
        note.style.setProperty("--note-offset", `${top - anchor}px`);
        previousBottom = top + height;
      }
    };
    let notesFrame = 0;
    const scheduleNotes = () => {
      if (notesFrame) return;
      notesFrame = requestAnimationFrame(() => {
        notesFrame = 0;
        layoutNotes();
      });
    };
    document.documentElement.classList.add("margin-notes-ready");
    const noteObserver = new ResizeObserver(scheduleNotes);
    noteObserver.observe(document.querySelector("article"));
    notes.forEach(note => noteObserver.observe(note));
    wideNotes.addEventListener("change", scheduleNotes);
    window.addEventListener("resize", scheduleNotes);
    window.addEventListener("load", scheduleNotes);
    document.addEventListener("toggle", scheduleNotes, true);
    document.fonts.ready.then(scheduleNotes);
    layoutNotes();
  }

  for (const table of document.querySelectorAll('table[data-sortable="leaderboard"]')) {
    const head = table.tHead.rows[0];
    const body = table.tBodies[0];
    const rows = [...body.rows];
    const originalOrder = new Map(rows.map((row, i) => [row, i]));
    const headings = [...head.cells];
    const names = headings.map(cell => cell.textContent.trim());
    const status = document.createElement("p");
    status.className = "sr-only";
    status.setAttribute("role", "status");
    table.parentElement.after(status);
    headings.forEach((cell, column) => {
      cell.setAttribute("aria-sort", "none");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sort-column";
      const title = document.createElement("span");
      title.textContent = names[column];
      const state = document.createElement("span");
      state.className = "sort-state";
      state.setAttribute("aria-hidden", "true");
      state.textContent = "↕";
      button.append(title, state);
      cell.replaceChildren(button);
      const nextAction = () => {
        const current = cell.getAttribute("aria-sort");
        const ascending = current === "descending" || (current === "none" && column === 0);
        button.setAttribute("aria-label", `${names[column]}: sort ${column === 0
          ? (ascending ? "A to Z" : "Z to A")
          : (ascending ? "lowest to highest" : "highest to lowest")}`);
      };
      nextAction();
      button.addEventListener("click", () => {
        const current = cell.getAttribute("aria-sort");
        const ascending = current === "descending" || (current === "none" && column === 0);
        const direction = ascending ? 1 : -1;
        const sorted = [...rows].sort((a, b) => {
          const av = a.cells[column].textContent.trim();
          const bv = b.cells[column].textContent.trim();
          const comparison = column === 0 ? av.localeCompare(bv) : Number(av) - Number(bv);
          return direction * comparison || originalOrder.get(a) - originalOrder.get(b);
        });
        body.append(...sorted);
        headings.forEach((header, i) => {
          header.setAttribute("aria-sort", i === column ? (ascending ? "ascending" : "descending") : "none");
          header.querySelector(".sort-state").textContent = i === column ? (ascending ? "↑" : "↓") : "↕";
          header.querySelector("button").setAttribute("aria-label", `${names[i]}: sort ${i === column
            ? (i === 0 ? (ascending ? "Z to A" : "A to Z") : (ascending ? "highest to lowest" : "lowest to highest"))
            : (i === 0 ? "A to Z" : "highest to lowest")}`);
        });
        status.textContent = `Sorted by ${names[column]}, ${column === 0
          ? (ascending ? "A to Z" : "Z to A")
          : (ascending ? "lowest score first" : "highest score first")}.`;
      });
    });
  }

  // Show linked content even when it lives inside a closed disclosure.
  const revealHash = () => {
    let id;
    try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    let parent = target.parentElement;
    while (parent) {
      if (parent.tagName === "DETAILS") parent.open = true;
      parent = parent.parentElement;
    }
    if (target.classList.contains("method-note")) {
      target.focus({ preventScroll: true });
    }
  };
  window.addEventListener("hashchange", revealHash);
  revealHash();

  const disclosures = [...document.querySelectorAll("details.task-details, details.study-detail")];
  let closedBeforePrint = [];
  window.addEventListener("beforeprint", () => {
    closedBeforePrint = disclosures.filter(item => !item.open);
    closedBeforePrint.forEach(item => { item.open = true; });
  });
  window.addEventListener("afterprint", () => {
    closedBeforePrint.forEach(item => { item.open = false; });
  });

  const headings = [...document.querySelectorAll("article h2[id], article h3[id]")];
  const links = [...document.querySelectorAll(".contents a")];
  if (!headings.length) return;

  let scheduled = false;
  const update = () => {
    let current = headings[0];
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= 140) current = heading;
      else break;
    }
    for (const link of links) {
      if (link.hash === `#${current.id}`) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    scheduled = false;
  };
  document.addEventListener("scroll", () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener("resize", update);
  const compact = document.querySelector(".mobile-contents");
  compact?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => { compact.open = false; });
  });
  update();
})();
