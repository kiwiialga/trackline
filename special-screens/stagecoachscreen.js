(() => {
    document.head.insertAdjacentHTML("beforeend", `<style>
    #stage { display: none; position: fixed; inset: 0; z-index: 4; }
    #stageScreen { container-type: size; width: 100%; height: 100%; }
    #stageMain { height: 100%; display: flex; flex-direction: column; overflow: hidden;
        background: #10244a; color: white; font-family: Arial, sans-serif; font-weight: bold; }
    #stageTop { flex: 4 1 0; min-height: 0; display: flex; justify-content: space-between;
        align-items: flex-end; background: #1464b4; padding: 0 3cqw 0 7cqw; font-size: min(3cqw, 9cqh); }
    #stageName { flex: 8 1 0; min-height: 0; position: relative; display: flex; align-items: center;
        background: #1464b4; padding: 0 3cqw 0 7cqw; font-size: min(6cqw, 17cqh); }
    #stageName div { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; line-height: 1.3; }
    #stageName span { display: inline-block; }
    #stageList { flex: 13 1 0; min-height: 0; display: flex; flex-direction: column; }
    #stageList div { flex: 0 0 50%; min-height: 0; position: relative; display: flex; align-items: center;
        padding: 0 3cqw 0 7cqw; font-size: min(4.5cqw, 12cqh); }
    #stageList span { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .stageStops #stageName::before, #stageList div:not(.stageService)::before { content: "";
        position: absolute; left: 2.5cqw; top: 50%; width: 2.4cqw; height: 2.4cqw; box-sizing: border-box;
        transform: translateY(-50%); border: .6cqw solid #009879; border-radius: 50%;
        background: white; z-index: 1; }
    .stageStops #stageName::after, #stageList div:not(.stageService)::after { content: "";
        position: absolute; left: 3.45cqw; width: .5cqw; background: #009879; }
    .stageStops #stageName::after { top: 50%; bottom: 0; }
    #stageList div:not(.stageService)::after { top: 0; height: 100%; }
    #stageList div:not(.stageService):last-child::after { height: 50%; }
    #stageList div.stageService { flex-basis: 100%; padding: 0 3cqw; font-size: min(8cqw, 24cqh); }
    #stageBar { height: 2.5cqh; flex-shrink: 0;
        background: linear-gradient(90deg, #faae00 33%, #1464b4 33% 66%, #009879 66%); }
    #stageButtons { position: absolute; bottom: 5%; right: 8px; }
    @media (orientation: landscape) and (min-height: 601px) {
        #stageName { font-size: min(8cqw, 11cqh); }
        #stageList { flex-grow: 22; }
        #stageList div { flex-basis: 33.3%; font-size: min(5.5cqw, 8cqh); }
    }
    @media not all and (orientation: landscape) and (min-height: 601px) {
        #stageList div:nth-child(3) { display: none; }
    }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="stage">
      <div id="stageScreen"><div id="stageMain">
        <div id="stageTop"><span id="stageLabel"></span><span id="stageClock"></span></div>
        <div id="stageName"><div><span></span></div></div>
        <div id="stageList"></div>
        <div id="stageBar"></div>
      </div></div>
      <div id="stageButtons">
        <button type="button" id="stageTest">Test</button>
        <button type="button" id="stageBack">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
    let drawn = "";

    el("stageTest").onclick = () => el("annTest").click();
    el("stageBack").onclick = () => el("annBack").click();

    setInterval(() => {
        if (el("stage").style.display !== "flex" || el("ann").style.display === "none") return;
        el("stageClock").textContent = new Date().toTimeString().slice(0, 5);

        const label = el("annLabel").textContent;
        const name = el("annName").textContent;
        const arrived = label.startsWith("This");
        const lines = !name ? [] : arrived ? [el("annRoute").textContent]
            : [...el("annList").children].slice(0, 3).map(item => item.textContent);
        const width = el("stageMain").clientWidth;
        const key = [label, name, width, el("stageMain").clientHeight, ...lines].join("|");
        if (key === drawn) return;
        drawn = key;

        el("stageLabel").textContent = !name ? "" : arrived ? "This stop" : "Next stop";
        el("stageMain").className = name && !arrived ? "stageStops" : "";

        const span = el("stageName").querySelector("span");
        span.textContent = name || label;
        span.getAnimations().forEach(a => a.cancel());
        const extra = span.offsetWidth - span.parentElement.clientWidth;
        if (extra > 0) span.animate(
            [{ transform: "none" }, { transform: "none", offset: .2 },
             { transform: `translateX(${-extra}px)`, offset: .8 }, { transform: `translateX(${-extra}px)` }],
            { duration: 6000, iterations: Infinity });

        el("stageList").replaceChildren(...lines.map(text => {
            const row = document.createElement("div");
            row.appendChild(document.createElement("span")).textContent = text;
            if (arrived) row.className = "stageService";
            return row;
        }));

        // shrink a long route and destination until it fits
        const service = el("stageList").querySelector(".stageService");
        if (service) {
            const text = service.firstElementChild;
            let size = parseFloat(getComputedStyle(service).fontSize);
            while (text.scrollWidth > text.clientWidth && size > 14) service.style.fontSize = --size + "px";
        }
    }, 250);

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        const operator = fromJourney ? el("operator").value
            : button.closest("#busResults") ? button.closest("tr").cells[2].textContent : "";

        el("stage").style.display = operator.startsWith("Stagecoach") ? "flex" : "none";
        drawn = "";
    }, true);

    const speak = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = speech => {
        const male = speechSynthesis.getVoices().find(v => v.name.includes("Microsoft Ryan"));
        if (male && el("stage").style.display === "flex") speech.voice = male;
        speak(speech);
    };
})();
