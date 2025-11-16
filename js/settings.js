function initSettings() {
  (function () {
    const qs = (s) => document.querySelector(s);

    // --------------------- Helpers -------------------
    function safeParse(key) {
      try {
        return JSON.parse(localStorage.getItem(key) || "null");
      } catch {
        return null;
      }
    }

    function enc(str) {
      try {
        return btoa(unescape(encodeURIComponent(String(str))));
      } catch {
        return btoa(String(str));
      }
    }

    function dec(str) {
      try {
        return decodeURIComponent(escape(atob(String(str))));
      } catch {
        try {
          return atob(String(str));
        } catch {
          return "";
        }
      }
    }

    // ---------- Popup Notification -----------
    function notify(msg, type = "info", auto = true, ms = 3000) {
      const popup = qs("#popup");
      if (!popup) return;
      const popupText = popup.querySelector(".text");
      const closeBtn = popup.querySelector(".close-x");

      popupText.textContent = msg;
      popup.className = `popup show ${type}`;

      closeBtn.onclick = () => popup.classList.remove("show");
      if (auto) setTimeout(() => popup.classList.remove("show"), ms);
    }

    // ---------- Confirmation Modal -------------
    function confirmPopup(msg) {
      return new Promise((resolve) => {
        const modal = qs("#confirmModal");
        const textEl = modal.querySelector("#confirmText");
        const yesBtn = modal.querySelector("#confirmYes");
        const noBtn = modal.querySelector("#confirmNo");

        textEl.textContent = msg;
        modal.style.display = "flex";

        yesBtn.onclick = () => {
          modal.style.display = "none";
          resolve(true);
        };
        noBtn.onclick = () => {
          modal.style.display = "none";
          resolve(false);
        };
      });
    }

    // ---------- Profile Managemenr---------------
    function getProfile() {
      const raw = safeParse("loggedInUser") || {};
      return {
        firstName: raw.firstName || "",
        lastName: raw.lastName || "",
        email: raw.email || "",
        username: raw.username || "",
        number: raw.number || "",
        position: raw.position || "",
        profileImage: raw.profileImage || "images/profile.png",
        password: raw.password || "",
        id: raw.id || null,
      };
    }

    async function saveProfile(updatedData) {
      const existing = getProfile();
      const merged = { ...existing, ...updatedData };
      const users = safeParse("users") || [];

      // Validation
      const emailValid =
        merged.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(merged.email);
      if (!emailValid) {
        notify("Invalid email format!", "error");
        return;
      }
      if (!merged.username) {
        notify("Username cannot be empty!", "error");
        return;
      }

      // Duplicate check
      const emailChanged = merged.email !== existing.email;
      const usernameChanged = merged.username !== existing.username;
      if (
        emailChanged &&
        users.some(
          (u) =>
            u.email?.toLowerCase() === merged.email.toLowerCase() &&
            u.id !== merged.id
        )
      ) {
        notify("Email already exists!", "error");
        return;
      }
      if (
        usernameChanged &&
        users.some(
          (u) =>
            u.username?.toLowerCase() === merged.username.toLowerCase() &&
            u.id !== merged.id
        )
      ) {
        notify("Username already exists!", "error");
        return;
      }

      // Confirm update
      const confirmed = await confirmPopup(
        "Are you sure you want to update your profile?"
      );
      if (!confirmed) return;

      localStorage.setItem("loggedInUser", JSON.stringify(merged));
      const idx = users.findIndex((u) => u.id === merged.id);
      if (idx > -1) users[idx] = { ...users[idx], ...merged };
      else users.push(merged);
      localStorage.setItem("users", JSON.stringify(users));

      syncUI();
      notify("Profile updated successfully!", "success");
      notifySuccess("Profile updated successfully.");
    }

    function syncUI() {
      const p = getProfile();
      // Fixed selectors to match setting.html
      if (qs("#profileName"))
        qs("#profileName").textContent =
          `${p.firstName} ${p.lastName}`.trim() || "User";
      if (qs("#profileEmail")) qs("#profileEmail").textContent = p.email;
      if (qs(".profile-img")) qs(".profile-img").src = p.profileImage;
    }

    function loadForm() {
      const p = getProfile();
      if (qs("#first-name")) qs("#first-name").value = p.firstName;
      if (qs("#last-name")) qs("#last-name").value = p.lastName;
      if (qs("#email")) qs("#email").value = p.email;
      if (qs("#username")) qs("#username").value = p.username;
      if (qs("#position")) qs("#position").value = p.position;
      if (qs(".profile-img")) qs(".profile-img").src = p.profileImage;
      syncUI();
    }

    // --------- Image Upload ---------------
    function initImageUpload() {
      const profileImg = qs(".profile-img");
      if (!profileImg) return;
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.style.display = "none";
      document.body.appendChild(input);

      profileImg.addEventListener("click", () => input.click());
      input.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => saveProfile({ profileImage: reader.result });
        reader.readAsDataURL(file);
      });
    }

    // ----------- Form Submit ---------------
    function initFormSubmit() {
      const form = qs(".user-info");
      if (!form) return;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const payload = {
          firstName: qs("#first-name")?.value.trim() || "",
          lastName: qs("#last-name")?.value.trim() || "",
          email: qs("#email")?.value.trim() || "",
          username: qs("#username")?.value.trim() || "",
          position: qs("#position")?.value.trim() || "",
        };
        saveProfile(payload);
        loadForm();
      });
    }

    // ----------  Password Management --------------
    function updatePasswordInStorage(newPassword) {
      const logged = getProfile();
      logged.password = enc(newPassword);

      const users = safeParse("users") || [];
      const idx = users.findIndex((u) => u.id === logged.id);
      if (idx > -1) users[idx] = { ...users[idx], password: logged.password };
      localStorage.setItem("users", JSON.stringify(users));

      localStorage.setItem("loggedInUser", JSON.stringify(logged));
      notify("Password updated successfully!", "success");
      notifySuccess("Password updated successfully.");
    }

    function initPasswordModal() {
      const openBtn = qs("#changePassBtn");
      const modal = qs("#passwordModal");
      const closeBtn = qs("#closeModalBtn");
      const saveBtn = qs("#updatePasswordBtn");
      const oldPassInput = qs("#oldPass");

      if (!openBtn || !modal || !closeBtn || !saveBtn || !oldPassInput) return;

      openBtn.addEventListener("click", () => {
        const user = getProfile();
        oldPassInput.value = dec(user.password) || "";
        modal.style.display = "flex";
      });

      closeBtn.addEventListener("click", () => {
        modal.style.display = "none";
        oldPassInput.value = "";
        qs("#newPass").value = "";
        qs("#confirmPass").value = "";
      });

      saveBtn.addEventListener("click", () => {
        const oldPass = oldPassInput.value.trim();
        const newPass = qs("#newPass").value.trim();
        const confirmPass = qs("#confirmPass").value.trim();

        if (!newPass || !confirmPass)
          return notify("Please fill both new and confirm password.", "error");
        if (newPass !== confirmPass)
          return notify("Passwords do not match.", "error");

        const user = getProfile();
        const userPass = dec(user.password);
        if (userPass && oldPass !== userPass)
          return notify("Old password is incorrect.", "error");

        updatePasswordInStorage(newPass);

        oldPassInput.value = "";
        qs("#newPass").value = "";
        qs("#confirmPass").value = "";
        modal.style.display = "none";
      });
    }

    // -------  Init All ---------------
    loadForm();
    initImageUpload();
    initFormSubmit();
    initPasswordModal();
  })();
}

console.log("initSettings() ready");
