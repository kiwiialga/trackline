(() => {
    const OPERATOR = "Stagecoach";

    document.head.insertAdjacentHTML("beforeend", `<style>
    #stage { display: none; position: fixed; inset: 0; z-index: 4; background: #05070c;
        align-items: center; justify-content: center; }
    #stageScreen { container-type: size; width: min(100vw, 360vh); aspect-ratio: 36 / 10;
        display: flex; overflow: hidden; color: white; font-family: Arial, sans-serif; }
    #stageMain { flex: 0 0 72%; background: #10244a; display: flex; flex-direction: column;
        border-bottom: .8cqw solid; border-image: linear-gradient(90deg,
        #009879 33%, #faae00 33% 66%, #1464b4 66%) 1; }
    #stageTop { display: flex; justify-content: space-between; background: #1464b4;
        font-size: 2.3cqw; padding: .6cqw 2cqw 0; height: 4.2cqw; }
    #stageName { background: #1464b4; font-size: 4.6cqw; font-weight: bold; padding: 0 2cqw;
        height: 8cqw; line-height: 7cqw; white-space: nowrap; overflow: hidden; }
    #stageName span { display: inline-block; }
    #stageList div { font-size: 3cqw; font-weight: bold; line-height: 6cqw; padding: 0 2cqw;
        border-top: .15cqw solid #2b4470; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #stageList div::before { content: "•"; margin-right: 1.5cqw; }
    #stageList div.stageService::before { content: none; }
    #stagePromo { flex: 1; min-width: 0; background: #0b1a36; display: flex; align-items: center;
        justify-content: center; font-size: 4cqw; font-weight: bold; text-align: center; }
    #stagePromo img { width: 100%; height: 100%; object-fit: contain; }
    #stageButtons { position: absolute; top: 8px; right: 8px; }
    @media (orientation: landscape) and (min-height: 601px) {
        #stageScreen { width: min(100vw, 133vh); aspect-ratio: 4 / 3; }
        #stageMain { flex-basis: 100%; border-bottom-width: 2cqw; }
        #stagePromo { display: none; }
        #stageTop { font-size: 5cqw; height: 9cqw; padding: 2cqw 4cqw 0; }
        #stageName { font-size: 8cqw; height: 16cqw; line-height: 13cqw; padding: 0 4cqw; }
        #stageList div { font-size: 5.5cqw; line-height: 13cqw; padding: 0 4cqw; }
    }
    @media not all and (orientation: landscape) and (min-height: 601px) {
        #stageList div:nth-child(3) { display: none; }
    }
        #stageMain { min-width: 0; }
    #stageTop, #stageName, #stageList { min-width: 0; flex-shrink: 0; }
        #stageScreen { width: 100%; height: 100%; aspect-ratio: auto; }
    #stageTop { flex: 4 1 0; height: auto; align-items: center; font-size: min(2.3cqw, 8cqh); }
    #stageName { flex: 8 1 0; height: auto; display: flex; align-items: center;
        font-size: min(4.6cqw, 16cqh); line-height: 1.2; }
    #stageName span { flex-shrink: 0; }
    #stageList { flex: 12 1 0 !important; display: flex; flex-direction: column; }
    #stageList div { flex: 0 0 50%; box-sizing: border-box; font-size: min(3cqw, 10cqh);
        line-height: 2.5; }
    @media (orientation: landscape) and (min-height: 601px) {
        #stageScreen { width: 100%; aspect-ratio: auto; }
        #stageTop { font-size: min(5cqw, 6cqh); }
        #stageName { font-size: min(8cqw, 10cqh); }
        #stageList { flex-grow: 24 !important; }
        #stageList div { flex-basis: 33.3%; font-size: min(5.5cqw, 7cqh); }
    }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="stage">
      <div id="stageScreen">
        <div id="stageMain">
          <div id="stageTop"><span id="stageLabel"></span><span id="stageClock"></span></div>
          <div id="stageName"><span></span></div>
          <div id="stageList"></div>
        </div>
        <div id="stagePromo"><img src="./images/trackline-promo.png" alt="trackline"></div>
      </div>
      <div id="stageButtons">
        <button type="button" id="stageMatrix">Dot matrix</button>
        <button type="button" id="stageTest">Test</button>
        <button type="button" id="stageBack">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
    let lastName = "";

    el("stagePromo").firstElementChild.onerror = () => el("stagePromo").textContent = "trackline";
    el("stageMatrix").onclick = () => el("matrixOn")?.click();
    el("stageTest").onclick = () => el("annTest").click();
    el("stageBack").onclick = () => el("annBack").click();

    function update() {
        if (el("stage").style.display !== "flex") return;
        const label = el("annLabel").textContent;
        const name = el("annName").textContent;
        const arrived = label.startsWith("This");

        el("stageLabel").textContent = !name ? "" : arrived ? "This stop" : "Next stop";

        const shown = name || label;
        if (shown !== lastName) {
            lastName = shown;
            const span = el("stageName").firstElementChild;
            span.textContent = shown;
            span.getAnimations().forEach(a => a.cancel());
            const extra = span.offsetWidth - el("stageName").clientWidth * .95;
            if (extra > 0) span.animate(
                [{ transform: "none" }, { transform: "none", offset: .2 },
                 { transform: `translateX(${-extra}px)`, offset: .8 }, { transform: `translateX(${-extra}px)` }],
                { duration: 6000, iterations: Infinity });
        }

        // at a stop: show "route to destination"; otherwise the following stops
        const lines = !name ? [] : arrived ? [el("annRoute").textContent]
            : [...el("annList").children].slice(0, 3).map(item => item.textContent);
        el("stageList").replaceChildren(...lines.map(text => {
            const line = document.createElement("div");
            line.textContent = text;
            if (arrived) line.className = "stageService";
            return line;
        }));
    }

    setInterval(() => el("stageClock").textContent = new Date().toTimeString().slice(0, 5), 1000);

    const watcher = new MutationObserver(update);
    watcher.observe(el("annBody"), { childList: true, subtree: true, characterData: true });

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        const operator = fromJourney ? el("operator").value
            : button.closest("#busResults") ? button.closest("tr").cells[2].textContent : "";

        el("stage").style.display = operator.startsWith(OPERATOR) ? "flex" : "none";
        lastName = "";
        setTimeout(update);
    }, true);
})();

const speakBeforeStagecoach = speechSynthesis.speak.bind(speechSynthesis);
speechSynthesis.speak = speech => {
    const male = speechSynthesis.getVoices().find(v => v.name.includes("Microsoft Ryan"));
    if (male && document.getElementById("stage")?.style.display === "flex") speech.voice = male;
    speakBeforeStagecoach(speech);
};
