function setupTaskCategories() {
  const cards = document.querySelectorAll(".categories-card");
  const mainAddBtn = document.querySelector(".categories-btn");
  const modal = document.getElementById("categoryModal");
  const modalInput = modal?.querySelector("#categoryName");
  const modalTitle = modal?.querySelector("#modalTitle");
  const saveBtn = modal?.querySelector("#saveBtn");
  const cancelBtn = modal?.querySelector("#cancelBtn");
  const closeModalBtn = modal?.querySelector("#closeModal");

  const deleteModal = document.getElementById("deleteCategoryModal");
  const confirmDeleteBtn = deleteModal?.querySelector("#confirmDeleteBtn");
  const cancelDeleteBtn = deleteModal?.querySelector("#cancelDeleteBtn");

  let editTarget = null;
  let deleteTargetRow = null;

  // Load default HTML categories into localStorage
  cards.forEach((card) => {
    const table = card.querySelector("tbody");
    const storageKey =
      card.dataset.key || card.querySelector("h2")?.textContent.trim();
    if (!localStorage.getItem(storageKey)) {
      const names = Array.from(table.querySelectorAll("td:nth-child(2)")).map(
        (td) => td.textContent.trim()
      );
      localStorage.setItem(storageKey, JSON.stringify(names));
    } else {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      table.innerHTML = "";
      saved.forEach((name, i) => {
        const row = document.createElement("tr");
        row.innerHTML = `<td>${i + 1}</td><td>${name}</td><td>
          <button class="edit-btn"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
          <button class="delete-btn"><i class="fa-solid fa-trash"></i> Delete</button>
        </td>`;
        table.appendChild(row);
      });
    }
  });

  function openModal(title, target = null) {
    if (!modal) return;
    modal.style.display = "flex";
    modalTitle.textContent = title;
    modalInput.value = target ? target.textContent.trim() : "";
    editTarget = target;
  }

  function hideModal() {
    if (!modal) return;
    modal.style.display = "none";
    modalInput.value = "";
    editTarget = null;
  }

  closeModalBtn?.addEventListener("click", hideModal);
  cancelBtn?.addEventListener("click", hideModal);
  mainAddBtn?.addEventListener("click", () => openModal("Add Category"));

  cards.forEach((card) => {
    const addBtn = card.querySelector(".card-header button");
    addBtn?.addEventListener("click", () =>
      openModal(`Add to ${card.querySelector("h2").textContent}`)
    );
  });

  saveBtn?.addEventListener("click", () => {
    const value = modalInput.value.trim();
    if (!value) return alert("Please enter a category name.");
    const card = editTarget?.card || document.querySelector(".categories-card");
    const table = card.querySelector("tbody");
    const storageKey =
      card.dataset.key || card.querySelector("h2").textContent.trim();
    let saved = JSON.parse(localStorage.getItem(storageKey) || "[]");

    if (editTarget?.row) {
      const index = Array.from(table.querySelectorAll("tr")).indexOf(
        editTarget.row
      );
      editTarget.row.querySelector("td:nth-child(2)").textContent = value;
      saved[index] = value;
    } else {
      const row = document.createElement("tr");
      row.innerHTML = `<td>${
        table.querySelectorAll("tr").length + 1
      }</td><td>${value}</td>
        <td><button class="edit-btn"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
            <button class="delete-btn"><i class="fa-solid fa-trash"></i> Delete</button></td>`;
      table.appendChild(row);
      saved.push(value);
    }
    localStorage.setItem(storageKey, JSON.stringify(saved));
    hideModal();
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest(".edit-btn")) {
      const row = e.target.closest("tr");
      openModal("Edit Category", row.querySelector("td:nth-child(2)"));
      editTarget = { row };
    }
    if (e.target.closest(".delete-btn")) {
      deleteTargetRow = e.target.closest("tr");
      deleteModal.style.display = "flex";
    }
  });

  confirmDeleteBtn?.addEventListener("click", () => {
    if (!deleteTargetRow) return;
    const card = deleteTargetRow.closest(".categories-card");
    const table = card.querySelector("tbody");
    const storageKey =
      card.dataset.key || card.querySelector("h2").textContent.trim();
    deleteTargetRow.remove();
    const names = Array.from(table.querySelectorAll("td:nth-child(2)")).map(
      (td) => td.textContent.trim()
    );
    names.forEach(
      (n, i) =>
        (table
          .querySelectorAll("tr")
          [i].querySelector("td:first-child").textContent = i + 1)
    );
    localStorage.setItem(storageKey, JSON.stringify(names));
    deleteTargetRow = null;
    deleteModal.style.display = "none";
  });

  cancelDeleteBtn?.addEventListener("click", () => {
    deleteModal.style.display = "none";
    deleteTargetRow = null;
  });
}

if (document.querySelector(".task-categories")) setupTaskCategories();
