(() => {
    const OPERATOR = "First Portsmouth"; // change to "First " for every First operator

    document.head.insertAdjacentHTML("beforeend", `<style>
    #first { display: none; position: fixed; inset: 0; z-index: 4; background: #111;
        flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
    #firstScreen { container-type: inline-size; width: min(100vw, 140vh); aspect-ratio: 16 / 10;
        background: #ececf8; color: #35285f; position: relative; overflow: hidden;
        font-family: Arial, sans-serif; }
    #firstTitle { position: absolute; top: 5cqw; left: 7cqw; right: 4cqw; font-size: 8cqw;
        color: #2468b4; white-space: nowrap; overflow: hidden; }
    #firstList { position: absolute; top: 19cqw; left: 11cqw; right: 4cqw; }
    #firstList div { position: relative; font-size: 4cqw; line-height: 7cqw; padding-left: 5cqw;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #firstList div::before { content: ""; position: absolute; left: 0; top: 2.4cqw; width: 1.4cqw;
        height: 1.4cqw; border: .5cqw solid #8a2f7c; border-radius: 50%; background: #ececf8; z-index: 1; }
    #firstList div:first-child { font-weight: bold; }
    #firstList div:first-child::before { background: white; }
    #firstList div:not(:last-child)::after { content: ""; position: absolute; left: 1cqw; top: 4cqw;
        width: .4cqw; height: 6cqw; background: #8a2f7c; }
    #firstRoute { position: absolute; right: 5cqw; bottom: 10cqw; font-size: 9cqw; }
    #firstTicker { position: absolute; left: 0; right: 0; bottom: 0; background: white;
        font-size: 3.6cqw; line-height: 7cqw; white-space: nowrap; overflow: hidden; }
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
