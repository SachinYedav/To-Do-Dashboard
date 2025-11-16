document.addEventListener("DOMContentLoaded", () => {
  /* ===============================
     1️Notification Engine
     =============================== */
  const NotificationEngine = (() => {
    const KEY = "app_notifications";
    const load = () => JSON.parse(localStorage.getItem(KEY) || "[]");
    const save = (list) => localStorage.setItem(KEY, JSON.stringify(list));

    const render = () => {
      const el = document.getElementById("notifList");
      if (!el) return;
      const list = load();

      if (!list.length) {
        el.innerHTML = `<p style="padding:10px;color:#777;">No Notifications</p>`;
        return;
      }

      el.innerHTML = list
        .map(
          (n) => `
        <div class="notif-item" data-id="${n.id}">
          <p>${n.message} <span>${timeAgo(n.time)}</span></p>
          <p class="priority">Priority: <span class="${n.priority}">${
            n.priorityText
          }</span></p>
          <button class="remove-btn">Remove</button>
        </div>
      `
        )
        .join("");

      // Attach remove handlers
      el.querySelectorAll(".remove-btn").forEach((btn) => {
        btn.onclick = () => {
          const id = btn.parentElement.dataset.id;
          const updated = load().filter((x) => x.id !== id);
          save(updated);
          render();
        };
      });
    };

    const add = ({ message, priority = "low", priorityText = "Low" }) => {
      const list = load();
      list.unshift({
        id: Date.now().toString() + Math.random().toString(36).slice(2, 5),
        message,
        priority,
        priorityText,
        time: Date.now(),
      });
      save(list);
      render();
    };

    const timeAgo = (ts) => {
      const seconds = Math.floor((Date.now() - ts) / 1000);
      if (seconds < 60) return `${seconds}s`;
      const mins = Math.floor(seconds / 60);
      if (mins < 60) return `${mins}m`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs}h`;
      const days = Math.floor(hrs / 24);
      return days === 1 ? "Yesterday" : `${days} days ago`;
    };

    window.notifySuccess = (msg) =>
      add({ message: msg, priority: "success", priorityText: "Success" });
    window.notifyError = (msg) =>
      add({ message: msg, priority: "error", priorityText: "Error" });
    window.notifyInfo = (msg) =>
      add({ message: msg, priority: "info", priorityText: "Info" });

    render(); // initial render
    return { add, render, load };
  })();

  /* ===============================
     Search Bar
     =============================== */
  const searchInput = document.querySelector(".search-bar input");
  const searchBtn = document.getElementById("search-bar-icon");

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, "")
      .trim();
  }

  function fuzzyMatch(target, query) {
    const t = normalizeText(target);
    const q = normalizeText(query);
    if (!q) return false;
    return q.split(" ").some((w) => t.includes(w));
  }

  function searchHandler() {
    const query = normalizeText(searchInput.value);
    if (!query) return;

    // Menu links
    const menuLinks = Array.from(document.querySelectorAll(".menu li"));
    const matchedMenu = menuLinks.find((link) =>
      fuzzyMatch(link.textContent, query)
    );
    if (matchedMenu) {
      matchedMenu.click();
      return;
    }

    // Tasks
    const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    const matchedTasks = tasks.filter((t) => fuzzyMatch(t.title, query));
    if (!matchedTasks.length) return;

    const selectedTask =
      matchedTasks[Math.floor(Math.random() * matchedTasks.length)];
    loadPage("mytask.html");

    setTimeout(() => {
      const taskCard = document.querySelector(
        `#task-list .task-card[data-id="${selectedTask.id}"]`
      );
      if (taskCard) {
        taskCard.scrollIntoView({ behavior: "smooth", block: "center" });
        taskCard.click();
      }
    }, 50);
  }

  if (searchBtn) searchBtn.addEventListener("click", searchHandler);
  if (searchInput)
    searchInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") searchHandler();
    });

  /* ===============================
      Calendar + Day/Date Update
     =============================== */
  const dayText = document.getElementById("dayText");
  const dateText = document.getElementById("dateText");

  function updateDayDate() {
    const d = new Date();
    if (dayText)
      dayText.textContent = d.toLocaleDateString("en-US", { weekday: "long" });
    if (dateText)
      dateText.textContent = `${d.getDate()}/${
        d.getMonth() + 1
      }/${d.getFullYear()}`;
  }

  updateDayDate();

  // Calendar render
  let curr = new Date(),
    month = curr.getMonth(),
    year = curr.getFullYear();
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  function renderCalendar() {
    const daysBox = document.getElementById("calendarDays");
    if (!daysBox) return;

    let firstDay = new Date(year, month, 1).getDay();
    if (firstDay === 0) firstDay = 7; // Sunday = 7
    const lastDate = new Date(year, month + 1, 0).getDate();
    const monthYear = document.getElementById("monthYear");
    if (monthYear) monthYear.textContent = `${months[month]} ${year}`;

    daysBox.innerHTML = "";
    for (let i = 1; i < firstDay; i++)
      daysBox.innerHTML += `<span class="empty"></span>`;

    for (let d = 1; d <= lastDate; d++) {
      const isToday =
        d === curr.getDate() &&
        month === curr.getMonth() &&
        year === curr.getFullYear();
      const el = document.createElement("span");
      if (isToday) el.className = "today";
      el.textContent = d;
      el.onclick = () => {
        document
          .querySelectorAll("#calendarDays span")
          .forEach((s) => s.classList.remove("selected"));
        el.classList.add("selected");
        const selDate = document.getElementById("selectedDate");
        if (selDate) selDate.value = `${d}/${month + 1}/${year}`;
      };
      daysBox.appendChild(el);
    }
  }

  renderCalendar();
  const prevMonth = document.getElementById("prevMonth");
  const nextMonth = document.getElementById("nextMonth");
  if (prevMonth)
    prevMonth.onclick = () => {
      month--;
      if (month < 0) {
        month = 11;
        year--;
      }
      renderCalendar();
    };
  if (nextMonth)
    nextMonth.onclick = () => {
      month++;
      if (month > 11) {
        month = 0;
        year++;
      }
      renderCalendar();
    };

  /* ===============================
      Hamburger Menu
     =============================== */
  const hamburger = document.querySelector(".hamburger");
  const sidebar = document.querySelector(".sidebar");
  if (hamburger)
    hamburger.addEventListener("click", () =>
      sidebar.classList.toggle("active")
    );
  document.querySelectorAll(".menu li").forEach((item) => {
    item.addEventListener("click", () => {
      if (window.innerWidth <= 1024) sidebar.classList.remove("active");
    });
  });

  /* ===============================
      Popup + Confirm Modals
     =============================== */
  const popup = document.getElementById("popup");
  const popupText = document.getElementById("popupText");
  const popupIcon = document.getElementById("popupIcon");
  const popupClose = document.getElementById("popupClose");
  let popupTimeout = null;

  function showPopup(message, type = "info", autoHide = true, ms = 3000) {
    if (!popup) return;
    popup.className = "popup " + type + " show";
    popupText.textContent = message;
    popupIcon.innerHTML =
      type === "success"
        ? '<i class="fa-solid fa-check"></i>'
        : type === "error"
        ? '<i class="fa-solid fa-triangle-exclamation"></i>'
        : '<i class="fa-solid fa-circle-info"></i>';
    if (popupTimeout) clearTimeout(popupTimeout);
    if (autoHide)
      popupTimeout = setTimeout(() => popup.classList.remove("show"), ms);
  }

  if (popupClose)
    popupClose.addEventListener("click", () => popup.classList.remove("show"));

  const confirmOverlay = document.getElementById("confirmOverlay");
  const confirmYes = document.getElementById("confirmYes");
  const confirmNo = document.getElementById("confirmNo");

  function showConfirm(message, onYes, onNo) {
    if (!confirmOverlay) return;
    document.getElementById("confirmText").textContent = message;
    confirmOverlay.classList.add("show");
    confirmOverlay.style.display = "flex";
    confirmYes.onclick = () => {
      confirmOverlay.classList.remove("show");
      confirmOverlay.style.display = "none";
      if (onYes) onYes();
    };
    confirmNo.onclick = () => {
      confirmOverlay.classList.remove("show");
      confirmOverlay.style.display = "none";
      if (onNo) onNo();
    };
  }

  /* ===============================
      Notification / Calendar Popups Open
     =============================== */
  const notifIcon = document.querySelector(
    ".notification-bar .icon-btn:first-child"
  );
  const calIcon = document.querySelector(
    ".notification-bar .icon-btn:last-child"
  );

  const notifPopup = document.querySelector(".notifications");
  const calPopup = document.querySelector(".calendar");

  if (calPopup && !calPopup.querySelector(".close-btn")) {
    const btn = document.createElement("button");
    btn.className = "close-btn";
    btn.textContent = "✕";
    calPopup.querySelector(".calendar-header").appendChild(btn);
    btn.onclick = () => closePopup(calPopup);
    // Notification popup close button
    const notifCloseBtn = notifPopup
      ? notifPopup.querySelector(".close-btn")
      : null;
    if (notifCloseBtn)
      notifCloseBtn.addEventListener("click", () => closePopup(notifPopup));
  }

  function positionPopup(popup, icon) {
    const rect = icon.getBoundingClientRect();
    const margin = 8;
    let left = rect.right - (popup.offsetWidth || 360);
    if (left < 10) left = 10;
    if (window.innerWidth < 420) {
      popup.style.left = "10px";
      popup.style.right = "10px";
    } else {
      popup.style.left = `${left}px`;
      popup.style.right = "auto";
    }
    popup.style.top = `${rect.bottom + margin + window.scrollY}px`;
  }

  function openPopup(popup, icon) {
    if (popup.classList.contains("popup-open")) return closePopup(popup);
    [notifPopup, calPopup].forEach((p) => p !== popup && closePopup(p));
    positionPopup(popup, icon);
    popup.style.display = "block";
    popup.classList.add("popup-showing");
    requestAnimationFrame(() => {
      popup.classList.remove("popup-showing");
      popup.classList.add("popup-open");
    });
  }

  function closePopup(popup) {
    popup.classList.remove("popup-open");
    popup.classList.add("popup-showing");
    setTimeout(() => {
      popup.style.display = "none";
      popup.classList.remove("popup-showing");
    }, 150);
  }

  if (notifIcon && notifPopup)
    notifIcon.onclick = () => openPopup(notifPopup, notifIcon);
  if (calIcon && calPopup) calIcon.onclick = () => openPopup(calPopup, calIcon);

  document.addEventListener("click", (e) => {
    if (
      notifPopup &&
      !notifPopup.contains(e.target) &&
      !notifIcon.contains(e.target)
    )
      closePopup(notifPopup);
    if (calPopup && !calPopup.contains(e.target) && !calIcon.contains(e.target))
      closePopup(calPopup);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (notifPopup) closePopup(notifPopup);
      if (calPopup) closePopup(calPopup);
    }
  });
  window.addEventListener("resize", () => {
    if (notifPopup && notifPopup.classList.contains("popup-open"))
      positionPopup(notifPopup, notifIcon);
    if (calPopup && calPopup.classList.contains("popup-open"))
      positionPopup(calPopup, calIcon);
  });

  /* ===============================
      Login / Logout
     =============================== */
  const currentUser = JSON.parse(localStorage.getItem("loggedInUser"));
  if (!currentUser) {
    showPopup("Please login first. Redirecting...", "info", true, 1400);
    setTimeout(() => (window.location.href = "auth.html"), 1200);
  } else {
    const nameEl = document.querySelector(".profile-name");
    const emailEl = document.querySelector(".profile-email");
    const displayName =
      currentUser.name ||
      (currentUser.firstName
        ? currentUser.firstName +
          (currentUser.lastName ? " " + currentUser.lastName : "")
        : "User");
    const displayEmail = currentUser.email || "user@email.com";
    if (nameEl) nameEl.textContent = displayName;
    if (emailEl) emailEl.textContent = displayEmail;
  }

  const logoutBtn = document.querySelector(".logout-btn");
  if (logoutBtn)
    logoutBtn.addEventListener("click", () => {
      showConfirm(
        "Are you sure you want to logout?",
        () => {
          localStorage.removeItem("loggedInUser");
          showPopup("You have been logged out.", "success", true, 1100);
          setTimeout(() => (window.location.href = "auth.html"), 900);
        },
        () => {
          showPopup("Logout cancelled", "info", true, 800);
        }
      );
    });
});
