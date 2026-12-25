(() => {
    let departuresHtml = "", stops = [], next = -1, atStop = false, watch = null, wake = null, run = 0;
    const savedTrips = {};

    const originalGetJson = getJson;
    getJson = async (path, values) => {
        const data = await originalGetJson(path, values);
        if (path === "/departures/") departuresHtml = data.html;
        if (path === "/trip") savedTrips[values.id] = data;
        return data;
    };

    document.head.insertAdjacentHTML("beforeend", `<style>
    #ann { position: fixed; inset: 0; z-index: 2000; background: white; color: #252a30;
        display: none; flex-direction: column; overflow-y: auto; }
    #annHead { display: flex; justify-content: space-between; align-items: center; gap: 15px;
        background: #252a30; color: white; padding: 3vmin 4vmin; font-size: clamp(18px, 4vmin, 40px); }
    #annBody { flex: 1; padding: 3vmin 4vmin; }
    #annName { font-size: clamp(38px, 11vmin, 130px); font-weight: bold; margin: 1vmin 0 3vmin;
        overflow-wrap: anywhere; }
    #annLabel, .annThen { font-size: clamp(18px, 3.5vmin, 36px); }
    #annList div { font-weight: bold; margin-top: 1.5vmin; }
    #annList div:nth-child(1) { font-size: clamp(24px, 6vmin, 64px); }
    #annList div:nth-child(2) { font-size: clamp(20px, 4.8vmin, 50px); color: #46515c; }
    #annList div:nth-child(3) { font-size: clamp(17px, 3.8vmin, 40px); color: #697582; }
    #annFoot { display: flex; justify-content: space-between; align-items: center; gap: 15px;
        padding: 3vmin 4vmin; font-size: clamp(17px, 3.5vmin, 36px); }
    </style>`);

    document.body.insertAdjacentHTML("beforeend", `
    <div id="ann">
      <div id="annHead"><span id="annRoute"></span><button id="annBack">Back</button></div>
      <div id="annBody">
        <div id="annLabel"></div>
        <div id="annName"></div>
        <div class="annThen" id="annThen">then</div>
        <div id="annList"></div>
      </div>
      <div id="annFoot"><span id="annMore"></span><button id="annTest">Test</button></div>
    </div>`);

    const el = id => document.getElementById(id);
    const clean = name => name.replace(/\([^)]*\)|\bo\/s\b/gi, "").replace(/^[\s,]+|[\s,]+$/g, "");
    let destination = "";

    function say(text) {
        speechSynthesis.cancel();
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = "en-GB";
        const hazel = speechSynthesis.getVoices().find(v => v.name.includes("Microsoft Hazel"));
        if (navigator.userAgent.includes("Edg/") && hazel) speech.voice = hazel;
        speechSynthesis.speak(speech);
    }

    function show(label, name) {
        el("annLabel").textContent = label;
        el("annName").textContent = name;
    }

    function draw() {
        show(atStop ? "This is:" : "Next stop:", stops[next].name);
        const upcoming = stops.slice(next + 1, next + 4);
        el("annThen").style.display = upcoming.length ? "block" : "none";
        el("annList").replaceChildren(...upcoming.map(stop => {
            const line = document.createElement("div");
            line.textContent = stop.name;
            return line;
        }));
        const more = stops.length - 1 - next - upcoming.length;
        el("annMore").textContent = "";
        if (more > 0) {
            const bold = document.createElement("strong");
            bold.textContent = destination;
            el("annMore").append(more + " more stop" + (more === 1 ? "" : "s") + " until ", bold);
        }
    }

    function metres(a, b) {
        const rad = Math.PI / 180;
        const x = (b[0] - a[0]) * rad * Math.cos((a[1] + b[1]) * rad / 2);
        const y = (b[1] - a[1]) * rad;
        return Math.hypot(x, y) * 6371000;
    }

    function announceNext() {
        atStop = false;
        draw();
        say("Next stop: " + stops[next].name + ".");
    }

    function arrive() {
        atStop = true;
        draw();
        const last = next === stops.length - 1;
        say("This is " + stops[next].name + (last
            ? ", where this bus terminates."
            : ". Service " + el("annRoute").textContent + "."));
        if (last) endTracking();
    }

    function moveOn() {
        if (next >= stops.length - 1) return;
        next++;
        announceNext();
    }

    function closer(here) {
        const after = stops[next + 1];
        return after && metres(here, after.location) < metres(stops[next].location, after.location);
    }

    function update(position) {
        if (position.coords.accuracy > 100) return;
        const here = [position.coords.longitude, position.coords.latitude];

        if (next < 0) {
            const distances = stops.map(s => metres(here, s.location));
            next = distances.indexOf(Math.min(...distances));
            if (distances[next] > 60 && closer(here)) next++;
            announceNext();
            return;
        }

        const distance = metres(here, stops[next].location);
        if (!atStop && distance < 60) arrive();
        else if (atStop && distance > 80) moveOn();
        else if (!atStop && distance > 100 && closer(here)) moveOn();
    }

    function endTracking() {
        if (watch !== null) navigator.geolocation.clearWatch(watch);
        watch = null;
        wake?.release();
        wake = null;
    }

    function close() {
        run++;
        endTracking();
        speechSynthesis.cancel();
        el("ann").style.display = "none";
        if (document.fullscreenElement) document.exitFullscreen();
    }

    async function start(id, route, to) {
        endTracking();
        const thisRun = ++run;
        stops = [];
        next = -1;
        atStop = false;
        destination = to;
        el("annRoute").textContent = route + " to " + to;
        el("annList").replaceChildren();
        el("annThen").style.display = "none";
        el("annMore").textContent = "";
        show("Loading stops...", "");
        el("ann").style.display = "flex";
        el("ann").requestFullscreen?.().catch(() => {});
        say("Starting announcements.");

        try {
            const data = savedTrips[id] || await originalGetJson("/trip", { id });
            if (thisRun !== run) return;
            stops = data.trip.times
                .filter(t => t.stop?.location)
                .map(t => ({ name: clean(t.stop.name), location: t.stop.location }));
            if (!stops.length) throw new Error();
        } catch {
            if (thisRun === run) show("Sorry, I couldn’t load the stops for this bus.", "");
            return;
        }

        show("Finding your location...", "");
        watch = navigator.geolocation.watchPosition(update,
            () => show("I can’t get your location. Check permissions, or use Test.", ""),
            { enableHighAccuracy: true });
        const lock = await navigator.wakeLock?.request("screen").catch(() => null);
        if (thisRun === run) wake = lock;
        else lock?.release();
    }

    el("annBack").onclick = close;
    el("annTest").onclick = () => {
        if (!stops.length) return;
        endTracking();
        if (next < 0) { next = 0; announceNext(); }
        else if (!atStop) arrive();
        else moveOn();
    };

    const results = el("busResults");
    new MutationObserver(() => {
        const table = results.querySelector("table");
        if (!table) return;
        const page = new DOMParser().parseFromString(departuresHtml, "text/html");
        const buses = [...page.querySelectorAll("#departures tr")].filter(r => !r.querySelector("th"));

        [...table.rows].slice(1).forEach((row, i) => {
            const route = row.cells[0].textContent, to = row.cells[1].textContent;
            const link = buses[i]?.querySelector('a[href*="/trips/"]')?.getAttribute("href");
            const id = link?.match(/\/trips\/(\d+)/)?.[1];
            const cell = row.insertCell();
            if (!id) return;
            const button = document.createElement("button");
            button.textContent = "Announce";
            button.onclick = () => start(id, route, to);
            cell.appendChild(button);
        });
        table.rows[0].appendChild(document.createElement("th"));
    }).observe(results, { childList: true });
})();
