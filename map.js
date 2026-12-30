(() => {
    document.head.insertAdjacentHTML("beforeend", `
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css">
    <style>
    .mapWrap { display: grid; grid-template-columns: 1fr 1.4fr; gap: 18px; }
    #stopMap { height: 320px; position: relative; z-index: 0; isolation: isolate; border-radius: 5px; }
    #mapName { font-weight: bold; font-style: italic; font-size: 18px; }
    html.dark #stopMap .leaflet-tile { filter: invert(1) hue-rotate(180deg) brightness(.9) contrast(.9); }
    html.dark #stopMap { background: #121417; }
    @media (max-width: 650px) { .mapWrap { grid-template-columns: 1fr; } }
    </style>`);

    const el = id => document.getElementById(id);
    el("journeyList").closest(".panel").insertAdjacentHTML("beforebegin", `
    <section class="panel">
      <div class="mapWrap">
        <div>
          <h2>Map of saved locations</h2>
          <p>You have selected:</p>
          <p id="mapName">Tap a pin on the map</p>
          <button type="button" class="add" id="mapAdd" disabled>Add</button>
          <button type="button" class="remove" id="mapRemove" disabled>Remove</button>
          <p id="mapNote"></p>
        </div>
        <div id="stopMap"></div>
      </div>
    </section>`);

    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js";
    script.onload = () => {
        const wait = setInterval(() => {
            if (!locationsLoaded) return;
            clearInterval(wait);
            build();
        }, 200);
    };
    document.head.appendChild(script);

    function build() {
        const map = L.map("stopMap").setView([50.85, -1.3], 9);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        let selected = null;
        const pins = [];
                const line = L.polyline([], { color: "#1673c9", weight: 4, opacity: 0.45, interactive: false })
            .addTo(map);
        locations.forEach(place => {
            const [lat, lon] = String(place.coords || "").split(",").map(Number);
            if (!lat || !lon) return;
            const pin = L.circleMarker([lat, lon], { radius: 8, weight: 2, color: "white", fillOpacity: 1 })
                .addTo(map);
            pin.on("click", () => {
                selected = place;
                refresh();
            });
            pins.push({ place, pin });
        });
        if (pins.length) map.fitBounds(pins.map(p => p.pin.getLatLng()), { padding: [20, 20] });
        if (pins.length < locations.length) {
            el("mapNote").textContent = (locations.length - pins.length) + " locations have no coordinates yet.";
        }

        const inJourney = place => journey.some(stop => stop.name === place.name);

        function refresh() {
                        line.setLatLngs(journey.map(stop => {
                const saved = locations.find(place => place.name === stop.name);
                const [lat, lon] = String(stop.coords || saved?.coords || "").split(",").map(Number);
                return lat && lon ? [lat, lon] : null;
            }).filter(Boolean));
            pins.forEach(({ place, pin }) => pin.setStyle({
                fillColor: place === selected ? "#faae00" : inJourney(place) ? "#34764b" : "#1673c9"
            }));
            el("mapName").textContent = selected ? selected.name : "Tap a pin on the map";
            el("mapAdd").disabled = !selected;
            el("mapRemove").disabled = !selected || !inJourney(selected);
        }

        el("mapAdd").onclick = () => {
            journey.push({ name: selected.name, time: "", delay: "", extraDetails: "" });
            saveJourney();
            renderJourney();
        };
        el("mapRemove").onclick = () => {
            const index = journey.map(stop => stop.name).lastIndexOf(selected.name);
            if (index >= 0) removeLocation(index);
        };

        const originalRender = renderJourney;
        renderJourney = (...args) => {
            originalRender(...args);
            refresh();
        };
        new ResizeObserver(() => map.invalidateSize()).observe(el("stopMap"));
        refresh();
    }

    // custom locations with optional coordinates
    el("customLocationName").insertAdjacentHTML("afterend", `
        <label for="customLocationCoords">Co-ordinates (optional)</label>
        <input type="text" id="customLocationCoords" placeholder="e.g. 50.7598, -1.2976">`);

    addCustomLocation = () => {
        const name = el("customLocationName").value.trim();
        const coords = el("customLocationCoords").value.trim();
        if (!name) return alert("Please enter a custom location name.");
        const [lat, lon] = coords.split(",").map(Number);
        if (coords && !(lat && lon)) return alert("Enter co-ordinates like 50.7598, -1.2976");

        journey.push({ name, time: "", delay: "", extraDetails: "", custom: true, coords });
        saveJourney();
        renderJourney();
        el("customLocationName").value = el("customLocationCoords").value = "";
        el("customLocationOptions").open = false;
    };
})();
