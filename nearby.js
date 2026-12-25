(() => {
    const form = document.getElementById("busForm");
    form.insertAdjacentHTML("beforebegin", `
        <button type="button" id="nearButton">Find stops near me</button>
        <div id="nearList"></div>`);
    const button = document.getElementById("nearButton");
    const list = document.getElementById("nearList");

    function distance(lat, lon, point) {
        const x = (point[0] - lon) * Math.cos(lat * Math.PI / 180);
        return Math.round(Math.hypot(x, point[1] - lat) * 111195);
    }

    function choose(stop) {
        document.getElementById("busCode").value =
            stop.properties.url.split("/").filter(Boolean).pop();
        list.replaceChildren();
        form.requestSubmit();
    }

    async function showStops(position) {
        const { latitude, longitude } = position.coords;
        try {
            const data = await getJson("/nearby", { lat: latitude, lon: longitude });
            const stops = data.stops
                .map(s => ({ ...s, metres: distance(latitude, longitude, s.geometry.coordinates) }))
                .sort((a, b) => a.metres - b.metres)
                .slice(0, 8);

            list.replaceChildren(...stops.map(stop => {
                const info = stop.properties;
                const choice = document.createElement("button");
                choice.type = "button";
                choice.style.cssText = "display:block;width:100%;text-align:left;margin:6px 0";
                const buses = [].concat(info.services || []).join(", ");
                choice.textContent = info.name + " · " + stop.metres + " m" +
                    (buses ? " · Buses: " + buses : "");
                choice.onclick = () => choose(stop);
                return choice;
            }));
            if (!stops.length) list.textContent = "No bus stops found nearby.";
        } catch (error) {
            list.textContent = error.message || "Could not find nearby stops.";
        }
        button.disabled = false;
    }

    button.onclick = () => {
        button.disabled = true;
        list.textContent = "Finding stops near you...";
        navigator.geolocation.getCurrentPosition(showStops, () => {
            list.textContent = "Couldn’t get your location. Check your browser’s location permission.";
            button.disabled = false;
        }, { enableHighAccuracy: true, timeout: 15000 });
    };
})();
