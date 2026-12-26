const TIMETABLE_API = "https://journey-builder-api.jstew88888888.workers.dev/timetable";
let ttService = null;
let ttRequest = 0;

document.getElementById("vehiclesPage").insertAdjacentHTML("beforeend", `
<section class="panel hidden" id="ttPanel">
  <div class="bus-route-heading"><h3 id="ttTitle"></h3><div id="ttDescription" class="bus-route-description"></div></div>
  <label for="ttDate">Date</label><input id="ttDate" type="date">
  <p id="ttStatus" class="status"></p>
  <div id="ttTables"></div>
  <p class="bus-attribution"><a id="ttLink" target="_blank" rel="noopener noreferrer">See the full timetable on bustimes.org</a></p>
</section>`);

const originalCard = createBusRouteCard;
createBusRouteCard = service => {
    const card = originalCard(service);
    const oldButton = card.querySelector("button");
    const button = oldButton.cloneNode();
    button.textContent = "View timetable";
    button.onclick = () => {
        ttService = service;
        document.getElementById("ttDate").value = new Date().toLocaleDateString("en-CA");
        showTimetable();
    };
    oldButton.replaceWith(button);
    return card;
};

const originalSearch = searchBusRoutes;
searchBusRoutes = () => {
    ttRequest++;
    document.getElementById("ttPanel").classList.add("hidden");
    return originalSearch();
};

async function showTimetable() {
    const request = ++ttRequest;
    const panel = document.getElementById("ttPanel");
    const status = document.getElementById("ttStatus");
    const tables = document.getElementById("ttTables");

    document.getElementById("ttTitle").textContent = ttService.line_name;
    document.getElementById("ttDescription").textContent = ttService.description || "";
    document.getElementById("ttLink").href = "https://bustimes.org/services/" + (ttService.slug || "");
    tables.innerHTML = "";
    status.classList.remove("error");
    status.textContent = "Loading timetable...";
    panel.classList.remove("hidden");
    panel.scrollIntoView({ behavior: "smooth" });

    try {
        const params = new URLSearchParams({ id: ttService.id, date: document.getElementById("ttDate").value });
        const response = await fetch(`${TIMETABLE_API}?${params}`);
        const data = await response.json();
        if (request !== ttRequest) return;
        if (data.status !== "ok") throw new Error(data.message);

        const page = new DOMParser().parseFromString(data.html, "text/html");
        const found = page.querySelectorAll("table.timetable");

        found.forEach(source => {
            const heading = document.createElement("h3");
            heading.className = "bus-section-title";
            heading.textContent = source.closest(".grouping")?.querySelector("h2")?.textContent.trim() || "";

            const wrap = document.createElement("div");
            wrap.className = "bus-trip-table-wrap";
            const table = document.createElement("table");
            table.className = "bus-trip-table";
            const body = table.createTBody();

            source.querySelectorAll("tr").forEach(row => {
                const tr = body.insertRow();
                    if (row.classList.contains("minor")) tr.className = "minor";
                [...row.cells].forEach(cell => {
                    const copy = document.createElement(cell.tagName);
                    copy.textContent = cell.textContent.replace(/\s+/g, " ").trim();
                    copy.colSpan = cell.colSpan;
                    copy.rowSpan = cell.rowSpan;
                    if (cell.tagName === "TH") {
                        copy.style.position = "sticky";
                        copy.style.left = "0";
                    }
                    tr.appendChild(copy);
                });
            });

            wrap.appendChild(table);
            tables.append(heading, wrap);
        });

        status.textContent = found.length ? "Swipe or scroll sideways for later times." : "No journeys found for this date.";
    } catch (error) {
        if (request !== ttRequest) return;
        status.textContent = error.message || "Could not load the timetable.";
        status.classList.add("error");
    }
}

document.getElementById("ttDate").addEventListener("change", showTimetable);


document.getElementById("ttTables").insertAdjacentHTML("beforebegin", `
    <div>
      <button type="button" id="ttTiming">Timing points</button>
      <button type="button" id="ttAll">All stops</button>
    </div>`);
document.head.insertAdjacentHTML("beforeend",
    `<style>#ttTables.timing tr.minor { display: none; }</style>`);

function showStopRows(timingOnly) {
    document.getElementById("ttTables").classList.toggle("timing", timingOnly);
    document.getElementById("ttTiming").style.background = timingOnly ? "#1673c9" : "";
    document.getElementById("ttAll").style.background = timingOnly ? "" : "#1673c9";
}

document.getElementById("ttTiming").onclick = () => showStopRows(true);
document.getElementById("ttAll").onclick = () => showStopRows(false);
showStopRows(true);
