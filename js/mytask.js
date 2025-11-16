function initMytask() {
  setTimeout(_init, 20);

  function _init() {
    const listEl = document.getElementById("task-list");
    const detailEl = document.getElementById("task-detail");
    const emptyState = document.getElementById("emptyState");

    const editModal = document.getElementById("editTaskModal");
    const closeEditModal = document.getElementById("closeEditModal");
    const editSaveBtn = document.getElementById("edit-save");

    const deleteModal = document.getElementById("deleteTaskModal");
    const closeDeleteModal = document.getElementById("closeDeleteModal");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    if (!listEl || !detailEl) {
      console.error("mytask: missing core elements");
      return;
    }

    let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    let selectedId = null;

    function renderList() {
      tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
      listEl.innerHTML = "";

      if (!tasks.length) {
        emptyState.style.display = "block";
        detailEl.innerHTML = `<p class="no-task">Select a task to see details</p>`;
        selectedId = null;
        return;
      }
      emptyState.style.display = "none";

      tasks.forEach((task) => {
        const card = document.createElement("div");
        card.className = "task-card";
        card.dataset.id = task.id;

        const thumb = task.imgSrc || task.image || "";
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
          selectedId = task.id; // update selection on click
          highlightSelectedCard(selectedId); // highlight clicked card
          showDetails(selectedId); // show its details
        });

        listEl.appendChild(card);
      });

      // Select first task by default if nothing selected
      if (!selectedId && tasks.length) {
        selectedId = tasks[0].id;
      }

      highlightSelectedCard(selectedId);
      showDetails(selectedId); // show details for current selection
    }

    function highlightSelectedCard(id) {
      const cards = listEl.querySelectorAll(".task-card");
      cards.forEach((c) => c.classList.toggle("selected", c.dataset.id === id));
    }

    function showDetails(id) {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;

      // Do NOT set selectedId here; it’s controlled by clicks and renderList
      detailEl.innerHTML = `
        <div class="detail-card">
          ${
            t.imgSrc || t.image
              ? `<img src="${t.imgSrc || t.image}" alt="task image" />`
              : ``
          }
          <h2>${escapeHtml(t.title)}</h2>
          <p><strong>Date:</strong> ${escapeHtml(t.date || "-")}</p>
          <p><strong>Priority:</strong> <span class="priority-badge ${getPriorityClass(
            t.priority
          )}">${escapeHtml(t.priority || "")}</span></p>
          <p><strong>Status:</strong> ${escapeHtml(t.status || "-")}</p>
          <p style="margin-top:10px">${escapeHtml(t.description || "-")}</p>
          <div class="detail-buttons">
            <button class="edit-btn" id="detail-edit">Edit</button>
            <button class="delete-btn" id="detail-delete">Delete</button>
          </div>
        </div>
      `;

      document
        .getElementById("detail-edit")
        .addEventListener("click", () => openEdit(id));
      document
        .getElementById("detail-delete")
        .addEventListener("click", () => openDelete(id));
    }

    function openEdit(id) {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;

      document.getElementById("edit-title").value = t.title || "";
      document.getElementById("edit-date").value = t.date || "";
      document.getElementById("edit-description").value = t.description || "";
      document.getElementById("edit-status").value = t.status || "Not Started";

      const radios = document.getElementsByName("edit-priority");
      for (let r of radios) r.checked = r.value === (t.priority || "Moderate");

      const fileIn = document.getElementById("edit-upload");
      if (fileIn) fileIn.value = "";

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
      const title = document.getElementById("edit-title").value.trim();
      const date = document.getElementById("edit-date").value;
      const description = document
        .getElementById("edit-description")
        .value.trim();
      const status = document.getElementById("edit-status").value;
      const priority =
        document.querySelector('input[name="edit-priority"]:checked')?.value ||
        "Moderate";
      const fileIn = document.getElementById("edit-upload");
      const file = fileIn?.files?.[0];

      if (!title) {
        alert("Please enter a title");
        return;
      }

      tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
      const idx = tasks.findIndex((x) => x.id === selectedId);
      if (idx === -1) {
        closeEdit();
        return;
      }

      function applyAndClose(imgData) {
        if (imgData) tasks[idx].imgSrc = imgData;
        tasks[idx].title = title;
        tasks[idx].date = date;
        tasks[idx].description = description;
        tasks[idx].status = status;
        tasks[idx].priority = priority;

        localStorage.setItem("tasks", JSON.stringify(tasks));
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
      const idx = tasks.findIndex((t) => t.id === selectedId);

      tasks = tasks.filter((t) => t.id !== selectedId);
      localStorage.setItem("tasks", JSON.stringify(tasks));
      deleteModal.style.display = "none";
      111;

      if (tasks.length === 0) {
        selectedId = null;
        detailEl.innerHTML = `<p class="no-task">Select a task to see details</p>`;
      } else {
        const newIdx = idx < tasks.length ? idx : tasks.length - 1;
        selectedId = tasks[newIdx].id;
      }

      renderList();
      notifyError(`Task "${tasks[idx]?.title || "Task"}" has been deleted.`);
    }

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

    renderList();
  }
}
