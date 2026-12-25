(() => {
    document.head.insertAdjacentHTML("beforeend", `<style>
    #board { position: fixed; inset: 0; z-index: 2000; background: #000; color: #fff;
        display: none; flex-direction: column; padding: 2vmin 3vmin; font-weight: bold; }
    .board-top { display: flex; justify-content: space-between; align-items: center;
        gap: 2vmin; font-size: clamp(18px, 4vmin, 48px); color: #ffb000; }
    .board-row { flex: 1; min-height: 0; max-height: 10%; display: grid; align-items: center;
        grid-template-columns: 7ch 1fr 6ch 10ch; gap: 1ch; border-bottom: 1px solid #333;
        font-size: clamp(13px, 3.2vmin, 40px); }
    .board-row small { display: block; font-size: .6em; color: #aaa; font-weight: normal; }
    </style>`);

    document.body.insertAdjacentHTML("beforeend", `<div id="board">
      <div class="board-top"><span id="boardTitle"></span><span id="boardClock"></span>
        <button id="boardClose">Back</button></div>
      <div id="boardRows" style="flex:1; min-height:0; display:flex; flex-direction:column"></div>
    </div>`);

    const board = document.getElementById("board");
    let timer;

    function addRow(time, main, detail, extra, expected) {
        const row = document.createElement("div");
        row.className = "board-row";
        [time, main, extra, expected].forEach((text, i) => {
            const cell = document.createElement("div");
            cell.textContent = text;
            if (i === 1 && detail) {
                const small = document.createElement("small");
                small.textContent = detail;
                cell.appendChild(small);
            }
            row.appendChild(cell);
        });
        document.getElementById("boardRows").appendChild(row);
    }

    function openBoard(id, table) {
        const [headings, ...rows] = [...table.rows].map(r => [...r.cells].map(c => c.textContent));
        const train = id === "train";
        const code = document.getElementById(id + "Code").value.trim().toUpperCase().split("/").pop();
        document.getElementById("boardTitle").textContent =
            (train ? "Train" : "Bus") + " departures · " + code;
        document.getElementById("boardRows").innerHTML = "";
        addRow("Time", "Destination", "", train ? "Plat" : "Route", "Expected");

        rows.forEach(values => {
            const get = name => values[headings.indexOf(name)] || "";
            const time = get("Scheduled").slice(-5);
            let expected = get("Expected");
            if (expected === "-") expected = "Scheduled";
            else if (expected === time) expected = "On time";
            addRow(time, get("To"),
                                train ? get("Headcode") + " · " + get("Operator") : get("Operator"),
                get(train ? "Platform" : "Route"), expected);
        });

        const tick = () => document.getElementById("boardClock").textContent =
            new Date().toLocaleTimeString("en-GB");
        tick();
        clearInterval(timer);
        timer = setInterval(tick, 1000);
        board.style.display = "flex";
        board.requestFullscreen?.().catch(() => {});
    }

    function closeBoard() {
        board.style.display = "none";
        clearInterval(timer);
        if (document.fullscreenElement) document.exitFullscreen();
    }

    document.getElementById("boardClose").onclick = closeBoard;
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeBoard(); });
    document.addEventListener("fullscreenchange", () => {
        if (!document.fullscreenElement) closeBoard();
    });

    ["bus", "train"].forEach(id => {
        const results = document.getElementById(id + "Results");
        const button = document.createElement("button");
        button.textContent = "Show departure board";
        button.className = "hidden";
        results.after(button);
        button.onclick = () => openBoard(id, results.querySelector("table"));
        new MutationObserver(() =>
            button.classList.toggle("hidden", !results.querySelector("table"))
        ).observe(results, { childList: true });
    });
})();
