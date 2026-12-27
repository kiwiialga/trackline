(() => {
    document.getElementById("annBack").insertAdjacentHTML("beforebegin",
        `<button type="button" id="matrixOn" style="margin-left:auto">Dot matrix</button>`);
    document.getElementById("ann").insertAdjacentHTML("beforeend", `
    <div id="matrix" style="display:none;position:fixed;inset:0;z-index:5;background:#111;
        flex-direction:column;justify-content:center;align-items:center;gap:20px;padding:10px">
      <canvas id="matrixCanvas" width="960" height="224"
          style="width:100%;max-width:1100px;background:#050505;border:6px solid #2b2b2b"></canvas>
      <div>
        <button type="button" id="matrixOff">Full screen view</button>
        <button type="button" id="matrixTest">Test</button>
        <button type="button" id="matrixBack">Back</button>
      </div>
    </div>`);

    const el = id => document.getElementById(id);
    const screen = el("matrixCanvas").getContext("2d");
    const COLS = 160, ROWS = 37, DOT = 6;
    const small = document.createElement("canvas");
    small.width = COLS;
    small.height = ROWS;
    const pen = small.getContext("2d", { willReadFrequently: true });
    let lastMessage = "", start = 0;

    function setMatrix(on) {
        el("matrix").style.display = on ? "flex" : "none";
        localStorage.setItem("dotMatrix", on ? "yes" : "no");
    }

    el("matrixOn").onclick = () => setMatrix(true);
    el("matrixOff").onclick = () => setMatrix(false);
    el("matrixTest").onclick = () => el("annTest").click();
    el("matrixBack").onclick = () => el("annBack").click();
    if (localStorage.getItem("dotMatrix") === "yes") setMatrix(true);

    function dot(context, x, y) {
        context.moveTo(x * DOT + 5.4, y * DOT + 3);
        context.arc(x * DOT + 3, y * DOT + 3, 2.4, 0, Math.PI * 2);
    }

    const unlit = document.createElement("canvas");
    unlit.width = COLS * DOT;
    unlit.height = ROWS * DOT;
    const back = unlit.getContext("2d");
    back.fillStyle = "#1c1408";
    back.beginPath();
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) dot(back, x, y);
    }
    back.fill();

    function paint() {
        const pixels = pen.getImageData(0, 0, COLS, ROWS).data;
        screen.clearRect(0, 0, unlit.width, unlit.height);
        screen.drawImage(unlit, 0, 0);
        screen.fillStyle = "#ff9d00";
        screen.beginPath();
        for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] > 110) dot(screen, (i >> 2) % COLS, Math.floor((i >> 2) / COLS));
        }
        screen.fill();
    }
    function write(text, x, y) {
        pen.fillText(text, Math.round(x), y);
    }

    function centre(text, y) {
        const width = pen.measureText(text).width;
        write(text, Math.max(0, (COLS - width) / 2), y, COLS);
    }

        setInterval(() => {
        if (el("ann").style.display === "none" || el("matrix").style.display === "none") return;

        const big = "italic 26px Arial, sans-serif";
        const normal = "bold 15px Arial, sans-serif";

               const wording = {
            "Next stop:": "Next stop",
            "Next station:": "The next station is",
            "This is:": "This stop is"
        };
        const label = el("annLabel").textContent;
        if (label.includes("station")) el("matrix").dataset.train = "yes";
        if (label.includes("stop")) el("matrix").dataset.train = "";
        const train = el("matrix").dataset.train === "yes";

        let name = el("annName").textContent;
        if (!train) {
            // places to cut from the start of names that have no comma
            const places = ["Old Portsmouth", "Portsmouth", "Portsea", "West Leigh"];
            name = name
                .replace(/^.*,\s*/, "")
                .replace(/^.*?\b(opp|adj|o\/s|nr)\b\.?\s+/i, "");
            const place = places.find(p => name.startsWith(p + " "));
            if (place) name = name.slice(place.length + 1);
        }

        const start_ = train && label === "This is:" ? "We are now approaching" : wording[label] || label;
        const message = (start_ + " " + name).trim();
    .replace(/\s*\([^)]*\)/g, "")
    .trim();
        if (message !== lastMessage) {
            lastMessage = message;
            start = Date.now();
        }

        pen.clearRect(0, 0, COLS, ROWS);
        pen.textBaseline = "middle";

        pen.font = big;
        const width = pen.measureText(message).width;
        const scrolling = width > COLS;
        const messageTime = scrolling ? (COLS + width) * 18 : 6000;
        const elapsed = (Date.now() - start) % (messageTime + 6000);

        if (elapsed < messageTime) {
            // next stop: big italics
            if (scrolling) write(message, COLS - elapsed / 18, 19);
            else centre(message, 19);
        } else {
            // route and time: bold if it fits, otherwise thin, otherwise scroll
            const title = el("annRoute").textContent;
            pen.font = normal;
            if (pen.measureText(title).width > COLS) pen.font = "15px Arial, sans-serif";
            const extra = pen.measureText(title).width - COLS;
            if (extra > 0) write(title, -Math.min(extra, Math.max(0, elapsed - messageTime - 1000) / 25), 10);
            else centre(title, 10);
            pen.font = normal;
            centre(new Date().toTimeString().slice(0, 5), 28);
            centre(new Date().toTimeString().slice(0, 5), 28);
        }
        paint();
    }, 50);
})();
