// ======================= GLOBAL PAGE LOADER =======================
const menuItems = document.querySelectorAll(".menu li");
const pageArea = document.querySelector(".page-area");

let currentPageName = ""; // helps prevent double loading issues
const forceInitPages = ["vitaltask"]; // pages that must always re-init

// ======================= LOAD PAGE =======================
function loadPage(file) {
  const baseName = file.split("/").pop().replace(".html", "");

  // prevent double loading unless page requires forced init
  if (currentPageName === baseName && !forceInitPages.includes(baseName))
    return;
  currentPageName = baseName;

  fetch(file)
    .then((res) => {
      if (!res.ok) throw new Error("Page not found");
      return res.text();
    })
    .then((html) => {
      pageArea.innerHTML = html;

      // Load CSS + JS
      loadAssets(baseName);
    })
    .catch((err) => {
      console.error(err);
      pageArea.innerHTML = "<h2>404 - Page not found</h2>";
    });
}

// ======================= SIDEBAR MENU =======================
menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    menuItems.forEach((li) => li.classList.remove("active"));
    item.classList.add("active");

    const file = `${item.textContent
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "")}.html`;

    loadPage(file);
  });
});

// DEFAULT LOAD
loadPage("dashboard.html");

// ======================= LOAD CSS + JS =======================
function loadAssets(baseName) {
  // ----------- REMOVE OLD CSS -----------
  document
    .querySelectorAll("link[data-dynamic-css]")
    .forEach((link) => link.remove());

  const cssFile = `css/${baseName}.css`;
  const cssLink = document.createElement("link");
  cssLink.rel = "stylesheet";
  cssLink.href = cssFile + `?v=${Date.now()}`;
  cssLink.dataset.dynamicCss = "true";
  cssLink.onerror = () => cssLink.remove();
  document.head.appendChild(cssLink);

  // ----------- REMOVE OLD JS -----------
  document.querySelectorAll("script[data-dynamic]").forEach((s) => {
    if (typeof window.beforePageUnload === "function") {
      try {
        window.beforePageUnload();
      } catch {}
    }
    s.remove();
  });

  // ----------- LOAD NEW JS -----------
  const scriptFile = `js/${baseName}.js`;
  const script = document.createElement("script");
  script.src = scriptFile + `?v=${Date.now()}`;
  script.dataset.dynamic = "true";

  script.onload = () => {
    console.log(`${baseName}.js loaded`);

    const initName = `init${capitalize(baseName)}`;
    if (typeof window[initName] === "function") {
      window[initName](); // run page-specific init
      console.log(`INIT → ${initName}()`);
    }

    // AUTO SHOW FIRST TASK IF DASHBOARD
    if (
      baseName === "dashboard" &&
      typeof window.showFirstTask === "function"
    ) {
      window.showFirstTask();
      console.log("Auto-loaded first task");
    }

    //  Re-render notifications to prevent missing DOM
    if (typeof window.renderNotifications === "function") {
      window.renderNotifications();
    }
  };

  script.onerror = () => console.warn(`${baseName}.js missing, skipping init`);

  document.body.appendChild(script);
}

// ======================= HELPER =======================
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
