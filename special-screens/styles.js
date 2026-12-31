(() => {
    // to add another screen later, add a line here: its id and how it's displayed
    const styles = {
        standard: { label: "Standard" },
        first1: { label: "First new", id: "first1", show: "block" },
        first: { label: "First old", id: "first", show: "flex" },
        stage: { label: "Stagecoach", id: "stage", show: "flex" },
        blue: { label: "Bluestar", id: "blue", show: "block" },
        vec: { label: "Southern Vectis", id: "vec", show: "block" },
        matrix: { label: "Dot matrix" }
    };
    const el = id => document.getElementById(id);
    console.log("Trackline styles.js loaded");

    document.head.insertAdjacentHTML("beforeend", `<style>
    #matrixOn, #matrixOff, #firstMatrix, #stageMatrix, #blueMatrix { display: none; }
    </style>`);

    const picker = document.createElement("select");
    picker.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);" +
        "z-index:6;width:auto;margin:0;padding:6px";
    Object.entries(styles).forEach(([key, style]) =>
        picker.add(new Option("Style: " + style.label, key)));
    el("ann").appendChild(picker);

    picker.onchange = () => {
        if (picker.value === "matrix") return el("matrixOn").click();
        el("matrixOff").click();
        Object.entries(styles).forEach(([key, style]) => {
            if (style.id && el(style.id)) {
                el(style.id).style.display = key === picker.value ? style.show : "none";
            }
        });
        // nudge the screens so the newly chosen one fills in straight away
        el("annName").textContent = el("annName").textContent;
    };

    // after each Announce, show which style is in use
    document.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (button?.id !== "annJourney" && button?.textContent !== "Announce") return;
        picker.value = el("matrix")?.style.display === "flex" ? "matrix"
            : Object.keys(styles).find(key => {
                const style = styles[key];
                return style.id && el(style.id)?.style.display === style.show;
            }) || "standard";
    }, true);
})();
