(() => {
    document.querySelector(".present-button").insertAdjacentHTML("afterend",
        ` <button class="present-button" id="dcOpen">Use Driver Console</button>`);
 
    document.head.insertAdjacentHTML("beforeend", `<style>
    #dc { position: fixed; inset: 0; z-index: 2000; background: #121417; color: #fff;
        display: none; overflow-y: auto; }
    #dcInner { max-width: 650px; min-height: 100%; margin: 0 auto; padding: 18px;
        display: flex; flex-direction: column; gap: 12px; }
    #dc h1, .dcBlue { color: #00a2e8; margin: 0; }
    .dcLine { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    #dcName { font-size: 32px; font-weight: bold; }
    #dcTime { border: 1px solid #fff; padding: 10px 18px; font-size: 22px; font-weight: bold; }
    #dc button { margin: 0; font-size: 17px; }
    #dcArrive { background: #22b14c; padding: 18px 30px; }
    #dcDepart { background: #ed1c24; padding: 18px 30px; }
    #dcTableWrap { border: 1px solid #888; height: 220px; overflow: auto; }
    #dc table { font-size: 13px; }
    #dc th { background: #222; }
    #dcClose { background: #00a2e8; }
    </style>`);

    document.body.insertAdjacentHTML("beforeend", `
    <div id="dc"><div id="dcInner">
      <h1>Driver Console</h1>
      <div class="dcBlue" id="dcRoute"></div>
      <h2 class="dcBlue" id="dcLabel"></h2>
      <div class="dcLine">
        <div><div id="dcName"></div><small id="dcInfo"></small></div>
        <div id="dcTime"></div>
      </div>
      <div class="dcLine" style="justify-content:flex-start">
        <button id="dcArrive">Arrived</button>
        <button id="dcDepart">Departed</button>
        <strong id="dcDelay"></strong>
      </div>
      <div id="dcThen"></div>
      <hr style="width:100%">
      <div class="dcLine"><strong>Previous stops</strong><button id="dcUndo">Undo</button></div>
      <div id="dcTableWrap"><table>
        <thead><tr><th>Stop</th><th>Timetabled</th><th>Arrived</th><th>Departed</th><th>Delay</th><th>Info</th></tr></thead>
        <tbody id="dcRows"></tbody>
      </table></div>
      <div class="dcLine" style="margin-top:auto">
        <button id="dcClose">Close console</button>
        <span>the time is now <strong id="dcClock"></strong></span>
      </div>
    </div></div>`);

    const el = id => document.getElementById(id);
    let state, history = [], clock, wake;

    const signature = () => JSON.stringify(journey.map(s => [s.name, s.time]));
    const save = () => localStorage.setItem("driverConsole", JSON.stringify(state));

    function timetabled(stop, type) {
        const text = stop.time || "";
        const match = text.match(new RegExp(type + " (\\d{1,2}:\\d{2})")) || text.match(/\d{1,2}:\d{2}/);
        return match ? match[1] || match[0] : "";
    }

    function difference(actual, planned) {
        if (!planned) return null;
        const minutes = time => time.split(":")[0] * 60 + Number(time.split(":")[1]);
        return ((minutes(actual) - minutes(planned) + 2160) % 1440) - 720;
    }

    const delayText = d => d === null || d === undefined ? "-" : d > 0 ? "+" + d : String(d);

    function draw() {
        const stop = journey[state.i];
        const record = state.records[state.i] || {};
        const finished = !stop || (state.i === journey.length - 1 && record.arr);

        el("dcRoute").textContent = el("headcode").value + " to " + el("destination").value +
            (el("operator").value ? " - " + el("operator").value : "");
        el("dcLabel").textContent = finished ? "Journey complete at"
            : record.arr ? "You are at" : "The next stop is";
        const shown = stop || journey.at(-1);
        el("dcName").textContent = shown.name;
        el("dcInfo").textContent = shown.extraDetails || "";
        el("dcTime").textContent = timetabled(shown, record.arr ? "Dep" : "Arr") || "--:--";
        el("dcArrive").disabled = !!record.arr || !stop;
        el("dcDepart").disabled = finished;

        const last = state.last;
        el("dcDelay").textContent = last === null ? ""
            : last > 0 ? "+" + last + " delay at last stop"
            : last < 0 ? -last + " min early at last stop" : "On time at last stop";

        const then = journey.slice(state.i + 1, state.i + 3).map(s => s.name);
        el("dcThen").textContent = then.length ? "then " + then.join(", ") : "";

        el("dcRows").replaceChildren(...Object.entries(state.records).map(([i, r]) => {
            const row = document.createElement("tr");
            [journey[i].name, journey[i].time || "-", r.arr || "-", r.dep || "-",
                delayText(r.delay), journey[i].extraDetails || ""].forEach(value => {
                row.insertCell().textContent = value;
            });
            return row;
        }));
        el("dcTableWrap").scrollTop = el("dcTableWrap").scrollHeight;
    }

    function press(type) {
        const stop = journey[state.i];
        history.push({ state: JSON.stringify(state), i: state.i, delay: stop.delay });

        const now = new Date().toTimeString().slice(0, 5);
        const record = state.records[state.i] ??= {};
        record[type] = now;
        const delay = difference(now, timetabled(stop, type === "arr" ? "Arr" : "Dep"));
        if (delay !== null) {
            record.delay = state.last = delay;
            stop.delay = delay > 0 ? String(delay) : "";
            saveJourney();
        }
        if (type === "dep") state.i++;
        save();
        draw();
    }

    el("dcArrive").onclick = () => press("arr");
    el("dcDepart").onclick = () => press("dep");

    el("dcUndo").onclick = () => {
        const previous = history.pop();
        if (!previous) return;
        state = JSON.parse(previous.state);
        journey[previous.i].delay = previous.delay;
        saveJourney();
        save();
        draw();
    };

    const tick = () => el("dcClock").textContent = new Date().toLocaleTimeString("en-GB");

    el("dcOpen").onclick = async () => {
        if (!journey.length) return alert("Add some stops to your journey first.");

        const saved = JSON.parse(localStorage.getItem("driverConsole") || "null");
        const resume = saved?.signature === signature() && Object.keys(saved.records).length &&
            confirm("Carry on where you left off? Press Cancel to start again.");
        state = resume ? saved : { signature: signature(), i: 0, records: {}, last: null };
        if (!resume) {
            journey.forEach(s => s.delay = "");
            saveJourney();
        }
        history = [];
        save();

        el("dc").style.display = "block";
        document.body.style.overflow = "hidden";
        draw();
        tick();
        clock = setInterval(tick, 1000);
        wake = await navigator.wakeLock?.request("screen").catch(() => null);
    };

    el("dcClose").onclick = () => {
        el("dc").style.display = "none";
        document.body.style.overflow = "";
        clearInterval(clock);
        wake?.release();
        renderJourney();
    };
})();
