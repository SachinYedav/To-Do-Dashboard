// FAQ toggle accordion
const faqs = document.querySelectorAll(".faq-item");
faqs.forEach((faq) => {
  faq.querySelector(".faq-question").addEventListener("click", () => {
    faqs.forEach((f) => f !== faq && f.classList.remove("active"));
    faq.classList.toggle("active");
  });
});

// FAQ search filter
document.getElementById("faqSearch").addEventListener("input", function () {
  const query = this.value.toLowerCase();
  faqs.forEach((faq) => {
    const question = faq.querySelector("h4").textContent.toLowerCase();
    faq.style.display = question.includes(query) ? "block" : "none";
  });
});

// Contact form submit simulation
document
  .querySelector(".contact-form")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    const msg = document.getElementById("successMsg");
    msg.style.display = "block";
    setTimeout(() => {
      msg.style.display = "none";
    }, 4000);
    this.reset();
  });
