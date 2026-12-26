(() => {
    document.getElementById("exportButton").insertAdjacentHTML("afterend", `
        <button type="button" id="textExport">Export as text</button>
        <button type="button" id="textImport">Import from text</button>
        <div id="textPanel" class="hidden" style="margin:10px 0">
          <p id="textMessage"></p>
          <textarea id="textBox" rows="5" style="width:100%"></textarea>
          <button type="button" id="textLoad">Load journey</button>
          <button type="button" id="textClose">Close</button>
        </div>`);

    const el = id => document.getElementById(id);
    const fields = ["headcode", "destination", "operator", "serviceType"];

    function openPanel(message, text, importing) {
        el("textPanel").classList.remove("hidden");
        el("textLoad").classList.toggle("hidden", !importing);
        el("textMessage").textContent = message;
        el("textBox").value = text;
        el("textBox").select();
    }

    el("textExport").onclick = async () => {
        if (!journey.length) return alert("There’s no journey to export.");
        const data = { stops: journey };
        fields.forEach(id => data[id] = el(id).value);
        const bytes = new TextEncoder().encode(JSON.stringify(data));
        const code = "TRACKLINE:" + btoa(String.fromCharCode(...bytes));

        openPanel("Copy this and send it.", code, false);
        try {
            await navigator.clipboard.writeText(code);
            el("textMessage").textContent = "Copied! Paste it into a message.";
        } catch {
            // the text is already selected, so it can be copied by hand
        }
    };

    el("textImport").onclick = () => openPanel("Paste a Trackline code here.", "", true);
    el("textClose").onclick = () => el("textPanel").classList.add("hidden");

    el("textLoad").onclick = () => {
        let data;
        try {
            const code = el("textBox").value.replace(/\s/g, "");
            if (!code.startsWith("TRACKLINE:")) throw new Error();
            const bytes = Uint8Array.from(atob(code.slice(10)), c => c.charCodeAt(0));
            data = JSON.parse(new TextDecoder().decode(bytes));
            if (!data.stops.every(stop => typeof stop.name === "string")) throw new Error();
        } catch {
            el("textMessage").textContent = "That code doesn’t work. Check the whole thing was copied.";
            return;
        }
        if (journey.length && !confirm("Replace your current journey?")) return;

        journey = data.stops.map(stop => ({
            ...stop,
            time: String(stop.time ?? ""),
            delay: String(stop.delay ?? ""),
            extraDetails: String(stop.extraDetails ?? "")
        }));
        fields.forEach(id => el(id).value = data[id] ?? "");
        saveJourney();
        renderJourney();
        el("textPanel").classList.add("hidden");
    };
})();
