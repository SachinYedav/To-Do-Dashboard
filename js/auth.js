(function () {
  // Helper Functions

  function enc(str) {
    try { return btoa(unescape(encodeURIComponent(String(str)))); }
    catch { return btoa(String(str)); }
  }

  function dec(str) {
    try { return decodeURIComponent(escape(atob(String(str)))); }
    catch { try { return atob(String(str)); } catch { return ""; } }
  }

  function safeParse(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); }
    catch { return null; }
  }

  function saveUsers(users) {
    localStorage.setItem("users", JSON.stringify(users || []));
  }

  function writeCompatAuth(userObj) {
    if (!userObj) return localStorage.removeItem("user");
    const name = `${userObj.firstName || ""} ${userObj.lastName || ""}`.trim();
    localStorage.setItem("user", JSON.stringify({
      name,
      email: userObj.email || "",
      password: userObj.password || "",
    }));
  }

  
  // ------------------- Popup Notification -----------------------------

  function notify(msg, type = "info", auto = true, ms = 3000) {
    const popup = document.getElementById("popup");
    if (!popup) return;

    const popupIcon = popup.querySelector("#popupIcon");
    const popupText = popup.querySelector("#popupText");
    const closeBtn = popup.querySelector("#popupClose");

    popupText.textContent = msg;
    popup.className = "popup show " + type;

    popupIcon.innerHTML =
      type === "success" ? '<i class="fa-solid fa-check"></i>' :
      type === "error" ? '<i class="fa-solid fa-triangle-exclamation"></i>' :
      '<i class="fa-solid fa-circle-info"></i>';

    closeBtn.onclick = () => popup.classList.remove("show");

    if (auto) setTimeout(() => popup.classList.remove("show"), ms);
  }

  
  // -------------- DOM Ready ---------------------------

  document.addEventListener("DOMContentLoaded", () => {
    const authContainer = document.getElementById("authContainer");
    if (!authContainer) return;

    // Redirect if already logged in
    if (localStorage.getItem("loggedInUser")) {
      setTimeout(() => (window.location.href = "index.html"), 200);
    }

    // Toggle forms
    document.getElementById("toSignIn")?.addEventListener("click", () => {
      authContainer.classList.remove("sign-up-mode");
      authContainer.classList.add("sign-in-mode");
    });
    document.getElementById("toSignUp")?.addEventListener("click", () => {
      authContainer.classList.remove("sign-in-mode");
      authContainer.classList.add("sign-up-mode");
    });

    let users = safeParse("users") || [];


    // -------------- Register -----------------

    const registerBtn = document.getElementById("registerBtn");
    if (registerBtn) {
      registerBtn.addEventListener("click", () => {
        const firstNameEl = document.getElementById("firstName");
        const lastNameEl = document.getElementById("lastName");
        const usernameEl = document.getElementById("username");
        const emailEl = document.getElementById("email");
        const passwordEl = document.getElementById("password");
        const confirmEl = document.getElementById("confirmPassword");
        const termsEl = document.getElementById("terms");

        if (!firstNameEl || !lastNameEl || !usernameEl || !emailEl || !passwordEl || !confirmEl || !termsEl) return;

        const firstName = firstNameEl.value.trim();
        const lastName = lastNameEl.value.trim();
        const username = usernameEl.value.trim();
        const email = emailEl.value.trim();
        const password = passwordEl.value;
        const confirmPassword = confirmEl.value;
        const terms = termsEl.checked;

        if (!firstName || !lastName || !username || !email || !password || !confirmPassword)
          return notify("Please fill all fields!", "error");

        if (password !== confirmPassword) return notify("Passwords do not match!", "error");
        if (!terms) return notify("Please agree to terms!", "info");

        users = safeParse("users") || [];

        //  -------------- Duplicate check --------------------

        if (users.some(u => u.email?.toLowerCase() === email.toLowerCase()))
          return notify("Email already exists!", "error");
        if (users.some(u => u.username?.toLowerCase() === username.toLowerCase()))
          return notify("Username already exists!", "error");

        const newUser = {
          id: Date.now().toString(),
          firstName,
          lastName,
          username,
          email,
          password: enc(password),
          profileImage: "images/profile.png",
          number: "",
          position: "",
          tasks: [],
        };

        users.push(newUser);
        saveUsers(users);
        writeCompatAuth(newUser);

        notify("Registration successful!", "success");

        document.getElementById("signupForm")?.reset();
        setTimeout(() => {
          authContainer.classList.remove("sign-up-mode");
          authContainer.classList.add("sign-in-mode");
        }, 600);
      });
    }

    
    // -------------- Login --------------
    
    const loginBtn = document.getElementById("loginBtn");
    if (loginBtn) {
      loginBtn.addEventListener("click", () => {
        const loginIdentifierEl = document.getElementById("loginIdentifier"); // FIXED
        const loginPasswordEl = document.getElementById("loginPassword");
        if (!loginIdentifierEl || !loginPasswordEl) return;

        const identifier = loginIdentifierEl.value.trim();
        const password = loginPasswordEl.value;

        if (!identifier || !password)
          return notify("Please enter email/username & password", "error");

        users = safeParse("users") || [];
        const hashed = enc(password);

        const user = users.find(u => {
          const uEmail = u.email || "";
          const uUsername = u.username || "";
          return ((uEmail.toLowerCase() === identifier.toLowerCase() ||
                   uUsername.toLowerCase() === identifier.toLowerCase()) &&
                   u.password === hashed);
        });

        if (!user) return notify("Invalid credentials!", "error");

        localStorage.setItem("loggedInUser", JSON.stringify(user));
        localStorage.setItem("isLoggedIn", "true");
        writeCompatAuth(user);

        notify(`Welcome back, ${user.firstName}!`, "success");
        setTimeout(() => (window.location.href = "index.html"), 1000);
      });
    }

    // -------------- Social Login---------------

    function socialLogin(email, firstName, lastName, username, defaultPassword, notifyMsg) {
      users = safeParse("users") || [];
      let user = users.find(u => u.email === email);
      if (!user) {
        user = {
          id: Date.now().toString(),
          firstName,
          lastName,
          username,
          email,
          password: enc(defaultPassword),
          profileImage: "images/profile.png",
          tasks: [],
        };
        users.push(user);
      } else {
        user.firstName = firstName;
        user.lastName = lastName;
        user.username = username;
        user.password = enc(defaultPassword);
      }

      saveUsers(users.map(u => (u.email === email ? user : u)));
      localStorage.setItem("loggedInUser", JSON.stringify(user));
      localStorage.setItem("isLoggedIn", "true");
      writeCompatAuth(user);

      notify(notifyMsg, "success");
      setTimeout(() => (window.location.href = "index.html"), 800);
    }

    document.getElementById("googleLogin")?.addEventListener("click", () => {
      socialLogin(
        "google@example.com", "Google", "User", "googleuser", "google123",
        "Logged in with Google! You can update your profile."
      );
    });
    document.getElementById("facebookLogin")?.addEventListener("click", () => {
      socialLogin(
        "facebook@example.com", "Facebook", "User", "fbuser", "facebook123",
        "Logged in with Facebook! You can update your profile."
      );
    });

    // ----- Global functions------------

    window.getCurrentUser = function () {
      return safeParse("loggedInUser") || null;
    };

    window.updateLoggedInUser = function (updatedUser) {
      if (updatedUser.password && updatedUser.password.length < 50)
        updatedUser.password = enc(updatedUser.password);

      localStorage.setItem("loggedInUser", JSON.stringify(updatedUser));
      writeCompatAuth(updatedUser);

      users = safeParse("users") || [];
      const idx = users.findIndex(u => (u.email || "").toLowerCase() === updatedUser.email.toLowerCase());
      if (idx !== -1) {
        users[idx] = updatedUser;
        saveUsers(users);
      }
    };
  });
})();
