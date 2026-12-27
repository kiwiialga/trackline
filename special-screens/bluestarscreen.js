
(() => {
    const OPERATOR = "Bluestar";

    document.head.insertAdjacentHTML("beforeend", `<style>
    #blue { display: none; position: fixed; inset: 0; z-index: 4; }
    #blueScreen { container-type: size; width: 100%; height: 100%; }
    #blueFrame { --u: min(1cqw, 1.6cqh); height: 100%; display: flex; flex-direction: column;
        background: #0055a5; color: white; font-family: Arial, sans-serif; }
    #blueBody { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column;
        justify-content: center; padding: 0 calc(var(--u) * 5);
        transform: translateY(calc(var(--u) * 1)); }
    #blueSmall { font-size: calc(var(--u) * 4); margin-bottom: calc(var(--u) * 2); }
    #blueBig { font-size: calc(var(--u) * 11); font-weight: bold; line-height: 1.1; overflow-wrap: anywhere; }
    #blueBody.centred { text-align: center; }
    #blueBody.listing #blueBig { font-size: calc(var(--u) * 7.5); }
    #blueBody.listing #blueBig, #blueList div { position: relative; padding-left: calc(var(--u) * 7); }
    #blueList div { font-size: calc(var(--u) * 5); line-height: calc(var(--u) * 9);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #blueBody.listing #blueBig::before, #blueList div::before { content: ""; position: absolute;
        left: 0; top: 50%; transform: translateY(-50%); box-sizing: border-box;
        width: calc(var(--u) * 3); height: calc(var(--u) * 3); border-radius: 50%;
        border: calc(var(--u) * .6) solid white; background: #0055a5; z-index: 1; }
    #blueBody.listing #blueBig::after, #blueList div:not(:last-child)::after { content: "";
        position: absolute; left: calc(var(--u) * 1.25); top: 50%; height: 100%;
        width: calc(var(--u) * .5); background: white; }
   #blueBar {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: calc(var(--u) * 3);
    background: #20b1c8;
    padding: calc(var(--u) * 1) calc(var(--u) * 5);
    font-size: calc(var(--u) * 5);
    font-weight: bold;
}
    #blueStar { width: calc(var(--u) * 13); height: calc(var(--u) * 13); flex-shrink: 0;
        display: flex; align-items: center; justify-content: center; background: #0055a5;
        font-size: calc(var(--u) * 3.8); padding-top: calc(var(--u) * 1);
        clip-path: polygon(50% 0, 65% 30%, 100% 36%, 76% 62%, 82% 98%, 50% 82%,
            18% 98%, 24% 62%, 0 36%, 35% 30%); }
    #blueButtons { position: absolute; top: 8px; right: 8px; }
    </style>`);

    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="blue">
      <div id="blueScreen"><div id="blueFrame">
        <div id="blueBody"><div id="blueSmall"></div><div id="blueBig"></div><div id="blueList"></div></div>
        <div id="blueBar"><div id="blueStar"></div><span id="blueTo"></span></div>
      </div></div>
      <div id="blueButtons">
        <button type="button" id="blueMatrix">Dot matrix</button>
        <button type="button" id="blueTest">Test</button>
        <button type="button" id="blueBack">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
   let lastStop = "", since = 0, drawn = "";
let routeSequence = "", routeStarted = 0;

    el("blueMatrix").onclick = () => el("matrixOn")?.click();
    el("blueTest").onclick = () => el("annTest").click();
    el("blueBack").onclick = () => el("annBack").click();

    setInterval(() => {
        if (el("blue").style.display !== "block" || el("ann").style.display === "none") return;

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

        const key = [view, label, name, route, ...upcoming].join("|");
        if (key === drawn) {
    const [number, to = ""] = route.replace(/^Service\s+/i, "").split(" to ");
    if (route !== routeSequence) {
        routeSequence = route;
        routeStarted = Date.now();
    }
    const phase = Math.floor((Date.now() - routeStarted) / 2000) % 3;
    el("blueStar").textContent = phase === 0 ? number : "";
    el("blueTo").textContent = phase === 1 ? "to" : phase === 2 ? to : "";
    return;
}
        drawn = key;

        el("blueBody").className = view === "listing" ? "listing" : "centred";
        el("blueSmall").textContent =
            { here: "This stop is", listing: "Next stop", next: "The next stop is", message: "" }[view];
        el("blueBig").textContent = name || label;
        el("blueList").replaceChildren(...upcoming.map(text => {
            const line = document.createElement("div");
            line.textContent = text;
            return line;
        }));

const [number, to = ""] = route.replace(/^Service\s+/i, "").split(" to ");

if (route !== routeSequence) {
    routeSequence = route;
    routeStarted = Date.now();
}

const phase = Math.floor((Date.now() - routeStarted) / 2000) % 3;

el("blueStar").textContent = phase === 0 ? number : "";
el("blueTo").textContent =
    phase === 1 ? "to" :
    phase === 2 ? to : "";
    }, 250);

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        const operator = fromJourney ? el("operator").value
            : button.closest("#busResults") ? button.closest("tr").cells[2].textContent : "";

        el("blue").style.display = operator.startsWith(OPERATOR) ? "block" : "none";
        lastStop = drawn = "";
    }, true);
})();

(() => {
    const speech = window.speechSynthesis;
    const originalSpeak = speech.speak.bind(speech);
    let ryan = null;

    function findRyan() {
        const voices = speech.getVoices();

        ryan = voices.find(voice =>
            /microsoft.*ryan|ryan.*microsoft/i.test(voice.name)
        ) || null;

        if (!ryan) {
            console.warn("Microsoft Ryan not found. Available voices:",
                voices.map(voice => voice.name));
        } else {
            console.log("Bluestar voice selected:", ryan.name);
        }
    }

    speech.speak = utterance => {
        const blueScreen = document.getElementById("blue");

        if (blueScreen?.style.display === "block" && ryan) {
            utterance.voice = ryan;
        }

        originalSpeak(utterance);
    };

    findRyan();
    speech.addEventListener("voiceschanged", findRyan);
})();
