
const form = document.querySelector("#support-form");
if (form) {
  const fields = [...form.querySelectorAll("[data-step]")];
  const progress = document.querySelector("#progress");
  const total = document.querySelector("#completed");
  const comments = document.querySelector("#details");
  const evidence = document.querySelector("#evidence");
  const count = document.querySelector("#details-count");
  const endpoint = new URL(form.action);
  const onPages = endpoint.origin !== window.location.origin;
  const openedAt = form.elements.namedItem("openedAt");
  if (onPages) openedAt.value = Date.now();
  const notice = document.querySelector("#form-message");
  let sending = false;
  const submit = form.querySelector("button[type=submit]");

  function update() {
    let complete = 0;
    for (const field of fields) {
      const value = field.value.trim();
      const minimum = Math.max(field.minLength ?? 0, 1);
      const ready = value.length >= minimum && field.validity.valid;
      field.closest(".slot").classList.toggle("complete", ready);
      complete += Number(ready);
    }
    progress.value = complete;
    total.textContent = complete;
    count.textContent = comments.value.trim().length;
    const files = [...evidence.files];
    let evidenceError = "";
    if (files.length > 3) evidenceError = "Adjunta máximo 3 archivos.";
    else if (files.reduce((size, file) => size + file.size, 0) > 10 * 1024 * 1024) {
      evidenceError = "La evidencia debe sumar máximo 10 MB.";
    }
    evidence.setCustomValidity(evidenceError);
    submit.disabled = sending || complete !== fields.length;
    if (evidenceError) evidence.reportValidity();
  }

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", async event => {
    if (sending) { event.preventDefault(); return; }
    sending = true;
    submit.disabled = true;
    if (!onPages) return;

    event.preventDefault();
    notice.hidden = true;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: new FormData(form),
      });
      const result = await response.json();
      if (!response.ok || typeof result.folio !== "string") {
        notice.textContent = result.error || "No se pudo confirmar el folio.";
        notice.hidden = false;
        if (response.status >= 500 && response.status !== 503) return;
        sending = false;
        update();
        return;
      }
      const confirmation = document.createElement("div");
      confirmation.className = "result";
      confirmation.setAttribute("role", "status");
      const title = document.createElement("h2");
      title.textContent = "Ticket registrado";
      const folio = document.createElement("p");
      folio.textContent = "Tu folio es " + result.folio + ".";
      const emailStatus = document.createElement("p");
      emailStatus.textContent = result.message;
      const another = document.createElement("a");
      another.className = "cta";
      another.href = "./";
      another.textContent = "Levantar otro ticket";
      confirmation.append(title, folio, emailStatus, another);
      form.closest(".card").replaceChildren(confirmation);
    } catch {
      notice.textContent = "No pudimos confirmar el folio. Consulta a soporte antes de reenviar el reporte.";
      notice.hidden = false;
    }
  });
  window.addEventListener("pageshow", event => { if (event.persisted) sending = false; update(); });
  update();
}
