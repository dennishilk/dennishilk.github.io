(() => {
  "use strict";

  const fallback = document.getElementById("development-fallback");
  const details = document.getElementById("development-details");
  const shaElement = document.getElementById("development-sha");
  const dateElement = document.getElementById("development-date");
  const subjectElement = document.getElementById("development-subject");
  const link = document.getElementById("development-link");

  if (!fallback || !details || !shaElement || !dateElement || !subjectElement || !link) return;

  const german = document.documentElement.lang === "de";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  async function loadStatus() {
    try {
      const response = await fetch("/boringos/live-status.json", {
        mode: "same-origin",
        credentials: "omit",
        redirect: "error",
        signal: controller.signal,
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error("Status unavailable");
      const data = await response.json();
      const commit = data && data.commit;
      if (data.schema_version !== 1 || data.repository !== "dennishilk/boringos" ||
          data.branch !== "main" || !commit ||
          typeof commit.sha !== "string" || !/^[a-f0-9]{40}$/.test(commit.sha) ||
          typeof commit.date !== "string" ||
          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(commit.date) ||
          typeof commit.subject !== "string" || !commit.subject.trim() ||
          Array.from(commit.subject).length > 240) throw new Error("Invalid status");

      const date = new Date(commit.date);
      if (!Number.isFinite(date.getTime())) throw new Error("Invalid date");
      const formatted = new Intl.DateTimeFormat(german ? "de-DE" : "en-GB", {
        dateStyle: "medium", timeStyle: "short", timeZone: "UTC"
      }).format(date);

      shaElement.textContent = commit.sha.slice(0, 12);
      shaElement.title = commit.sha;
      dateElement.dateTime = commit.date;
      dateElement.textContent = formatted + " UTC";
      subjectElement.textContent = commit.subject;
      link.href = "https://github.com/dennishilk/boringos/commit/" + commit.sha;
      link.textContent = german ? "Commit auf GitHub" : "View commit on GitHub";
      details.hidden = false;
      fallback.hidden = true;
    } catch {
      // Keep the original, usable GitHub history link when the status is unavailable.
    } finally {
      clearTimeout(timeout);
    }
  }

  loadStatus();
})();
