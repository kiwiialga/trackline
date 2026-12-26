(() => {
    const tables = document.getElementById("ttTables");
    const isTime = text => /^\d{1,2}:\d{2}/.test(text || "");

    // lay the table out as a grid, allowing for cells that span rows or columns
    function toGrid(table) {
        const grid = [];
        [...table.rows].forEach((row, r) => {
            grid[r] ??= [];
            let c = 0;
            [...row.cells].forEach(cell => {
                while (grid[r][c] !== undefined) c++;
                for (let down = 0; down < cell.rowSpan; down++) {
                    grid[r + down] ??= [];
                    for (let across = 0; across < cell.colSpan; across++) {
                        grid[r + down][c + across] = cell.textContent;
                    }
                }
                c += cell.colSpan;
            });
        });
        return grid;
    }
 
    function useTrip(stops) {
        if (journey.length && !confirm("Replace your current journey with this trip?")) return;

        journey = stops.map(stop => ({
            name: stop.name, time: stop.time, delay: "", extraDetails: "", busImported: true
        }));
        document.getElementById("headcode").value = ttService.line_name;
        document.getElementById("destination").value = stops.at(-1).name;
        document.getElementById("operator").value = "";
        document.getElementById("serviceType").value = "Stopping passenger";

        saveJourney();
        renderJourney();
        showPage("journey");
        document.getElementById("journeyHeading").scrollIntoView({ block: "center" });
    }

    function addButtons(table) {
        const grid = toGrid(table);
        const columns = Math.max(...grid.map(row => row.length));
        const header = table.insertRow(0);
        header.appendChild(document.createElement("th")).textContent = "Trip";

        for (let c = 1; c < columns; c++) {
            const stops = grid
                .filter(row => isTime(row[c]))
                .map(row => ({ name: row[0], time: row[c].match(/\d{1,2}:\d{2}/)[0] }));
            const cell = header.insertCell();
            if (stops.length < 2) continue;

            const button = document.createElement("button");
                        button.textContent = "↑";
            button.title = "Export to Journey Builder";
            button.style.padding = "3px 8px";
            button.onclick = () => useTrip(stops);
            cell.appendChild(button);
        }
    }

    new MutationObserver(() => {
        tables.querySelectorAll("table:not([data-import])").forEach(table => {
            table.dataset.import = "yes";
            addButtons(table);
        });
    }).observe(tables, { childList: true });
})();


const originalSaveJourney = saveJourney;
saveJourney = () => {
    journey.filter(stop => stop.busImported).forEach(stop => {
        stop.name = stop.name
            .replace(/\([^)]*\)|\bo\/s\b|\b(opp|adj|nr)\b\.?/gi, "")
            .replace(/\s+/g, " ")
            .replace(/\s+,/g, ",")
            .replace(/^[\s,-]+|[\s,-]+$/g, "");
    });
    originalSaveJourney();
};
