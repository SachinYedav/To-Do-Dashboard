function initVitaltask() {
  // ----------------- HELPERS -----------------
  function escapeHtml(s) {
    if (s == null) return "";
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getPriorityClass(p) {
    if (!p) return "priority-moderate";
    if (p.toLowerCase().includes("ext")) return "priority-extreme";
    if (p.toLowerCase().includes("low")) return "priority-low";
    return "priority-moderate";
  }

  // ----------------- ELEMENTS -----------------
  const listEl = document.getElementById("vitaltask-list");
  const detailEl = document.getElementById("vitaltask-detail");
  const emptyState = document.getElementById("vital-emptyState");

  const editModal = document.getElementById("vital-editTaskModal");
  const closeEditModal = document.getElementById("vital-closeEditModal");
  const editSaveBtn = document.getElementById("vital-edit-save");

  const deleteModal = document.getElementById("vital-deleteTaskModal");
  const closeDeleteModal = document.getElementById("vital-closeDeleteModal");
  const confirmDeleteBtn = document.getElementById("vital-confirmDeleteBtn");

  let tasks = [];
  let selectedId = null;

  // ----------------- LOAD TASKS -----------------
  function loadTasks() {
    tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    tasks = tasks.filter(
      (t) => t.priority && t.priority.toLowerCase() === "extreme"
    );
  }

  // ----------------- RENDER LIST -----------------
  function renderList() {
    loadTasks();
    listEl.innerHTML = "";

    if (!tasks.length) {
      emptyState.style.display = "block";
      detailEl.innerHTML = `<p class="no-task">Select a vital task to see details</p>`;
      selectedId = null;
      return;
    }

    emptyState.style.display = "none";

    tasks.forEach((task) => {
      const card = document.createElement("div");
      card.className = "task-card";
      card.dataset.id = task.id;

      const thumb = task.imgSrc || "";
      const thumbHTML = thumb
        ? `<img src="${thumb}" alt="thumb" class="task-thumb" />`
        : `<div class="task-thumb" style="background:#eee;display:flex;align-items:center;justify-content:center;color:#666;font-size:12px;">No Image</div>`;

      card.innerHTML = `
        ${thumbHTML}
        <div class="task-info">
          <h4>${escapeHtml(task.title)}</h4>
          <p>${escapeHtml(task.date || "")}</p>
        </div>
      `;

      card.addEventListener("click", () => {
        selectedId = task.id;
        highlightSelectedCard(selectedId);
        showDetails(selectedId);
      });

      listEl.appendChild(card);
    });

    if (!selectedId && tasks.length) selectedId = tasks[0].id;
    highlightSelectedCard(selectedId);
    showDetails(selectedId);
  }

  function highlightSelectedCard(id) {
    listEl
      .querySelectorAll(".task-card")
      .forEach((c) => c.classList.toggle("selected", c.dataset.id === id));
  }

  // ----------------- SHOW DETAILS -----------------
  function showDetails(id) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;

    detailEl.innerHTML = `
      <div class="detail-card">
        ${t.imgSrc ? `<img src="${t.imgSrc}" alt="task image" />` : ""}
        <h2>${escapeHtml(t.title)}</h2>
        <p><strong>Date:</strong> ${escapeHtml(t.date || "-")}</p>
        <p><strong>Priority:</strong> <span class="priority-badge ${getPriorityClass(
          t.priority
        )}">${escapeHtml(t.priority)}</span></p>
        <p><strong>Status:</strong> ${escapeHtml(t.status || "-")}</p>
        <p style="margin-top:10px">${escapeHtml(t.description || "-")}</p>
        <div class="detail-buttons">
          <button class="edit-btn" id="vital-detail-edit">Edit</button>
          <button class="delete-btn" id="vital-detail-delete">Delete</button>
        </div>
      </div>
    `;

    document
      .getElementById("vital-detail-edit")
      .addEventListener("click", () => openEdit(id));
    document
      .getElementById("vital-detail-delete")
      .addEventListener("click", () => openDelete(id));
  }

  // ----------------- EDIT TASK -----------------
  function openEdit(id) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;

    document.getElementById("vital-edit-title").value = t.title || "";
    document.getElementById("vital-edit-date").value = t.date || "";
    document.getElementById("vital-edit-description").value =
      t.description || "";
    document.getElementById("vital-edit-status").value =
      t.status || "Not Started";

    const radios = document.getElementsByName("vital-edit-priority");
    for (let r of radios) r.checked = r.value === (t.priority || "Moderate");

    document.getElementById("vital-edit-upload").value = "";

    editModal.style.display = "flex";
    selectedId = id;
  }

  function openDelete(id) {
    selectedId = id;
    deleteModal.style.display = "flex";
  }

  function closeEdit() {
    editModal.style.display = "none";
  }

  function closeDelete() {
    deleteModal.style.display = "none";
  }

  function saveEdit() {
    const title = document.getElementById("vital-edit-title").value.trim();
    const date = document.getElementById("vital-edit-date").value;
    const description = document
      .getElementById("vital-edit-description")
      .value.trim();
    const status = document.getElementById("vital-edit-status").value;
    const priority =
      document.querySelector('input[name="vital-edit-priority"]:checked')
        ?.value || "Moderate";

    const fileIn = document.getElementById("vital-edit-upload");
    const file = fileIn?.files?.[0];

    if (!title) {
      alert("Please enter a title");
      return;
    }

    let allTasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    const idx = allTasks.findIndex((x) => x.id === selectedId);
    if (idx === -1) {
      closeEdit();
      return;
    }

    function applyAndClose(imgData) {
      if (imgData) allTasks[idx].imgSrc = imgData;
      allTasks[idx].title = title;
      allTasks[idx].date = date;
      allTasks[idx].description = description;
      allTasks[idx].status = status;
      allTasks[idx].priority = priority;

      localStorage.setItem("tasks", JSON.stringify(allTasks));
      closeEdit();
      renderList();
      notifyInfo(`Task "${title}" has been updated.`);
    }

    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => applyAndClose(e.target.result);
      reader.readAsDataURL(file);
    } else {
      applyAndClose();
    }
  }

  function confirmDelete() {
    let allTasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    allTasks = allTasks.filter((t) => t.id !== selectedId);
    localStorage.setItem("tasks", JSON.stringify(allTasks));
    deleteModal.style.display = "none";

    selectedId = null;
    renderList();
    notifyError(`Task has been deleted.`);
  }

  // ----------------- EVENT LISTENERS -----------------
  closeEditModal?.addEventListener("click", (e) => {
    e.preventDefault();
    closeEdit();
  });
  editSaveBtn?.addEventListener("click", saveEdit);

  closeDeleteModal?.addEventListener("click", (e) => {
    e.preventDefault();
    closeDelete();
  });
  confirmDeleteBtn?.addEventListener("click", confirmDelete);

  // auto-sync with dashboard updates
  window.addEventListener("storage", renderList);

  // initial render
  renderList();
}
