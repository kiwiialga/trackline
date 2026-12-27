(() => {
    document.getElementById("annBody").insertAdjacentHTML("afterend", `
    <div id="calling" style="display:none;flex:1;min-height:0;flex-direction:column;padding:2vmin 4vmin">
      <strong id="callingIntro" style="font-size:clamp(16px,3.2vmin,34px);margin-bottom:2vmin"></strong>
      <div id="callingList" style="flex:1;min-height:0;overflow-y:auto;font-weight:bold;
          font-size:clamp(28px,8vmin,90px);line-height:1.35"></div>
    </div>`);

    const el = id => document.getElementById(id);
    let collecting = false, intro = "", names = [], timer = null, bannerWas = "";

    function hide() {
        if (!timer) return;
        clearInterval(timer);
        timer = null;
        el("calling").style.display = "none";
        el("annBody").style.display = "";
        if (el("annBanner")) el("annBanner").style.display = bannerWas;
    }

    function show() {
        hide();
        el("callingIntro").textContent = intro;
        el("callingList").replaceChildren(...names.map(name => {
            const line = document.createElement("div");
            line.textContent = name;
            return line;
        }));
        el("annBody").style.display = "none";
        el("calling").style.display = "flex";
                if (el("matrix")) el("matrix").dataset.calling = intro + " " + names.join(", ") + ".";
        const banner = el("annBanner");
        if (banner) {
            bannerWas = banner.style.display;
            banner.style.display = "none";
        }

        const list = el("callingList");
        list.scrollTop = 0;
        let position = 0, ticks = 0, endTicks = 0;
        timer = setInterval(() => {
            if (++ticks < 70) return; // short pause at the top
            position += 1.25;
            list.scrollTop = position;
            const atEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 2;
            if (atEnd && ++endTicks > 170) hide();
        }, 30);
    }

    const originalSpeak = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = speech => {
        const text = speech.text;
        if (text.startsWith("Welcome aboard this")) {
            collecting = true;
            names = [];
            intro = text.replace("aboard", "onboard") + " We will be calling at:";
        } else if (collecting && text.startsWith("The next station is")) {
            collecting = false;
            const last = names.pop();
            if (last) {
                const and = last.lastIndexOf(" and ");
                names.push(...(and > 0 ? [last.slice(0, and), last.slice(and + 5)] : [last]));
            }
            show();
        } else if (collecting && !text.startsWith("We will be calling")) {
            names.push(...text.replace(/[.,]$/, "").split(", "));
        }
        originalSpeak(speech);
    };

    // any new announcement, or Back, returns to the normal screen
    const originalCancel = speechSynthesis.cancel.bind(speechSynthesis);
    speechSynthesis.cancel = () => {
                if (el("matrix")) el("matrix").dataset.calling = "";
        collecting = false;
        hide();
        originalCancel();
    };
})();
