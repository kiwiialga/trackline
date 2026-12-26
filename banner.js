(() => {
    let liveries = {};
    fetch("./data/liveries.json")
        .then(response => response.json())
        .then(data => liveries = data)
        .catch(error => console.error("Could not load liveries:", error));

    document.getElementById("annFoot").insertAdjacentHTML("beforebegin",
        `<div id="annBanner" style="margin:0 4vmin;padding:3vmin 4vmin;flex-shrink:0;
            font-size:clamp(18px,4.5vmin,48px)"></div>`);
    const banner = document.getElementById("annBanner");

    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        const fromJourney = button?.id === "annJourney";
        if (!fromJourney && button?.textContent !== "Announce") return;

        let train, operator, route;
        if (fromJourney) {
            train = journey.every(stop => stop.railwayImported);
            operator = document.getElementById("operator").value.trim();
            route = train ? "" : document.getElementById("headcode").value.trim();
        } else {
            train = button.closest("#trainResults") !== null;
            const cells = button.closest("tr").cells;
            operator = cells[train ? 3 : 2].textContent;
            route = train ? "" : cells[0].textContent;
        }

        const contains = Object.keys(liveries).find(key => {
            const [name, part] = key.split("|*");
            return part && name === operator && route.includes(part);
        });
        const style = liveries[operator + "|" + route] || liveries[contains] ||
            liveries[operator] || liveries.default || { background: "#343c45", text: "white" };

        banner.style.display = !operator || operator === "-" ? "none" : "block";
        banner.style.background = style.background;
        banner.style.color = style.text;
        banner.style.border = "4px solid black";
        banner.style.webkitTextStroke = style.stroke ? "4px " + style.stroke : "";
        banner.style.paintOrder = "stroke fill";

        const name = document.createElement("strong");
        name.textContent = operator;
        banner.replaceChildren((train ? "Train" : "Bus") + " operated by ", name);
    }, true);
})();
