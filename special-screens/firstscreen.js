(() => {
    const OPERATOR = "First "; // change to "First " for every First operator

    document.head.insertAdjacentHTML("beforeend", <style>
    #first { display: none; position: fixed; inset: 0; z-index: 4; flex-direction: column; }
    #firstScreen { --u: min(1cqw, 1.6cqh); container-type: size; width: 100%; height: 100%;
        background: #ececf8; color: #35285f; position: relative; overflow: hidden;
        font-family: Arial, sans-serif; }
    #firstScreen + div { position: absolute; top: 8px; right: 8px; }
    #firstTitle { position: absolute; top: calc(var(--u) * 7); left: calc(var(--u) * 7);
        right: calc(var(--u) * 4); font-size: calc(var(--u) * 8); color: #2468b4;
        white-space: nowrap; overflow: hidden; }
    #firstList { position: absolute; top: calc(var(--u) * 20); left: calc(var(--u) * 11);
        right: calc(var(--u) * 4); }
    #firstList div { position: relative; font-size: calc(var(--u) * 4); line-height: calc(var(--u) * 7);
        padding-left: calc(var(--u) * 5); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #firstList div::before { content: ""; position: absolute; left: 0; top: calc(var(--u) * 2.4);
        width: calc(var(--u) * 1.4); height: calc(var(--u) * 1.4);
        border: calc(var(--u) * .5) solid #8a2f7c; border-radius: 50%; background: #ececf8; z-index: 1; }
    #firstList div:first-child { font-weight: bold; }
    #firstList div:first-child::before { background: white; }
    #firstList div:not(:last-child)::after { content: ""; position: absolute; left: var(--u);
        top: calc(var(--u) * 4); width: calc(var(--u) * .4); height: calc(var(--u) * 6); background: #8a2f7c; }
    #firstRoute { position: absolute; right: calc(var(--u) * 5); bottom: calc(var(--u) * 10);
        font-size: calc(var(--u) * 9); }
    #firstTicker { position: absolute; left: 0; right: 0; bottom: 0; background: white;
        font-size: calc(var(--u) * 3.6); line-height: calc(var(--u) * 7);
        white-space: nowrap; overflow: hidden; }
    #first span { display: inline-block; }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="first">
      <div id="firstScreen">
        <div id="firstTitle"><span></span></div>
        <div id="firstList"></div>
        <div id="firstRoute"></div>
        <div id="firstTicker"><span></span></div>
      </div>
      <div>
        <button type="button" id="firstMatrix">Dot matrix</button>
        <button type="button" id="firstTest">Test</button>
        <button type="button" id="firstBack">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
    let lastTitle = "", lastTicker = "";

    el("firstMatrix").onclick = () => el("matrixOn")?.click();
    el("firstTest").onclick = () => el("annTest").click();
    el("firstBack").onclick = () => el("annBack").click();

    function update() {
        if (el("first").style.display !== "flex") return;
        const name = el("annName").textContent;
        const [route, to = ""] = el("annRoute").textContent.split(" to ");
        const title = name || el("annLabel").textContent;

        if (title !== lastTitle) {
            lastTitle = title;
            const span = el("firstTitle").firstElementChild;
            span.textContent = title;
            span.getAnimations().forEach(a => a.cancel());
            const extra = span.offsetWidth - el("firstTitle").clientWidth;
            if (extra > 0) span.animate(
                [{ transform: "none" }, { transform: "none", offset: .2 },
                 { transform: `translateX(${-extra}px)`, offset: .8 }, { transform: `translateX(${-extra}px)` }],
                { duration: 6000, iterations: Infinity });
        }

        const upcoming = [...el("annList").children].map(line => line.textContent);
        el("firstList").replaceChildren(...(name ? [name, ...upcoming] : []).map(text => {
            const line = document.createElement("div");
            line.textContent = text;
            return line;
        }));
        el("firstRoute").textContent = route;

        const ticker = "This is a " + route + " service to " + to +
            ". Please remain seated until the bus stops.";
        if (ticker !== lastTicker) {
            lastTicker = ticker;
            const span = el("firstTicker").firstElementChild;
            span.textContent = ticker;
            span.getAnimations().forEach(a => a.cancel());
            span.animate(
                [{ transform: `translateX(${el("firstTicker").clientWidth}px)` },
                 { transform: `translateX(${-span.offsetWidth}px)` }],
                { duration: 14000, iterations: Infinity });
        }
    }

    const watcher = new MutationObserver(update);
    ["annBody", "annRoute"].forEach(id =>
        watcher.observe(el(id), { childList: true, subtree: true, characterData: true }));

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        const operator = fromJourney ? el("operator").value
            : button.closest("#busResults") ? button.closest("tr").cells[2].textContent : "";

        el("first").style.display = operator.startsWith(OPERATOR) ? "flex" : "none";
        lastTitle = lastTicker = "";
        setTimeout(update);
    }, true);
})();
