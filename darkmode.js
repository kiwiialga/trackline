(() => {
    document.head.insertAdjacentHTML("beforeend", `<style>
    html.dark { color-scheme: dark; }
    .dark body { background: #121417; color: #e3e6e9; }
    .dark .panel, .dark .bus-result, .dark .rail-result, .dark .vehicle-result,
    .dark .extra-options-panel, .dark .presentation-screen, .dark #ann {
        background: #1d2126; color: #e3e6e9; border-color: #383f47; }
    .dark input, .dark select { background: #121417; color: #e3e6e9; border-color: #4a525b; }
    .dark th { background: #2b3138; }
    .dark td, .dark th, .dark .vehicle-field, .dark .bus-stop, .dark .rail-search,
    .dark .bus-route-heading, .dark .presentation-stop { border-color: #383f47; }
    .dark .status, .dark .bus-empty, .dark .vehicle-not-found,
    .dark .vehicle-badge { background: #2b3138; color: #e3e6e9; }
    .dark .status.error, .dark .vehicle-error { background: #3d1f22; color: #ffb4b4; }
    .dark .bus-trip-table tbody tr:nth-child(even),
    .dark .presentation-stop:nth-child(even) { background: #252a30; }
    .dark .bus-trip-table tbody tr:hover { background: #303740; }
    .dark p, .dark small, .dark .bus-route-description, .dark .bus-trip-heading,
    .dark .vehicle-type, .dark .presentation-time, .dark .presentation-details,
    .dark #annList div { color: #c5cbd1; }
    .dark a { color: #6cb6ff; }
    #darkToggle { margin-left: auto; flex-shrink: 0; }
    </style>`);

    document.querySelector("header").insertAdjacentHTML("beforeend",
        `<button type="button" id="darkToggle"></button>`);
    const button = document.getElementById("darkToggle");

    function setDark(on) {
        document.documentElement.classList.toggle("dark", on);
        button.textContent = on ? "Light mode" : "Dark mode";
    }

    const saved = localStorage.getItem("theme");
    setDark(saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);

    button.onclick = () => {
        const on = !document.documentElement.classList.contains("dark");
        localStorage.setItem("theme", on ? "dark" : "light");
        setDark(on);
    };
})();
