(() => {
    document.head.insertAdjacentHTML("beforeend", `<style>
    #vec { display: none; position: fixed; inset: 0; z-index: 4; }
    #vecScreen { container-type: size; width: 100%; height: 100%; }
    #vecFrame { --u: min(1cqw, 1.6cqh); position: relative; height: 100%; display: flex;
        flex-direction: column; background: #109710; color: white; font-family: Arial, sans-serif; }
    #vecCorner { position: absolute; top: 0; right: 0; width: 22%; height: 36%; background: #a1c616;
        clip-path: polygon(0 0, 100% 0, 100% 100%); }
    #vecBody { position: relative; flex: 1; min-height: 0; overflow: hidden; display: flex;
        flex-direction: column; justify-content: center; padding: 0 calc(var(--u) * 5); }
    #vecSmall { font-size: calc(var(--u) * 4); margin-bottom: calc(var(--u) * 2); }
    #vecBig { font-size: calc(var(--u) * 11); font-weight: bold; line-height: 1.1; overflow-wrap: anywhere; }
    #vecBody.centred { text-align: center; }
    #vecBody.listing #vecBig { font-size: calc(var(--u) * 7.5); }
    #vecBody.listing #vecBig, #vecList div { position: relative; padding-left: calc(var(--u) * 7); }
    #vecBig span { display: inline-block; }
    #vecList div { font-size: calc(var(--u) * 5); line-height: calc(var(--u) * 9);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #vecBody.listing #vecBig::before, #vecList div::before { content: ""; position: absolute;
        left: 0; top: 50%; transform: translateY(-50%); box-sizing: border-box;
        width: calc(var(--u) * 3); height: calc(var(--u) * 3); border-radius: 50%;
        border: calc(var(--u) * .6) solid white; background: #109710; z-index: 1; }
    #vecBody.listing #vecBig::after, #vecList div:not(:last-child)::after { content: "";
        position: absolute; left: calc(var(--u) * 1.25); top: 50%; height: 100%;
        width: calc(var(--u) * .5); background: white; }
    #vecBar { position: relative; z-index: 2; display: flex; align-items: center;
        gap: calc(var(--u) * 3); background: #161616; padding: calc(var(--u) * 1.5) calc(var(--u) * 5);
        font-size: calc(var(--u) * 6); }
    #vecDiamond { width: calc(var(--u) * 17); height: calc(var(--u) * 11); flex-shrink: 0;
        display: flex; align-items: center; justify-content: center; background: #6b2c91;
        font-size: calc(var(--u) * 4.5); font-weight: bold;
        clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); }
    #vecBar small { font-size: calc(var(--u) * 4); }
    #vecButtons { position: absolute; top: 8px; right: 8px; }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="vec">
      <div id="vecScreen"><div id="vecFrame">
        <div id="vecCorner"></div>
        <div id="vecBody"><div id="vecSmall"></div><div id="vecBig"></div><div id="vecList"></div></div>
        <div id="vecBar"><div id="vecDiamond"></div><small>to</small><span id="vecTo"></span></div>
      </div></div>
      <div id="vecButtons">
        <button type="button" id="vecTest">Test</button>
        <button type="button" id="vecBack">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
    let lastStop = "", since = 0, drawn = "";

    el("vecTest").onclick = () => el("annTest").click();
    el("vecBack").onclick = () => el("annBack").click();

    function fitName(name, view) {
        const big = el("vecBig");
        big.style.fontSize = big.style.whiteSpace = big.style.overflow = "";
        const text = document.createElement("span");
        text.textContent = name;
        big.replaceChildren(text);
        if (view === "listing") {
            // long next stop scrolls
            big.style.whiteSpace = "nowrap";
            big.style.overflow = "hidden";
            const extra = text.offsetWidth + parseFloat(getComputedStyle(big).paddingLeft) - big.clientWidth;
            if (extra > 0) text.animate(
                [{ transform: "none" }, { transform: "none", offset: .2 },
                 { transform: `translateX(${-extra}px)`, offset: .8 }, { transform: `translateX(${-extra}px)` }],
                { duration: 6000, iterations: Infinity });
        } else {
            // long names shrink on the other two views
            let size = parseFloat(getComputedStyle(big).fontSize);
            while (big.offsetHeight > el("vecBody").clientHeight * .6 && size > 16) {
                big.style.fontSize = --size + "px";
            }
        }
    }

    setInterval(() => {
        if (el("vec").style.display !== "block" || el("ann").style.display === "none") return;

        const label = el("annLabel").textContent;
        const name = el("annName").textContent;
        if (label + name !== lastStop) {
            lastStop = label + name;
            since = Date.now();
        }

        const view = !name ? "message" : label.startsWith("This") ? "here"
            : Date.now() - since < 15000 ? "listing" : "next";
        const route = el("annRoute").textContent;
        const upcoming = view === "listing"
            ? [...el("annList").children].map(item => item.textContent) : [];

        const key = [view, label, name, route, el("vecFrame").clientWidth, ...upcoming].join("|");
        if (key === drawn) return;
        drawn = key;

        el("vecBody").className = view === "listing" ? "listing" : "centred";
        el("vecSmall").textContent =
            { here: "This stop is", listing: "Next stop", next: "The next stop is", message: "" }[view];
        el("vecList").replaceChildren(...upcoming.map(text => {
            const line = document.createElement("div");
            line.textContent = text;
            return line;
        }));
        fitName(name || label, view);

        const [number, to = ""] = route.split(" to ");
        el("vecDiamond").textContent = number;
        el("vecTo").textContent = to;
    }, 250);

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        const operator = fromJourney ? el("operator").value
            : button.closest("#busResults") ? button.closest("tr").cells[2].textContent : "";

        el("vec").style.display = operator.startsWith("Southern Vectis") ? "block" : "none";
        lastStop = drawn = "";
    }, true);

    // Ryan's voice, with 1 second gaps between route number, "to" and destination
    const speak = speechSynthesis.speak.bind(speechSynthesis);
    const cancel = speechSynthesis.cancel.bind(speechSynthesis);
    let turn = 0, pause = null;

    speechSynthesis.cancel = () => {
        turn++;
        clearTimeout(pause);
        cancel();
    };

    speechSynthesis.speak = speech => {
        if (el("vec").style.display !== "block") return speak(speech);

        const ryan = speechSynthesis.getVoices().find(v => v.name.includes("Microsoft Ryan"));
        if (ryan) speech.voice = ryan;

        const match = speech.text.match(/^(.*?\.)\s*(?:This is the service|Service) (\S+) to (.+?)\.?$/);
        if (!match) return speak(speech);

        const thisTurn = turn;
        const parts = [match[1], match[2], "to", match[3]];
        const sayPart = i => {
            const part = new SpeechSynthesisUtterance(parts[i]);
            part.lang = "en-GB";
            if (ryan) part.voice = ryan;
            part.onend = () => {
                if (turn === thisTurn && i < parts.length - 1) pause = setTimeout(() => sayPart(i + 1), 1000);
            };
            speak(part);
        };
        sayPart(0);
    };
})();
