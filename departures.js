// Uses your existing Trackline Worker
const DEPARTURES_API = "https://journey-builder-api.jstew88888888.workers.dev/departures";

document.querySelector("nav").insertAdjacentHTML("beforeend",
    `<button id="departuresTab" onclick="showPage('departures')">Live Departures</button>`);

document.querySelector("main").insertAdjacentHTML("beforeend", `
<div id="departuresPage" class="hidden">
  <section class="panel">
    <h2>Live Departures</h2>
    <form class="rail-search-grid" id="depForm">
      <label>Bus stop code<input id="depStop" placeholder="e.g. 1800SG40541" required></label>
      <label>Date<input id="depDate" type="date"></label>
      <label>Time<input id="depTime" type="time"></label>
      <button class="rail-search-button">Show departures</button>
    </form>
    <p id="depStatus" class="status">Leave date and time empty to see the next buses.</p>
    <p>Don’t know the code? Find your stop on <a href="https://bustimes.org/" target="_blank" rel="noopener noreferrer">bustimes.org</a>. The code is the last part of the web address, after “stops/”.</p>
    <div id="depResults" class="bus-trip-table-wrap"></div>
    <p class="bus-attribution">Departure information from
      <a href="https://bustimes.org/" target="_blank" rel="noopener noreferrer">bustimes.org</a>.</p>
  </section>
</div>`);

const originalShowPage = showPage;
showPage = function (page) {
    originalShowPage(page);
    document.getElementById("departuresPage").classList.toggle("hidden", page !== "departures");
    document.getElementById("departuresTab").classList.toggle("active", page === "departures");
};

document.getElementById("depForm").addEventListener("submit", async event => {
    event.preventDefault();
    const status = document.getElementById("depStatus");
    const results = document.getElementById("depResults");
    const raw = document.getElementById("depStop").value.trim();
    const atco = (raw.match(/stops\/([A-Za-z0-9]+)/)?.[1] || raw).toUpperCase();
    const time = document.getElementById("depTime").value;
    let date = document.getElementById("depDate").value;
    if (time && !date) date = new Date().toLocaleDateString("en-CA");

    results.innerHTML = "";
    status.classList.remove("error");
    status.textContent = "Loading departures...";

    try {
        const params = new URLSearchParams({ atco, date, time });
        const response = await fetch(`${DEPARTURES_API}/?${params}`);
        const data = await response.json();
        if (data.status !== "ok") throw new Error(data.message);

        const page = new DOMParser().parseFromString(data.html, "text/html");
        const rows = [];
        let day = "", headings = [];

        page.querySelectorAll("#departures h3, #departures tr").forEach(el => {
            if (el.tagName === "H3") { day = el.textContent.trim(); return; }
            if (el.querySelector("th")) {
                headings = [...el.cells].map(c => c.textContent.replace(/\u00ad/g, "").trim());
                return;
            }
            el.querySelector(".vehicle")?.remove();
            const cell = name => el.cells[headings.indexOf(name)]?.textContent.trim() || "";
            rows.push([
                el.cells[0]?.textContent.trim(),
                el.cells[1]?.textContent.trim(),
                (day ? day + " " : "") + cell("Scheduled"),
                el.querySelector("s") ? "Cancelled" : cell("Expected") || "-"
            ]);
        });

        if (!rows.length) {
            status.textContent = "No departures found for this stop and time.";
            return;
        }

        const table = document.createElement("table");
        table.className = "bus-trip-table";
        [["Route", "To", "Scheduled", "Expected"], ...rows.slice(0, 10)].forEach((row, i) => {
            const tr = table.insertRow();
            row.forEach(value => {
                const td = document.createElement(i ? "td" : "th");
                td.textContent = value;
                tr.appendChild(td);
            });
        });
        results.appendChild(table);
        status.textContent = "Showing " + Math.min(rows.length, 10) + " departures.";
    } catch (error) {
        status.textContent = error.message || "Could not load departures.";
        status.classList.add("error");
    }
});
