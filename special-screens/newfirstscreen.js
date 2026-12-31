(() => {
    document.head.insertAdjacentHTML("beforeend", `<style>
    #first1 { display: none; position: fixed; inset: 0; z-index: 4; }
    #first1Wrap { container-type: size; width: 100%; height: 100%; }
    #first1Frame { --u: min(1cqw, 1.5cqh); position: relative; height: 100%; overflow: hidden;
        color: white; font-family: Arial, sans-serif;
        background: linear-gradient(180deg, #2b62c4, #16248a); }
    #first1Route { position: absolute; left: 1.5%; top: 2%; width: calc(var(--u) * 15);
        height: calc(var(--u) * 15); border-radius: 50%; background: #e3c66f; color: #111a55;
        display: flex; align-items: center; justify-content: center;
        font-size: calc(var(--u) * 8); font-weight: bold; }
    .first1Block { position: absolute; right: 3%; }
    .first1Block small { display: block; font-size: calc(var(--u) * 4); }
    .first1Block div { font-weight: bold; font-size: calc(var(--u) * 6); white-space: nowrap; overflow: hidden; }
    .first1Block::before { content: ""; position: absolute; left: calc(var(--u) * -6);
        bottom: calc(var(--u) * 2); width: calc(var(--u) * 3); height: calc(var(--u) * 3);
        border-radius: 50%; background: white; }
    #first1A { top: 7%; left: 25%; }
    #first1B { top: 39%; left: 21.5%; }
    #first1C { top: 71%; left: 18%; }
    .first1Line { position: absolute; width: 0; transform-origin: top center;
        border-left: calc(var(--u) * 1) dotted #8fd0ff; }
    #first1Brand { position: absolute; right: 16%; bottom: 2.5%; height: calc(var(--u) * 7); }
    #first1Clock { position: absolute; right: 3%; bottom: 4%; font-size: calc(var(--u) * 4); }
    #first1Buttons { position: absolute; top: 8px; right: 8px; }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="first1">
      <div id="first1Wrap"><div id="first1Frame">
        <div id="first1Route"></div>
        <div class="first1Line" id="first1Line1"></div>
        <div class="first1Line" id="first1Line2"></div>
        <div class="first1Block" id="first1A"><small></small><div></div></div>
        <div class="first1Block" id="first1B"><small>then</small><div></div></div>
        <div class="first1Block" id="first1C"><small></small><div></div></div>
        <img id="first1Brand" src="./images/logo.png" alt="trackline"><span id="first1Clock"></span>
      </div></div>
      <div id="first1Buttons">
        <button type="button" id="first1Test">Test</button>
        <button type="button" id="first1Back">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
    let drawn = "";

    el("first1Test").onclick = () => el("annTest").click();
    el("first1Back").onclick = () => el("annBack").click();

    // long names scroll, so the text stays the same size and the circles don't move
    function fill(id, small, name, show) {
        const block = el(id);
        block.style.display = show ? "" : "none";
        block.querySelector("small").textContent = small;
        const line = block.querySelector("div");
        const text = document.createElement("span");
        text.style.display = "inline-block";
        text.textContent = name;
        line.replaceChildren(text);
        const extra = text.offsetWidth - line.clientWidth;
        if (extra > 0) text.animate(
            [{ transform: "none" }, { transform: "none", offset: .2 },
             { transform: `translateX(${-extra}px)`, offset: .8 }, { transform: `translateX(${-extra}px)` }],
            { duration: 6000, iterations: Infinity });
    }
    // draw a slanted line from one circle to the next
    function join(lineId, fromId, toId, show) {
        const line = el(lineId);
        line.style.display = show ? "" : "none";
        if (!show) return;
        const frame = el("first1Frame");
        const u = Math.min(frame.clientWidth / 100, frame.clientHeight * 0.015);
        const centre = id => [el(id).offsetLeft - 4.5 * u, el(id).offsetTop + el(id).offsetHeight - 3.5 * u];
        const [x1, y1] = centre(fromId), [x2, y2] = centre(toId);
        line.style.left = x1 - u / 2 + "px";
        line.style.top = y1 + "px";
        line.style.height = Math.hypot(x2 - x1, y2 - y1) + "px";
        line.style.transform = `rotate(${Math.atan2(x1 - x2, y2 - y1)}rad)`;
    }

    setInterval(() => {
        if (el("first1").style.display !== "block" || el("ann").style.display === "none") return;
        el("first1Clock").textContent = new Date().toTimeString().slice(0, 5);

        const label = el("annLabel").textContent;
        const name = el("annName").textContent;
        const [route, to = ""] = el("annRoute").textContent.replace(/^Service\s+/i, "").split(" to ");
        const then = el("annList").firstElementChild?.textContent || "";
        const more = Math.max(0, (parseInt(el("annMore").textContent) || 0) - 1);
        const frame = el("first1Frame");

        const key = [label, name, route, to, then, more, frame.clientWidth, frame.clientHeight].join("|");
        if (key === drawn) return;
        drawn = key;

        el("first1Route").textContent = route;
        fill("first1A", !name ? "" : label.startsWith("This") ? "approaching" : "next stop", name || label, true);
        fill("first1B", "then", then, !!then);
        fill("first1C", more + " more stop" + (more === 1 ? "" : "s") + " to...", to, more > 0);
        join("first1Line1", "first1A", "first1B", !!then);
        join("first1Line2", "first1B", "first1C", !!then && more > 0);
    }, 250);

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        const operator = fromJourney ? el("operator").value
            : button.closest("#busResults") ? button.closest("tr").cells[2].textContent : "";
        const mine = operator.startsWith("First Portsmouth");

        el("first1").style.display = mine ? "block" : "none";
        if (mine && el("first")) el("first").style.display = "none";
        drawn = "";
    }, true);
})();
