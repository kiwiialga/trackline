(() => {
    let departuresHtml = "", stops = [], next = 0, atStop = false, watch = null, wake = null;

    // keep a copy of the departures page, which holds each bus's journey number
    const originalGetJson = getJson;
    getJson = async (path, values) => {
        const data = await originalGetJson(path, values);
        if (path === "/departures/") departuresHtml = data.html;
        return data;
    };

    document.body.insertAdjacentHTML("beforeend", `
    <div id="annBar" class="hidden" style="position:fixed;left:0;right:0;bottom:0;z-index:900;
        background:#252a30;color:white;padding:14px;text-align:center">
      <div id="annText" style="font-size:20px;margin-bottom:8px"></div>
      <button id="annTest">Test</button>
      <button id="annStop" class="remove">Stop</button>
    </div>`);

    function say(text) {
        document.getElementById("annText").textContent = text;
        speechSynthesis.cancel();
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = "en-GB";
        speechSynthesis.speak(speech);
    }

    function metres(a, b) {
        const rad = Math.PI / 180;
        const x = (b[0] - a[0]) * rad * Math.cos((a[1] + b[1]) * rad / 2);
        const y = (b[1] - a[1]) * rad;
        return Math.hypot(x, y) * 6371000;
    }

    function arrive() {
        atStop = true;
        const last = next === stops.length - 1;
        say("This is " + stops[next].name + (last ? ", where this bus terminates." : "."));
        if (last) endTracking();
    }

    function moveOn() {
        if (next >= stops.length - 1) return;
        next++;
        atStop = false;
        say("Next stop: " + stops[next].name + ".");
    }

    function update(position) {
        const here = [position.coords.longitude, position.coords.latitude];
        if (position.coords.accuracy > 100) return;

        if (next < 0) {
            const distances = stops.map(s => metres(here, s.location));
            next = distances.indexOf(Math.min(...distances));
            const after = stops[next + 1];
            if (after && distances[next] > 60 &&
                metres(here, after.location) < metres(stops[next].location, after.location)) next++;
            say("Next stop: " + stops[next].name + ".");
            return;
        }

        const distance = metres(here, stops[next].location);
        const after = stops[next + 1];
        if (!atStop && distance < 60) arrive();
        else if (atStop && distance > 80) moveOn();
        else if (!atStop && after && distance > 100 &&
            metres(here, after.location) < metres(stops[next].location, after.location)) moveOn();
    }

    function endTracking() {
        if (watch !== null) navigator.geolocation.clearWatch(watch);
        watch = null;
        wake?.release();
        wake = null;
    }

    async function start(id) {
        endTracking();
        stops = [];
        document.getElementById("annBar").classList.remove("hidden");
        say("Starting announcements.");
        try {
            const data = await originalGetJson("/trip", { id });
            stops = data.trip.times
                .filter(t => t.stop?.location)
                               .map(t => ({
                    name: t.stop.name.replace(/\([^)]*\)|\b(o\/s|opp|adj)\b/gi, "").replace(/^[\s,]+|[\s,]+$/g, ""),
                    location: t.stop.location
                }));
            if (!stops.length) throw new Error();
        } catch {
            say("Sorry, I couldn’t load the stops for this bus.");
            return;
        }
        next = -1;
        atStop = false;
        watch = navigator.geolocation.watchPosition(update,
            () => say("I can’t get your location."), { enableHighAccuracy: true });
        wake = await navigator.wakeLock?.request("screen").catch(() => null);
    }

    document.getElementById("annTest").onclick = () => {
        if (!stops.length) return;
        endTracking();
        if (next < 0) { next = 0; say("Next stop: " + stops[0].name + "."); }
        else if (!atStop) arrive();
        else moveOn();
    };

    document.getElementById("annStop").onclick = () => {
        endTracking();
        speechSynthesis.cancel();
        document.getElementById("annBar").classList.add("hidden");
    };

    const results = document.getElementById("busResults");
    new MutationObserver(() => {
        const table = results.querySelector("table");
        if (!table) return;
        const page = new DOMParser().parseFromString(departuresHtml, "text/html");
        const buses = [...page.querySelectorAll("#departures tr")].filter(r => !r.querySelector("th"));

        [...table.rows].slice(1).forEach((row, i) => {
            const link = buses[i]?.querySelector('a[href*="/trips/"]')?.getAttribute("href");
            const id = link?.match(/\/trips\/(\d+)/)?.[1];
            const cell = row.insertCell();
            if (!id) return;
            const button = document.createElement("button");
            button.textContent = "Announce";
            button.onclick = () => start(id);
            cell.appendChild(button);
        });
        table.rows[0].appendChild(document.createElement("th"));
    }).observe(results, { childList: true });
})();
