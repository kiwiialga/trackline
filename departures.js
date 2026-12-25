
const LIVE_API = "https://journey-builder-api.jstew88888888.workers.dev";

function liveSection(id, title, label, example, help) {
    return `
  <section class="panel">
    <h2>${title}</h2>
    <form class="rail-search-grid" id="${id}Form">
      <label>${label}<input id="${id}Code" placeholder="${example}" required></label>
      <label>Date<input id="${id}Date" type="date"></label>
      <label>Time<input id="${id}Time" type="time"></label>
      <button class="rail-search-button">Show departures</button>
    </form>
    <p id="${id}Status" class="status">Leave date and time empty to see what’s next.</p>
    <p>${help}</p>
    <div id="${id}Results" class="bus-trip-table-wrap"></div>
  </section>`;
}

document.querySelector("nav").insertAdjacentHTML("beforeend",
    `<button id="departuresTab" onclick="showPage('departures')">Live Departures & NSAs</button>`);

document.querySelector("main").insertAdjacentHTML("beforeend",
    `<div id="departuresPage" class="hidden">` +
    liveSection("bus", "Live Buses", "Bus stop code", "e.g. 1800SG40541",
        `Find your stop on <a href="https://bustimes.org/" target="_blank" rel="noopener noreferrer">bustimes.org</a>. The code is the last part of the web address. Data from bustimes.org.`) +
    liveSection("train", "Live Trains", "Station code", "e.g. WAT",
        `Use the three-letter station code. Data from <a href="https://www.realtimetrains.co.uk/" target="_blank" rel="noopener noreferrer">Realtime Trains</a>.`) +
    `</div>`);

const originalShowPage = showPage;

showPage = function (page) {
    originalShowPage(page);
    document.getElementById("departuresPage").classList.toggle("hidden", page !== "departures");
    document.getElementById("departuresTab").classList.toggle("active", page === "departures");
};

function getTripId(row) {
    const links = [...row.querySelectorAll('a[href*="/trips/"]')];

    for (const link of links) {
        const match = link.getAttribute("href")?.match(/\/trips\/(\d+)/);
        if (match) return match[1];
    }

    return "";
}

// Remove vehicle fleet numbers and registrations appended to destinations.
function cleanBusDestination(value) {
    return value
        .replace(/\s+\d+\s*-\s*[A-Z0-9 ]{5,}$/i, "")
        .trim();
}

async function getBusRows(code, date, time) {
    const atco = (code.match(/stops\/([A-Za-z0-9]+)/)?.[1] || code).toUpperCase();

    if (time && !date) {
        date = new Date().toLocaleDateString("en-CA");
    }

    const data = await getJson("/departures/", { atco, date, time });
    const page = new DOMParser().parseFromString(data.html, "text/html");

    const found = [];
    let day = "";
    let headings = [];

    page.querySelectorAll("#departures h3, #departures tr").forEach(el => {
        if (el.tagName === "H3") {
            day = el.textContent.trim();
            return;
        }

        if (el.querySelector("th")) {
            headings = [...el.cells].map(c =>
                c.textContent.replace(/\u00ad/g, "").trim()
            );
            return;
        }

        const trip = getTripId(el);

        const cell = name => {
            const index = headings.indexOf(name);
            return index >= 0
                ? el.cells[index]?.textContent.trim() || ""
                : "";
        };

        const operatorCell =
            cell("Operator") ||
            el.querySelector(".operator")?.textContent.trim() ||
            "";

        found.push({
            trip,
            route: el.cells[0]?.textContent.trim() || "-",
            to: cleanBusDestination(el.cells[1]?.textContent.trim() || "-"),
            operator: operatorCell || "-",
            scheduled: (day ? day + " " : "") + cell("Scheduled"),
            expected: el.querySelector("s")
                ? "Cancelled"
                : cell("Expected") || "-"
        });
    });

    return Promise.all(found.slice(0, 10).map(async bus => {
        let operator = bus.operator;

        if (bus.trip) {
            try {
                const info = await getJson("/trip", { id: bus.trip });
                operator = info.trip?.operator?.name || operator;
            } catch {
                // Keep the operator from the departure page if available.
            }
        }

        const row = [
            bus.route,
            bus.to,
            operator,
            bus.scheduled,
            bus.expected
        ];

        row.tripId = bus.trip;

        return row;
    }));
}

async function getTrainRows(code, date, time) {
    if (time && !date) {
        date = new Date().toLocaleDateString("en-CA");
    }

    const data = await getJson("/trains", { station: code, date, time });

    const clock = value =>
        String(value || "").match(/T(\d{2}:\d{2})/)?.[1] || "";

    return data.services
        .filter(s =>
            s.temporalData?.departure?.scheduleAdvertised &&
            s.scheduleMetadata?.inPassengerService !== false
        )
        .map(s => {
            const dep = s.temporalData.departure;
            const platform = s.locationMetadata?.platform;
            const cancelled = dep.isCancelled ||
                s.temporalData.displayAs === "CANCELLED";

            return [
                clock(dep.scheduleAdvertised),
                s.scheduleMetadata?.trainReportingIdentity || "-",
                (s.destination || []).map(d =>
                    d.location?.description
                ).join(" & "),
                s.scheduleMetadata?.operator?.name || "-",
                platform?.actual || platform?.planned || "-",
                cancelled
                    ? "Cancelled"
                    : clock(
                        dep.realtimeActual ||
                        dep.realtimeForecast ||
                        dep.realtimeEstimate
                    ) || "-"
            ];
        });
}

async function getJson(path, values) {
    const response = await fetch(
        `${LIVE_API}${path}?${new URLSearchParams(values)}`
    );

    const data = await response.json();

    if (data.status !== "ok") {
        throw new Error(data.message);
    }

    return data;
}

function setUpBoard(id, headings, getRows) {
    const value = part =>
        document.getElementById(id + part).value.trim();

    document.getElementById(id + "Form").addEventListener("submit", async event => {
        event.preventDefault();

        const status = document.getElementById(id + "Status");
        const results = document.getElementById(id + "Results");

        results.innerHTML = "";
        status.classList.remove("error");
        status.textContent = "Loading departures...";

        try {
            const rows = (await getRows(
                value("Code"),
                value("Date"),
                value("Time")
            )).slice(0, 10);

            status.textContent = rows.length
                ? "Showing " + rows.length + " departures."
                : "No departures found for this time.";

            if (!rows.length) return;

            const table = document.createElement("table");
            table.className = "bus-trip-table";

            [headings, ...rows].forEach((row, i) => {
                const tr = table.insertRow();

                if (i > 0 && row.tripId) {
                    tr.dataset.tripId = row.tripId;
                }

                row.forEach(text => {
                    const td = document.createElement(i ? "td" : "th");
                    td.textContent = text;
                    tr.appendChild(td);
                });
            });

            results.appendChild(table);
        } catch (error) {
            status.textContent =
                error.message || "Could not load departures.";
            status.classList.add("error");
        }
    });
}

setUpBoard(
    "bus",
    ["Route", "To", "Operator", "Scheduled", "Expected"],
    getBusRows
);

setUpBoard(
    "train",
    ["Scheduled", "Headcode", "To", "Operator", "Platform", "Expected"],
    getTrainRows
);
