(() => {
    let trains = [];
    const previousGetJson = getJson;
    getJson = async (path, values) => {
        const data = await previousGetJson(path, values);
        if (path === "/trains") {
            trains = data.services.filter(s =>
                s.temporalData?.departure?.scheduleAdvertised &&
                s.scheduleMetadata?.inPassengerService !== false);
        }
        return data;
    };
 
    const okToReplace = () =>
        !journey.length || confirm("Replace your current journey with this trip?");

    async function exportBus(row) {
        const id = row.dataset.tripId;
        if (!id) return alert("Sorry, there’s no journey information for this bus.");
        if (!okToReplace()) return;
        try {
            const data = await getJson("/trip", { id });
            selectedBusTripData = data.trip;
            selectedBusService = null;
            importBusTrip();
        } catch (error) {
            alert("Couldn’t export this bus: " + error.message);
        }
    }

    async function exportTrain(row, train, button) {
        const uniqueIdentity = train && getUniqueIdentity(train);
        if (!uniqueIdentity) return alert("Sorry, there’s no timetable for this train.");
        if (!okToReplace()) return;

        const status = document.getElementById("trainStatus");
        await importRailwayService({
            headcode: row.cells[1].textContent, uniqueIdentity, button, status
        });
        const failed = status.classList.contains("error");
        button.textContent = "↑";
        button.disabled = false;
        if (!failed) {
            showPage("journey");
            document.getElementById("journeyHeading").scrollIntoView({ block: "center" });
        }
    }

    ["bus", "train"].forEach(type => {
        const results = document.getElementById(type + "Results");
        new MutationObserver(() => {
            const table = results.querySelector("table");
            if (!table || table.dataset.exportAdded) return;
            table.dataset.exportAdded = "yes";

            [...table.rows].slice(1).forEach((row, i) => {
                const button = document.createElement("button");
                button.textContent = "↑";
                button.title = "Export to Journey Builder";
                button.style.padding = "7px 11px";
                button.style.marginLeft = "8px";
                button.onclick = () => type === "bus"
                    ? exportBus(row)
                    : exportTrain(row, trains[i], button);
                row.lastElementChild.style.whiteSpace = "nowrap";
                row.lastElementChild.appendChild(button);
            });
        }).observe(results, { childList: true });
    });
})();
