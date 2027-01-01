(() => {
    document.head.insertAdjacentHTML("beforeend", `
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css">
    <style>
    .mapWrap { display: grid; grid-template-columns: 1fr 1.4fr; gap: 18px; }
    #stopMap { min-height: 360px; position: relative; z-index: 0; isolation: isolate; border-radius: 5px; }
    #mapName { font-weight: bold; font-style: italic; font-size: 18px; }
    .mapCards { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 14px; }
    .mapCards > div { border: 1px solid #d8dde2; border-radius: 5px; padding: 10px; min-width: 0;
        overflow-wrap: anywhere; font-size: 13px; }
    .mapCards strong { display: block; font-size: 17px; margin-bottom: 6px; }
    .mapCards input { font-size: 13px; padding: 8px; }
    html.dark .mapCards > div { border-color: #383f47; }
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
          <div class="mapCards">
            <div>ID <strong id="mapId">-</strong>Name <strong id="mapShort">-</strong>
              Area <strong id="mapArea">-</strong></div>
            <div>Custom stop on map
              <input id="mapNewName" placeholder="Name">
              <input id="mapNewCoords" placeholder="Co-ordinates">
              <button type="button" class="add" id="mapNewAdd">Add stop</button>
            </div>
          </div>
          <p id="mapNote"></p>
        </div>
        <div id="stopMap"></div>
      </div>
    </section>`);

    // Extra options dropdown
    el("customLocationName").insertAdjacentHTML("afterend", `
        <label for="customLocationCoords">Co-ordinates (optional)</label>
        <input type="text" id="customLocationCoords" placeholder="e.g. 50.7598, -1.2976">
        <p style="font-size:13px">or click on the map below to auto-fill co-ordinates here</p>`);

    const parse = text => {
        const [lat, lon] = String(text || "").split(",").map(Number);
        return lat && lon ? [lat, lon] : null;
    };

    function addCustom(nameBox, coordsBox) {
        const name = el(nameBox).value.trim();
        const coords = el(coordsBox).value.trim();
        if (!name) return alert("Please enter a custom location name.");
        if (coords && !parse(coords)) return alert("Enter co-ordinates like 50.7598, -1.2976");

        journey.push({ name, time: "", delay: "", extraDetails: "", custom: true, coords });
        saveJourney();
        renderJourney();
        el(nameBox).value = el(coordsBox).value = "";
        return true;
    }

    addCustomLocation = () => {
        if (addCustom("customLocationName", "customLocationCoords")) {
            el("customLocationOptions").open = false;
        }
    };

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

        let selected = null, draft = null;
        const pins = [];
        const line = L.polyline([], { color: "#1673c9", weight: 6, opacity: 1, interactive: false })
            .addTo(map);
        const customPins = L.layerGroup().addTo(map);

        locations.forEach(place => {
            const point = parse(place.coords);
            if (!point) return;
            const pin = L.circleMarker(point, { radius: 8, weight: 2, color: "white",
                fillOpacity: 1, bubblingMouseEvents: false }).addTo(map);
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

        function clearDraft() {
            draft?.remove();
            draft = null;
        }

        // clicking empty space starts a custom stop
        map.on("click", ({ latlng }) => {
            const spot = latlng.wrap();
            const coords = spot.lat.toFixed(6) + ", " + spot.lng.toFixed(6);
            el("mapNewCoords").value = el("customLocationCoords").value = coords;
            clearDraft();
            draft = L.circleMarker(spot, { radius: 8, weight: 2, color: "white",
                fillColor: "#8a2f7c", fillOpacity: 1, interactive: false }).addTo(map);
        });

        function refresh() {
            line.setLatLngs(journey.map(stop => parse(stop.coords ||
                locations.find(place => place.name === stop.name)?.coords)).filter(Boolean));

            customPins.clearLayers();
            journey.filter(stop => stop.custom && parse(stop.coords)).forEach(stop => {
                L.circleMarker(parse(stop.coords), { radius: 8, weight: 2, color: "white",
                    fillColor: "#8a2f7c", fillOpacity: 1, interactive: false }).addTo(customPins);
            });

            pins.forEach(({ place, pin }) => pin.setStyle({
                fillColor: place === selected ? "#faae00" : inJourney(place) ? "#34764b" : "#1673c9"
            }));

            const match = selected?.name.match(/^(.*?)\s*\((.*)\)$/);
            el("mapName").textContent = selected ? selected.name : "Tap a pin on the map";
            el("mapId").textContent = selected ? selected.id : "-";
            el("mapShort").textContent = selected ? match?.[1] || selected.name : "-";
            el("mapArea").textContent = match?.[2] || "-";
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
        el("mapNewAdd").onclick = () => {
            if (addCustom("mapNewName", "mapNewCoords")) clearDraft();
        };

        const originalRender = renderJourney;
        renderJourney = (...args) => {
            originalRender(...args);
            refresh();
        };
        new ResizeObserver(() => map.invalidateSize()).observe(el("stopMap"));
        refresh();
    }
})();
