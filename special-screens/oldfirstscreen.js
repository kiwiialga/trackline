(() => {
    const OPERATOR = "First "; // change to "First " for every First operator

    document.head.insertAdjacentHTML("beforeend", `<style>
    #first { display: none; position: fixed; inset: 0; z-index: 4; flex-direction: column; }
    #firstScreen { --u: min(1cqw, 1.6cqh); --ticker: calc(var(--u) * 7); container-type: size;
        width: 100%; height: 100%; background: #ececf8; color: #35285f; position: relative;
        overflow: hidden; font-family: Arial, sans-serif; }
    #firstScreen + div { position: absolute; top: 8px; right: 8px; }
    .firstCorner { position: absolute; background: #d3cfec; }
        #firstTop { background: #a9b8e3; }
    #firstBottom { background: #5768a0; }
    #firstTop { top: 0; left: 0; width: 26%; height: 46%; clip-path: polygon(0 0, 100% 0, 0 100%); }
    #firstBottom { right: 0; bottom: var(--ticker); width: 25%; height: 44%;
        clip-path: polygon(100% 0, 100% 100%, 0 100%); }
    #firstLogo { position: absolute; top: 3%; left: 2%; width: 13%; opacity: .4; }
    #firstTitle { position: absolute; top: calc(var(--u) * 7); left: 22%; right: calc(var(--u) * 4);
        font-size: calc(var(--u) * 8); color: #2468b4; white-space: nowrap; overflow: hidden; }
    #firstList { position: absolute; top: calc(var(--u) * 20); left: 22%; right: calc(var(--u) * 4); }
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
        font-size: calc(var(--u) * 3.6); line-height: var(--ticker); white-space: nowrap; overflow: hidden; }
    #first span { display: inline-block; }
        #firstLabel { position: absolute; top: calc(var(--u) * 2); left: 22%;
        font-size: calc(var(--u) * 3.5); font-weight: bold; color: #8a2f7c; }
    #firstBottom { z-index: 2; }
    #firstRoute { z-index: 3; }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="first">
      <div id="firstScreen">
        <div class="firstCorner" id="firstTop"></div>
        <div class="firstCorner" id="firstBottom"></div>
        <img id="firstLogo" src="./images/trackline-black.png" alt="">
                <div id="firstLabel"></div>
        <div id="firstTitle"><span></span></div>
        <div id="firstList"></div>
        <div id="firstRoute"></div>
        <div id="firstTicker"><span>For your safety, please remain seated until the bus stops. Visit https://www.firstbus.co.uk/portsmouth-fareham-gosport for timetable information.</span></div>
      </div>
      <div>
        <button type="button" id="firstMatrix">Dot matrix</button>
        <button type="button" id="firstTest">Test</button>
        <button type="button" id="firstBack">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
    let lastTitle = "";

    el("firstMatrix").onclick = () => el("matrixOn")?.click();
    el("firstTest").onclick = () => el("annTest").click();
    el("firstBack").onclick = () => el("annBack").click();

    function startTicker() {
        const span = el("firstTicker").firstElementChild;
        span.getAnimations().forEach(a => a.cancel());
        span.animate(
            [{ transform: `translateX(${el("firstTicker").clientWidth}px)` },
             { transform: `translateX(${-span.offsetWidth}px)` }],
            { duration: 12000, iterations: Infinity });
    }

    function update() {
        if (el("first").style.display !== "flex") return;
        const name = el("annName").textContent;
        const title = name || el("annLabel").textContent;
                el("firstLabel").textContent = !name ? ""
            : el("annLabel").textContent.startsWith("This") ? "This is" : "The next stop is";

        if (title !== lastTitle) {
            if (!lastTitle) startTicker();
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
        el("firstRoute").textContent = el("annRoute").textContent.split(" to ")[0];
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
        lastTitle = "";
        setTimeout(update);
    }, true);
})();
