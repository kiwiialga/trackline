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
        if (button?.textContent !== "Announce") return;

        const train = button.closest("#trainResults") !== null;
        const operator = button.closest("tr").cells[train ? 3 : 2].textContent;
        const route = train ? "" : button.closest("tr").cells[0].textContent;
        const style = liveries[operator + "|" + route] || liveries[operator] ||
            liveries.default || { background: "#343c45", text: "white" };
        banner.style.display = operator === "-" ? "none" : "block";
        banner.style.background = style.background;
        banner.style.color = style.text;
                banner.style.webkitTextStroke = style.stroke ? "4px " + style.stroke : "";
        banner.style.paintOrder = "stroke fill";

        const name = document.createElement("strong");
        name.textContent = operator;
        banner.replaceChildren((train ? "Train" : "Bus") + " operated by ", name);
    }, true);
})();
