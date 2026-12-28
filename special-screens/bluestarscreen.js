
(() => {
    const OPERATOR = "Bluestar";

    document.head.insertAdjacentHTML("beforeend", `<style>
    #blue { display: none; position: fixed; inset: 0; z-index: 4; }
    #blueScreen { container-type: size; width: 100%; height: 100%; }
    #blueFrame { --u: min(1cqw, 1.6cqh); height: 100%; display: flex; flex-direction: column;
        background: #0055a5; color: white; font-family: Arial, sans-serif; }
    #blueBody { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column;
        justify-content: center; padding: 0 calc(var(--u) * 5); }
    #blueSmall { font-size: calc(var(--u) * 4); margin-bottom: calc(var(--u) * 2); }
    #blueBig { font-size: calc(var(--u) * 11); font-weight: bold; line-height: 1.1; overflow-wrap: anywhere; }
    #blueBody.centred { text-align: center; }

    #blueBody.listing #blueBig {
        font-size: calc(var(--u) * 7.5);
        white-space: nowrap;
        overflow: hidden;
    }
    
#blueBody.listing #blueBig, #blueList div {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding-left: calc(var(--u) * 14);
    padding-right: calc(var(--u) * 2);
}

    #blueList div {
        font-size: calc(var(--u) * 5);
        line-height: calc(var(--u) * 9);
        white-space: nowrap;
        overflow: hidden;
    }

    #blueBody.listing #blueBig span,
    #blueList div span {
        display: inline-block;
        white-space: nowrap;
    }

    @keyframes blueScroll {
        0%, 12% { transform: translateX(0); }
        88%, 100% { transform: translateX(var(--scroll-distance)); }
    }

    #blueBody.listing #blueBig::before, #blueList div::before {
        content: "";
        position: absolute;
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        box-sizing: border-box;
        width: calc(var(--u) * 3);
        height: calc(var(--u) * 3);
        border-radius: 50%;
        border: calc(var(--u) * .6) solid white;
        background: #0055a5;
        z-index: 1;
    }

    #blueBody.listing #blueBig::after, #blueList div:not(:last-child)::after {
        content: "";
        position: absolute;
        left: calc(var(--u) * 1.25);
        top: 50%;
        height: 100%;
        width: calc(var(--u) * .5);
        background: white;
    }

    #blueBar {
        position: relative;
        z-index: 10;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        gap: calc(var(--u) * 3);
        background: #20b1c8;
        padding: calc(var(--u) * 1) calc(var(--u) * 5);
        font-size: calc(var(--u) * 5);
        font-weight: bold;
    }

    #blueStar {
        width: calc(var(--u) * 13);
        height: calc(var(--u) * 13);
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #0055a5;
        font-size: calc(var(--u) * 3.8);
        padding-top: calc(var(--u) * 1);
        clip-path: polygon(50% 0, 65% 30%, 100% 36%, 76% 62%, 82% 98%, 50% 82%,
            18% 98%, 24% 62%, 0 36%, 35% 30%);
    }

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
 let lastStop = "", since = 0, drawn = "", scrollFrame = 0;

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
        if (key === drawn) return;
        drawn = key;

        el("blueBody").className = view === "listing" ? "listing" : "centred";
        el("blueSmall").textContent =
            { here: "This stop is", listing: "Next stop", next: "The next stop is", message: "" }[view];

        el("blueBig").replaceChildren();
        const bigText = document.createElement("span");
        bigText.textContent = name || label;
        el("blueBig").appendChild(bigText);

        el("blueList").replaceChildren(...upcoming.map(text => {
            const line = document.createElement("div");
            const span = document.createElement("span");
            span.textContent = text;
            line.appendChild(span);
            return line;
        }));

        cancelAnimationFrame(scrollFrame);

        requestAnimationFrame(() => {
            const scrollItems = [
                ...(view === "listing" ? [el("blueBig")] : []),
                ...el("blueList").children
            ];

            const overflowing = [];

            scrollItems.forEach(item => {
                const span = item.querySelector("span");
                if (!span) return;

                span.style.animation = "none";
                span.style.transform = "translateX(0)";

                const available = item.clientWidth -
                    parseFloat(getComputedStyle(item).paddingLeft);

                const distance = span.scrollWidth - available;

                if (distance > 0) {
                    overflowing.push({ span, distance });
                }
            });

            if (!overflowing.length) return;

            const longestDistance = Math.max(
                ...overflowing.map(item => item.distance)
            );

            const startTime = performance.now();

            const animate = now => {
                const travelled = ((now - startTime) * 0.04) % longestDistance;

                overflowing.forEach(({ span, distance }) => {
                    span.style.transform =
                        `translateX(-${Math.min(travelled, distance)}px)`;
                });

                scrollFrame = requestAnimationFrame(animate);
            };

            scrollFrame = requestAnimationFrame(animate);
        });
        const [number, to = ""] = route.replace(/^Service\s+/i, "").split(" to ");
        el("blueStar").textContent = number;
        el("blueTo").textContent = "to " + to;

        // shrink long names on "This stop is" and "The next stop is"
        const big = el("blueBig");
        big.style.fontSize = "";

        if (view !== "listing") {
            let size = parseFloat(getComputedStyle(big).fontSize);
            while (big.offsetHeight > el("blueBody").clientHeight * .6 && size > 16) {
                big.style.fontSize = --size + "px";
            }
        }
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

    // Ryan's voice, with 2 second gaps between route number, "to" and destination
    const speak = speechSynthesis.speak.bind(speechSynthesis);
    const cancel = speechSynthesis.cancel.bind(speechSynthesis);
    let turn = 0, pause = null;

    speechSynthesis.cancel = () => {
        turn++;
        clearTimeout(pause);
        cancel();
    };

    speechSynthesis.speak = speech => {
        if (el("blue").style.display !== "block") return speak(speech);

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
                if (turn === thisTurn && i < parts.length - 1) {
                    pause = setTimeout(() => sayPart(i + 1), 1000);
                }
            };

            speak(part);
        };

        sayPart(0);
    };
})();
