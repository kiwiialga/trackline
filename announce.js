(() => {
    let departuresHtml = "", trains = [], stops = [], next = -1, atStop = false;
    let watch = null, wake = null, run = 0, mode = "bus", destination = "", operator = "";
    const savedTrips = {};
    let stationList = null;

    const range = {
        bus: [60, 80, 100, 100],
        train: [800, 900, 1200, 300]
    };

    const originalGetJson = getJson;

    getJson = async (path, values) => {
        const data = await originalGetJson(path, values);

        if (path === "/departures/") departuresHtml = data.html;
        if (path === "/trip") savedTrips[values.id] = data;

        if (path === "/trains") {
            trains = data.services.filter(s =>
                s.temporalData?.departure?.scheduleAdvertised &&
                s.scheduleMetadata?.inPassengerService !== false
            );
        }

        return data;
    };

    document.head.insertAdjacentHTML("beforeend", `<style>
    #ann {
        position: fixed;
        inset: 0;
        z-index: 2000;
        background: white;
        color: #252a30;
        display: none;
        flex-direction: column;
        overflow-y: auto;
    }

    #annHead {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 15px;
        background: #252a30;
        color: white;
        padding: 3vmin 4vmin;
        font-size: clamp(18px, 4vmin, 40px);
    }

    #annBody {
        flex: 1;
        padding: 3vmin 4vmin;
    }

    #annName {
        font-size: clamp(38px, 11vmin, 130px);
        font-weight: bold;
        margin: 1vmin 0 3vmin;
        overflow-wrap: anywhere;
    }

    #annLabel, .annThen {
        font-size: clamp(18px, 3.5vmin, 36px);
    }

    #annList div {
        font-weight: bold;
        margin-top: 1.5vmin;
    }

    #annList div:nth-child(1) {
        font-size: clamp(24px, 6vmin, 64px);
    }

    #annList div:nth-child(2) {
        font-size: clamp(20px, 4.8vmin, 50px);
        color: #46515c;
    }

    #annList div:nth-child(3) {
        font-size: clamp(17px, 3.8vmin, 40px);
        color: #697582;
    }

    #annFoot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 15px;
        padding: 3vmin 4vmin;
        font-size: clamp(17px, 3.5vmin, 36px);
    }
    </style>`);

    document.body.insertAdjacentHTML("beforeend", `
    <div id="ann">
      <div id="annHead">
        <span id="annRoute"></span>
        <button id="annBack">Back</button>
      </div>
      <div id="annBody">
        <div id="annLabel"></div>
        <div id="annName"></div>
        <div class="annThen" id="annThen">then</div>
        <div id="annList"></div>
      </div>
      <div id="annFoot">
        <span id="annMore"></span>
        <button id="annTest">Test</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);

    let extras = { localities: [], renames: {} };
    fetch("./data/exceptions.json")
        .then(response => response.json())
        .then(data => extras = { ...extras, ...data })
        .catch(error => console.error("Could not load exceptions:", error));

    const clean = name => {
        const raw = String(name || "");
        if (extras.renames[raw]) return extras.renames[raw];
        const short = raw
            .replace(/\([^)]*\)/g, "")
            .replace(/^.*,\s*/, "")
            .replace(/^.*?\b(opp|adj|o\/s|nr)\b\.?\s+/i, "")
            .trim();
        const place = extras.localities.find(p => short.startsWith(p + " "));
        const result = place ? short.slice(place.length + 1) : short;
        return extras.renames[result] || result;
    };
    const word = () => mode === "train" ? "station" : "stop";

    function say(text) {
                if (el("ann").dataset.journey === "yes") text = text.replace(/\s*\([^)]*\)/g, "");
                if (mode === "bus") {
            text = text
                .replace(/^Starting announcements\.$/, "Starting announcements with GPS.")
                .replace(/^Next stop: /, "Next stop, ")
                .replace(/^This is (.*)\. Service (.*)\.$/, "This is, $1. This is the service $2.")
                .replace(/^This is (.*), where this bus terminates\.$/, "This is, $1. This bus terminates here.");
        }
        text = text
            .replace(/\bopp\b\.?/gi, "opposite")
            .replace(/\badj\b\.?/gi, "adjacent to")
            .replace(/\bnr\b\.?/gi, "near");

        speechSynthesis.cancel();

        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = "en-GB";

        const hazel = speechSynthesis.getVoices()
            .find(v => v.name.includes(mode === "train" ? "Microsoft Sonia" : "Microsoft Hazel"));

        if (navigator.userAgent.includes("Edg/") && hazel) {
            speech.voice = hazel;
        }

        speechSynthesis.speak(speech);
    }

    function show(label, name) {
        el("annLabel").textContent = label;
        el("annName").textContent = name;
    }

    function draw() {
        show(
            atStop ? "This is:" : "Next " + word() + ":",
            stops[next].name
        );

        const upcoming = stops.slice(next + 1, next + 4);

        el("annThen").style.display =
            upcoming.length ? "block" : "none";

        el("annList").replaceChildren(
            ...upcoming.map(stop => {
                const line = document.createElement("div");
                line.textContent = stop.name;
                return line;
            })
        );

        const goalIndex = stops.length - 1;
        const more = Math.max(0, goalIndex - next);

        el("annMore").textContent = "";

        if (more > 0) {
            const bold = document.createElement("strong");
            bold.textContent = destination;

            el("annMore").append(
                more + " more " + word() +
                (more === 1 ? "" : "s") + " until ",
                bold
            );
        }
    }

    function metres(a, b) {
        const rad = Math.PI / 180;

        const x = (b[0] - a[0]) * rad *
            Math.cos((a[1] + b[1]) * rad / 2);

        const y = (b[1] - a[1]) * rad;

        return Math.hypot(x, y) * 6371000;
    }

    let timer = null;

    function queue(text) {
            if (el("ann").dataset.journey === "yes") text = text.replace(/\s*\([^)]*\)/g, "");
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = "en-GB";

        const hazel = speechSynthesis.getVoices()
            .find(v => v.name.includes("Microsoft Sonia"));

        if (navigator.userAgent.includes("Edg/") && hazel) {
            speech.voice = hazel;
        }

        speechSynthesis.speak(speech);
    }

    function announceNext() {
        clearTimeout(timer);
        atStop = false;
        draw();

        say(
            (mode === "train"
                ? "The next station is "
                : "The next stop is ") +
            stops[next].name + "."
        );
    }

    function arrive() {
        clearTimeout(timer);
        atStop = true;
        draw();

        const here = next;
        const name = stops[here].name;
        const last = here === stops.length - 1;
        const service =
            (operator ? operator + " " : "") +
            "service to " + destination;

        const thisRun = run;

        if (last) endTracking();

        if (mode === "bus") {
            say(
                "This is, " + name +
                (last
                    ? ", This bus terminates here. "
                    : ". Service " + el("annRoute").textContent + ".")
            );
            return;
        }

        say("We are now approaching " + name + ".");
        queue("Please mind the gap between the train and the platform edge.");

        timer = setTimeout(() => {
            if (thisRun !== run) return;

            if (last) {
                say(
                    "This is " + name +
                    ", where this train terminates. All change, please."
                );
                return;
            }

            say("This is " + name + ". This is a " + service + ".");
            queue("The next station will be " + stops[here + 1].name + ".");

            timer = setTimeout(() => {
                if (thisRun !== run) return;

                const calls = stops.slice(here + 1).map(s => s.name);

                say("Welcome aboard this " + service + ".");
                queue("We will be calling at:");

                               const spoken = calls.length > 1
                    ? [...calls.slice(0, -2), calls.at(-2) + " and " + calls.at(-1)]
                    : calls;
                for (let i = 0; i < spoken.length; i += 4) {
                    queue(
                        spoken.slice(i, i + 4).join(", ") +
                        (i + 4 < spoken.length ? "," : ".")
                    );
                }

                queue("The next station is " + calls[0] + ".");
            }, 20000);
        }, 10000);
    }

    function moveOn() {
        if (next >= stops.length - 1) return;

        const wasAtStation = atStop;
        next++;

        if (mode === "train" && wasAtStation) {
            atStop = false;
            draw();
        } else {
            announceNext();
        }
    }

    function closer(here) {
        const after = stops[next + 1];

        return after &&
            metres(here, after.location) <
            metres(here, stops[next].location);
    }

    function update(position) {
        const [arrived, left, passed, accuracy] = range[mode];

        if (position.coords.accuracy > accuracy) return;

        const here = [
            position.coords.longitude,
            position.coords.latitude
        ];

        if (next < 0) {
            const distances = stops.map(s =>
                metres(here, s.location)
            );

            next = distances.indexOf(Math.min(...distances));

            if (distances[next] > arrived && closer(here)) {
                next++;
            }

            announceNext();
            return;
        }

        const distance = metres(here, stops[next].location);

        if (!atStop && distance < arrived) {
            arrive();
        } else if (atStop && distance > left) {
            moveOn();
        } else if (!atStop && distance > passed && closer(here)) {
            moveOn();
        }
    }

    function endTracking() {
        if (watch !== null) {
            navigator.geolocation.clearWatch(watch);
        }

        watch = null;
        wake?.release();
        wake = null;
    }

    function close() {
        run++;
        endTracking();
        speechSynthesis.cancel();
        el("ann").style.display = "none";

        if (document.fullscreenElement) {
            document.exitFullscreen();
        }
    }

    async function busStops(id) {
        const data = savedTrips[id] ||
            await originalGetJson("/trip", { id });

        if (!data || data.status === "error") {
            throw new Error(data?.message || `Trip ${id} request failed.`);
        }

        const trip = data?.trip;
        const headsign = String(trip?.headsign || "").trim();
        if (headsign) {
            destination = headsign;
            const currentTitle = el("annRoute").textContent || "";
            const toIdx = currentTitle.indexOf(" to ");
            if (toIdx !== -1) {
                el("annRoute").textContent = currentTitle.slice(0, toIdx) + " to " + headsign;
            }
        }

        const times = trip?.times;

        if (!Array.isArray(times)) {
            throw new Error("Trip data did not contain a stops list.");
        }

        const mapped = times
            .filter(t =>
                typeof t.stop?.name === "string" &&
                t.stop.name.trim() &&
                Array.isArray(t.stop.location) &&
                t.stop.location.length >= 2 &&
                t.stop.location.every(Number.isFinite)
            )
            .map(t => ({
                name: clean(t.stop.name),
                location: t.stop.location
            }));

        if (!mapped.length) {
            throw new Error(`0 valid stops in ${times.length} rows.`);
        }

        return mapped;
    }

    async function trainStops(uniqueIdentity) {
        if (!stationList) {
            const response = await fetch(
                "https://raw.githubusercontent.com/davwheat/uk-railway-stations/main/stations.json"
            );

            stationList = await response.json();
        }

        const data = await originalGetJson(
            "/service",
            { uniqueIdentity }
        );

        return data.locations
            .filter(p => p.isStop)
            .map(p => {
                const station = stationList.find(s =>
                    p.shortCodes.includes(s.crsCode)
                );

                return station && {
                    name: p.name,
                    location: [station.long, station.lat]
                };
            })
            .filter(Boolean);
    }

    async function start(type, title, to, loadStops) {
                el("ann").dataset.journey = "";
        endTracking();

        const thisRun = ++run;

        mode = type;
        stops = [];
        next = -1;
        atStop = false;
        destination = to;

        el("annRoute").textContent = title;
        el("annList").replaceChildren();
        el("annThen").style.display = "none";
        el("annMore").textContent = "";

        show("Loading " + word() + "s...", "");

        el("ann").style.display = "flex";
        el("ann").requestFullscreen?.().catch(() => {});

        say("Starting announcements.");

        try {
            const loaded = await loadStops();

            if (thisRun !== run) return;
            if (!loaded.length) throw new Error("No stops returned.");

            stops = loaded.map(s => ({ ...s, name: extras.renames[s.name] || s.name }));
        } catch (err) {
            if (thisRun === run) {
                show(
                    "Sorry, I couldn’t load the " + word() + "s.",
                    err?.message || String(err)
                );
            }
            return;
        }

        show("Finding your location...", "");

        watch = navigator.geolocation.watchPosition(
            update,
            () => show(
                "I can’t get your location. Check permissions, or use Test.",
                ""
            ),
            { enableHighAccuracy: true }
        );

        const lock = await navigator.wakeLock
            ?.request("screen")
            .catch(() => null);

        if (thisRun === run) {
            wake = lock;
        } else {
            lock?.release();
        }
    }

    el("annBack").onclick = close;

    el("annTest").onclick = () => {
        if (!stops.length) return;

        endTracking();

        if (next < 0) {
            next = 0;
            announceNext();
        } else if (!atStop) {
            arrive();
        } else {
            moveOn();
        }
    };

    function addButtons(results, makeAction) {
        new MutationObserver(() => {
            const table = results.querySelector("table");

            if (!table || table.dataset.announcementsAdded) return;

            table.dataset.announcementsAdded = "true";

            [...table.rows].slice(1).forEach((row, i) => {
                const values = [...row.cells].map(c => c.textContent);
                const action = makeAction(values, i, row);

                const cell = row.insertCell();
                const button = document.createElement("button");

                button.textContent = "Announce";

                if (action) {
                    button.onclick = action;
                } else {
                    button.onclick = () => {
                        alert(
                            "Sorry, next-stop information is not available for this departure."
                        );
                    };
                }

                cell.appendChild(button);
            });

            table.rows[0].appendChild(
                document.createElement("th")
            );
        }).observe(results, { childList: true });
    }

    addButtons(el("busResults"), ([route, to], i, row) => {
        const id = row.dataset.tripId;

        return id
            ? () => start(
                "bus",
                route + " to " + to,
                to,
                () => busStops(id)
            )
            : null;
    });

    addButtons(el("trainResults"), ([time, headcode, to, company], i) => {
        const id = trains[i] && getUniqueIdentity(trains[i]);

        return id && (() => {
            operator = company === "-" ? "" : company;

            start(
                "train",
                (headcode === "-" ? "" : headcode + "/") + time + " to " + to,
                to,
                () => trainStops(id)
            );
        });
    });

        document.querySelector(".present-button").insertAdjacentHTML("afterend",
        ` <button class="present-button" id="annJourney">Announce journey</button>`);

    el("annJourney").onclick = () => {
        if (!journey.length) return alert("Add some stops to your journey first.");
        const plain = text => text.replace(/\s*\([^)]*\)/g, "").trim();

        const points = journey.map(stop => {
            const saved = locations.find(item => item.name === stop.name);
            const [lat, lon] = String(stop.coords || saved?.coords || "").split(",").map(Number);
            return { name: plain(stop.name), location: lat && lon ? [lon, lat] : null };
        });
        const missing = points.filter(p => !p.location).map(p => p.name);
        if (missing.length) return alert("These stops need coordinates:\n" + missing.join("\n"));

        const to = plain(el("destination").value);
        const train = journey.every(stop => stop.railwayImported);
        operator = el("operator").value;
        start(train ? "train" : "bus", el("headcode").value + " to " + to, to, async () => points);
        el("ann").dataset.journey = "yes";
    };
})();
