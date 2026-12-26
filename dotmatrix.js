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

    function paint() {
        const pixels = pen.getImageData(0, 0, COLS, ROWS).data;
        screen.clearRect(0, 0, COLS * DOT, ROWS * DOT);
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                screen.fillStyle = pixels[(y * COLS + x) * 4 + 3] > 110 ? "#ff9d00" : "#1c1408";
                screen.beginPath();
                screen.arc(x * DOT + 3, y * DOT + 3, 2.4, 0, Math.PI * 2);
                screen.fill();
            }
        }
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

        const label = el("annLabel").textContent;
        const name = el("annName").textContent;
        const message = (label + " " + name).trim();
        if (message !== lastMessage) {
            lastMessage = message;
            start = Date.now();
        }

        pen.clearRect(0, 0, COLS, ROWS);
        pen.font = "bold 15px Arial, sans-serif";
        pen.textBaseline = "middle";

        const width = pen.measureText(message).width;
        const scrolling = width > COLS;
        const messageTime = scrolling ? (COLS + width) * 25 : 6000;
        const elapsed = (Date.now() - start) % (messageTime + 6000);

        if (elapsed < messageTime) {
            if (scrolling) write(message, COLS - elapsed / 25, 19);
            else centre(message, 19);
        } else {
            const title = el("annRoute").textContent;
            const extra = pen.measureText(title).width - COLS;
            if (extra > 0) write(title, -Math.min(extra, Math.max(0, elapsed - messageTime - 1000) / 25), 10);
            else centre(title, 10);
            centre(new Date().toTimeString().slice(0, 5), 28);
        }
        paint();
    }, 50);
})();
