(() => {
    const OPERATOR = "First "; // change to "First " for every First operator

    document.head.insertAdjacentHTML("beforeend", `<style>
    #first1 { display: none; position: fixed; inset: 0; z-index: 4; }
    #first1Wrap { container-type: size; width: 100%; height: 100%; }
    #first1Frame { --u: min(1cqw, 1.5cqh); position: relative; height: 100%; overflow: hidden;
        color: white; font-family: Arial, sans-serif;
        background: linear-gradient(120deg, #111a55, #233694 55%, #0d1448); }
    #first1Route { position: absolute; left: 4%; top: 5%; width: calc(var(--u) * 12);
        height: calc(var(--u) * 12); border-radius: 50%; background: #e8b81c; color: #111a55;
        display: flex; align-items: center; justify-content: center;
        font-size: calc(var(--u) * 5.5); font-weight: bold; }
    .first1Block { position: absolute; left: 22%; right: 3%; }
    .first1Block small { display: block; font-size: calc(var(--u) * 4); }
    .first1Block div { font-weight: bold; font-size: calc(var(--u) * 6); white-space: nowrap; overflow: hidden; }
    .first1Block::before { content: ""; position: absolute; left: calc(var(--u) * -6);
        bottom: calc(var(--u) * 2); width: calc(var(--u) * 3); height: calc(var(--u) * 3);
        border-radius: 50%; background: white; }
    #first1A { top: 7%; }
    #first1B { top: 39%; }
    #first1C { top: 71%; }
    .first1Line { position: absolute; left: calc(22% - var(--u) * 5);
        border-left: calc(var(--u) * 1) dotted #8fd0ff; }
    #first1Brand { position: absolute; right: 16%; bottom: 4%; font-size: calc(var(--u) * 4); font-weight: bold; }
    #first1Clock { position: absolute; right: 3%; bottom: 4%; font-size: calc(var(--u) * 4); }
    #first1Buttons { position: absolute; top: 8px; right: 8px; }
        #first1Brand { height: calc(var(--u) * 7); bottom: 2.5%; }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="first1">
      <div id="first1Wrap"><div id="first1Frame">
        <div id="first1Route"></div>
        <div class="first1Line" id="first1Line1" style="top:calc(7% + var(--u) * 10);height:calc(32% - var(--u) * 4)"></div>
        <div class="first1Line" id="first1Line2" style="top:calc(39% + var(--u) * 10);height:calc(32% - var(--u) * 4)"></div>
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

    // set a block's two lines, shrinking long names until they fit
    function fill(id, small, name, show) {
        const block = el(id);
        block.style.display = show ? "" : "none";
        block.querySelector("small").textContent = small;
        const line = block.querySelector("div");
        line.textContent = name;
        line.style.fontSize = "";
        let size = parseFloat(getComputedStyle(line).fontSize);
        while (line.scrollWidth > line.clientWidth && size > 12) line.style.fontSize = --size + "px";
    }

    setInterval(() => {
        if (el("first1").style.display !== "block" || el("ann").style.display === "none") return;

        el("first1Clock").textContent = new Date().toTimeString().slice(0, 5);

        const label = el("annLabel").textContent;
        const name = el("annName").textContent;
        const [route, to = ""] = el("annRoute").textContent.replace(/^Service\s+/i, "").split(" to ");
        const then = el("annList").firstElementChild?.textContent || "";
        // stops left after the "then" stop
        const more = Math.max(0, (parseInt(el("annMore").textContent) || 0) - 1);

        const key = [label, name, route, to, then, more, el("first1Frame").clientWidth].join("|");
        if (key === drawn) return;
        drawn = key;

        el("first1Route").textContent = route;
              fill("first1A", !name ? "" : label.startsWith("This") ? "approaching" : "next stop", name || label, true);
        fill("first1B", "then", then, !!then);
        fill("first1C", more + " more stop" + (more === 1 ? "" : "s") + " to...", to, more > 0);
        el("first1Line1").style.display = then ? "" : "none";
        el("first1Line2").style.display = more > 0 ? "" : "none";
    }, 250);

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        const operator = fromJourney ? el("operator").value
            : button.closest("#busResults") ? button.closest("tr").cells[2].textContent : "";
        const mine = operator.startsWith(OPERATOR);

        el("first1").style.display = mine ? "block" : "none";
        if (mine && el("first")) el("first").style.display = "none"; // the new one wins over First old
        drawn = "";
    }, true);
})();
