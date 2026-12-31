(() => {
    const bar = document.createElement("div");
    bar.style.cssText = "display:none;position:fixed;left:0;right:0;bottom:0;z-index:3000;" +
        "background:rgba(20,20,20,.75);color:white;padding:12px 16px;font:14px Arial,sans-serif;" +
        "white-space:pre-line;cursor:pointer";
    bar.title = "Tap to close";
    bar.onclick = () => bar.style.display = "none";
    let timer;

    function report(code, title, detail = "") {
        bar.textContent = "Error " + code + ": " + title + (detail ? "\n" + detail : "") + "  ✕";
        (document.fullscreenElement || document.body).appendChild(bar); // visible in full screen too
        bar.style.display = "block";
        clearTimeout(timer);
        timer = setTimeout(() => bar.style.display = "none", 12000);
    }

    // coordinate pop-ups become the bar
    const originalAlert = window.alert.bind(window);
    window.alert = message => {
        const text = String(message);
        if (text.startsWith("These stops need coordinates")) {
            const names = text.split("\n").slice(1);
            const invalid = locations.some(place => place.coords &&
                names.includes(place.name.replace(/\s*\([^)]*\)/g, "").trim()));
            report(invalid ? "1a" : "1", invalid ? "Stop coordinates invalid" : "Stops missing coordinates",
                names.join(", "));
        } else if (text.startsWith("Enter co-ordinates")) {
            report("1a", "Stop coordinates invalid", text);
        } else {
            originalAlert(message);
        }
    };

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
        const response = await originalFetch(...args);
        const url = String(args[0]);
        if (url.includes("workers.dev")) {
            response.clone().json().then(data => {
                if (data.status !== "error") return;
                const message = data.message || "";
                if (response.status === 429 || message.includes("429")) {
                    const train = /Realtime/i.test(message) || /\/(trains|search|service)\b/.test(url);
                    report(train ? "2a" : "2b",
                        (train ? "Realtime Trains" : "Bustimes") + " rate limiting reached",
                        "Wait a minute and try again.");
                } else {
                    report("4", "Server error", message);
                }
            }).catch(() => {});
        }
        return response;
    };

    window.addEventListener("error", event => {
        const source = event.target?.src || event.target?.href || "";
        if (/leaflet|openstreetmap/.test(source)) report("3", "Error loading map");
        else if (event.message) report("5", "Something went wrong", event.message);
    }, true);

    // "couldn't load the stops" on the announcement screen
    const wait = setInterval(() => {
        const label = document.getElementById("annLabel");
        if (!label) return;
        clearInterval(wait);
        new MutationObserver(() => {
            if (label.textContent.startsWith("Sorry, I couldn’t load")) {
                report("1b", "Stop data invalid", document.getElementById("annName").textContent);
            }
        }).observe(label, { childList: true });
    }, 500);
})();
