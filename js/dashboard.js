window.beforePageUnload = function () {
  try {
    if (window.dashboardHandlers && Array.isArray(window.dashboardHandlers)) {
      window.dashboardHandlers.forEach(({ el, type, handler, opts }) => {
        try {
          el.removeEventListener(type, handler, opts);
        } catch {}
      });
    }
  } catch {}

  if (window.dashboardGreetingInterval) {
    clearInterval(window.dashboardGreetingInterval);
    window.dashboardGreetingInterval = null;
  }

  window.dashboardInitialized = false;
};

function _regHandler(el, type, handler, opts) {
  if (!window.dashboardHandlers) window.dashboardHandlers = [];
  try {
    el.addEventListener(type, handler, opts);
    window.dashboardHandlers.push({ el, type, handler, opts });
  } catch {}
}

// ===================== DASHBOARD INIT ====================
function initDashboard() {
  if (window.dashboardInitialized) return;

  if (
    !document.getElementById("todo-list") ||
    !document.getElementById("hero-username")
  ) {
    window.dashboardInitialized = false;
    return;
  }

  if (typeof window.beforePageUnload === "function") {
    try {
      window.beforePageUnload();
    } catch {}
  }

  window.dashboardInitialized = true;

  // ====== DOM ELEMENTS ======
  const heroUsername = document.getElementById("hero-username");
  const todoList = document.getElementById("todo-list");
  const completedList = document.getElementById("completed-list");
  const addTaskBtn = document.querySelector(".add-task");
  const addTaskModal = document.getElementById("addTaskModal");
  const closeModal = document.getElementById("closeModal");
  const doneBtn = document.getElementById("modal-done");
  const modalTitle = document.getElementById("modal-title");
  const modalDate = document.getElementById("modal-date");
  const modalDescription = document.getElementById("modal-description");
  const modalStatus = document.getElementById("modal-status");
  const modalPriorityRadios = document.getElementsByName("modal-priority");
  const modalUpload = document.getElementById("modal-upload");
  const completeTaskModal = document.getElementById("completeTaskModal");
  const closeCompleteModal = document.getElementById("closeCompleteModal");
  const confirmCompleteTask = document.getElementById("confirmCompleteTask");
  const inviteBtn = document.querySelector(".invite-btn");
  const inviteModal = document.getElementById("inviteModal");
  const inviteLinkInput = document.getElementById("invite-link");
  const closeInvite = document.getElementById("closeInvite");
  let selectedTaskCard = null;

  try {
    if (addTaskModal) addTaskModal.style.display = "none";
  } catch {}
  try {
    if (completeTaskModal) completeTaskModal.style.display = "none";
  } catch {}
  try {
    if (inviteModal) inviteModal.style.display = "none";
  } catch {}

  // =============== SIDEBAR PROFILE & GREETING =============

  const profileImgEl = document.querySelector(".profile-image");
  const profileNameEl = document.querySelector(".profile-name");
  const profileEmailEl = document.querySelector(".profile-email");

  function updateSidebarProfile() {
    const userData = JSON.parse(localStorage.getItem("loggedInUser") || "{}");
    const fullName =
      userData.name ||
      `${userData.firstName || ""} ${userData.lastName || ""}`.trim() ||
      "Guest";
    const firstName =
      userData.firstName || userData.name?.split(" ")[0] || "Guest";
    const profileImage = userData.profileImage || "images/demo.png";
    const profileEmail = userData.email || "";

    if (profileImgEl) profileImgEl.src = profileImage;
    if (profileNameEl) profileNameEl.textContent = fullName;
    if (profileEmailEl) profileEmailEl.textContent = profileEmail;

    if (heroUsername) {
      const now = new Date();
      const hours = now.getHours();
      const loginTime = parseInt(localStorage.getItem("loginTime"), 10) || 0;
      const diffMinutes = (now.getTime() - loginTime) / 60000;

      let greeting = "";
      if (diffMinutes <= 3) greeting = `Welcome back, ${firstName}! 👋`;
      else if (hours < 12) greeting = `Good Morning, ${firstName}! ☀️`;
      else if (hours < 18) greeting = `Good Afternoon, ${firstName}! 🌤️`;
      else greeting = `Good Evening, ${firstName}! 🌙`;

      heroUsername.textContent = greeting;
    }
  }

  updateSidebarProfile();
  window.dashboardGreetingInterval = setInterval(updateSidebarProfile, 60000);
  window.addEventListener("storage", (e) => {
    if (e.key === "loggedInUser") updateSidebarProfile();
  });

  // =============== ADD TASK MODAL =========================

  if (addTaskBtn && addTaskModal)
    _regHandler(addTaskBtn, "click", () => {
      addTaskModal.style.display = "flex";
    });
  if (closeModal && addTaskModal)
    _regHandler(closeModal, "click", (e) => {
      e.preventDefault();
      addTaskModal.style.display = "none";
    });

  function getSelectedPriority() {
    for (let radio of modalPriorityRadios)
      if (radio.checked) return radio.value;
    return "Extreme";
  }
  function getTaskImage() {
    return new Promise((resolve) => {
      try {
        const file = modalUpload?.files?.[0] || null;
        if (!file) return resolve("images/task1.png");
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      } catch {
        resolve("images/task1.png");
      }
    });
  }

  function getPriorityClass(priority) {
    return (
      {
        Extreme: "priority-extreme",
        Moderate: "priority-moderate",
        Low: "priority-low",
      }[priority] || ""
    );
  }
  function getStatusClass(status) {
    return (
      {
        "Not Started": "status-not-started",
        "In Progress": "status-progress",
        Completed: "status-completed",
      }[status] || ""
    );
  }

  // ================== ADD TASK FUNCTION ====================

  if (doneBtn)
    _regHandler(doneBtn, "click", async () => {
      const title = (modalTitle?.value || "").trim();
      const date = modalDate?.value;
      const description = (modalDescription?.value || "").trim();
      const status = modalStatus?.value;
      const priority = getSelectedPriority();

      if (!title || !date || !description) {
        alert("Please fill in all fields!");
        return;
      }

      const imgSrc = await getTaskImage();
      const createdOn = new Date().toLocaleDateString();

      const newTask = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        title,
        date,
        description,
        status,
        priority,
        imgSrc,
        createdOn,
      };
      saveTask(newTask);
      renderTask(newTask);
      notifySuccess(`Task "${title}" added successfully!`);
      resetModal();
      if (addTaskModal) addTaskModal.style.display = "none";
      updateStatusCircle();
    });

  function resetModal() {
    try {
      if (modalTitle) modalTitle.value = "";
      if (modalDate) modalDate.value = "";
      if (modalDescription) modalDescription.value = "";
      if (modalStatus) modalStatus.value = "Not Started";
      if (modalPriorityRadios && modalPriorityRadios[1])
        modalPriorityRadios[1].checked = true;
      if (modalUpload) modalUpload.value = "";
    } catch {}
  }

  function saveTask(task) {
    const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    tasks.push(task);
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }

  function loadTasks() {
    const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    if (todoList) todoList.innerHTML = "";
    if (completedList) completedList.innerHTML = "";
    tasks.forEach(renderTask);
  }

  function renderTask(task) {
    const card = document.createElement("article");
    card.className = "task-card";
    card.innerHTML = `<div class="task-info">
      <h3>${task.title}</h3>
      <p>${task.description} | ${task.date}</p>
      <div class="task-meta">
        <span>Priority: <strong class="${getPriorityClass(task.priority)}">${
      task.priority
    }</strong></span>
        <span>Status: <strong class="${getStatusClass(task.status)}">${
      task.status
    }</strong></span>
        <span>Created on: ${task.createdOn}</span>
      </div>
    </div>
    <img src="${task.imgSrc}" alt="Task" class="task-img" />`;

    if (task.status === "Completed") {
      if (completedList) completedList.appendChild(card);
    } else {
      if (todoList) todoList.appendChild(card);
      _regHandler(card, "click", () => {
        selectedTaskCard = card;
        if (completeTaskModal) completeTaskModal.style.display = "flex";
      });
    }
  }

  if (closeCompleteModal && completeTaskModal)
    _regHandler(closeCompleteModal, "click", (e) => {
      e.preventDefault();
      completeTaskModal.style.display = "none";
    });
  if (confirmCompleteTask)
    _regHandler(confirmCompleteTask, "click", () => {
      if (!selectedTaskCard) return;
      const taskTitle = selectedTaskCard.querySelector("h3").textContent;
      const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
      const taskIndex = tasks.findIndex(
        (t) => t.title === taskTitle && t.status !== "Completed"
      );
      if (taskIndex > -1) {
        tasks[taskIndex].status = "Completed";
        tasks[taskIndex].completedOn = new Date().toLocaleDateString();
        localStorage.setItem("tasks", JSON.stringify(tasks));
        notifyInfo(`Task "${taskTitle}" marked as completed.`);
      }
      loadTasks();
      if (completeTaskModal) completeTaskModal.style.display = "none";
      selectedTaskCard = null;
      updateStatusCircle();
    });

  function updateStatusCircle() {
    const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    const total = tasks.length || 1;

    const stats = {
      completed: tasks.filter((t) => t.status === "Completed").length,
      progress: tasks.filter((t) => t.status === "In Progress").length,
      notStarted: tasks.filter((t) => t.status === "Not Started").length,
    };

    const updateText = (txtId, count) => {
      const percent = Math.round((count / total) * 100);
      const el = document.getElementById(txtId);
      if (el) el.textContent = `${percent}%`;
    };

    const updateCircle = (circleId, count) => {
      const circle = document.getElementById(circleId);
      if (!circle) return;
      const radius = circle.r.baseVal.value;
      const circumference = 2 * Math.PI * radius;
      circle.style.strokeDasharray = circumference;
      const offset = circumference - (count / total) * circumference;
      circle.style.strokeDashoffset = offset;
      circle.style.stroke =
        circleId === "circleCompleted"
          ? "#2ecc71"
          : circleId === "circleProgress"
          ? "#3abeff"
          : "#ff6767";
      circle.style.transform = "rotate(-90deg)";
      circle.style.transformOrigin = "50% 50%";
    };

    // Update percent texts
    updateText("completedPercentTxt", stats.completed);
    updateText("progressPercentTxt", stats.progress);
    updateText("notStartedPercentTxt", stats.notStarted);

    // Update SVG circles
    updateCircle("circleCompleted", stats.completed);
    updateCircle("circleProgress", stats.progress);
    updateCircle("circleNotStarted", stats.notStarted);
  }

  if (inviteBtn && inviteModal)
    _regHandler(inviteBtn, "click", () => {
      inviteModal.style.display = "flex";
    });
  if (closeInvite && inviteModal)
    _regHandler(closeInvite, "click", (e) => {
      e.preventDefault();
      inviteModal.style.display = "none";
    });

  document.getElementById("whatsapp")?.addEventListener("click", () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(
        inviteLinkInput ? inviteLinkInput.value : ""
      )}`
    );
    notifySuccess("Invitation shared via WhatsApp.");
  });
  document.getElementById("facebook")?.addEventListener("click", () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        inviteLinkInput ? inviteLinkInput.value : ""
      )}`
    );
    notifySuccess("Invitation shared via Facebook.");
  });
  document.getElementById("instagram")?.addEventListener("click", () => {
    alert("Instagram doesn't support direct URL sharing.");
  });
  document.getElementById("gmail")?.addEventListener("click", () => {
    window.open(
      `https://mail.google.com/mail/?view=cm&to=&su=Join Our Dashboard&body=${encodeURIComponent(
        inviteLinkInput ? inviteLinkInput.value : ""
      )}`
    );
    notifySuccess("Invitation shared via Gmail.");
  });

  // ==================== INITIAL LOAD =======================

  loadTasks();
  updateStatusCircle();
}
