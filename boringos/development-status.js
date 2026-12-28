(() => {
  "use strict";
  const de = document.documentElement.lang.startsWith("de");
  const lang = de ? "de" : "en";
  const t = (a,b) => de ? a : b;
  const root = "https://github.com/dennishilk/boringos";
  const get = id => document.getElementById(id);
  const sha = x => typeof x === "string" && /^[a-f0-9]{40}$/.test(x);
  const digest = x => typeof x === "string" && /^[a-f0-9]{64}$/.test(x);
  const numeric = x => Number.isSafeInteger(x) && x >= 0;
  const date = x => typeof x === "string" && Number.isFinite(Date.parse(x));
  const localized = x => typeof x?.[lang] === "string" ? x[lang] : "";
  const node = (tag, value, cls) => {
    const el = document.createElement(tag);
    if (value !== undefined) el.textContent = value;
    if (cls) el.className = cls;
    return el;
  };
  const link = (label, href) => { const el = node("a",label); el.href = href; return el; };
  const time = x => date(x) ? new Intl.DateTimeFormat(lang, {dateStyle:"medium", timeZone:"UTC"}).format(new Date(x)) : "—";
  const commitLink = x => sha(x) ? link(x.slice(0,12), root+"/commit/"+x) : node("span","—");
  const good = x => x?.schema_version === 1 && x.repository === "dennishilk/boringos" &&
    x.branch === "main" && sha(x.commit?.sha) && date(x.commit?.date) &&
    typeof x.commit?.subject === "string";
  const complete = x => good(x) && sha(x.project?.reviewed_source_commit) &&
    date(x.project?.reviewed_at) && typeof x.project?.versions?.boringkernel === "string" &&
    typeof x.project?.milestone?.id === "string" && Array.isArray(x.project?.features) &&
    Array.isArray(x.project?.limitations) && Array.isArray(x.roadmap?.items) &&
    Array.isArray(x.screenshots?.items) && sha(x.latest_verified_live_build?.commit) &&
    digest(x.latest_verified_live_build?.iso?.sha256);
  async function fetchData(url) {
    try {
      const response = await fetch(url, {cache:"no-cache", credentials:"omit", signal:AbortSignal.timeout(6000)});
      return response.ok ? await response.json() : null;
    } catch { return null; }
  }
  const states = {
    implemented: [t("Implementiert","Implemented"),"complete"],
    "qemu-tested": [t("QEMU-getestet","QEMU-tested"),"complete"],
    "physical-reference": [t("Physische Referenz","Physical reference"),"complete"],
    completed: [t("Abgeschlossen","Completed"),"complete"],
    next: [t("Nächster Schritt","Next"),"next"],
    planned: [t("Geplant","Planned"),"future"]
  };
  const card = (parent,label,headline) => {
    const el = node("article",undefined,"dashboard-card");
    el.append(node("span",label,"dashboard-label"),node("h4",headline));
    parent.append(el); return el;
  };
  function sourceLine(el, commit, prefix) {
    const p = node("p",prefix+" "); p.append(commitLink(commit)); el.append(p);
  }
  function evidence(d, current) {
    const p = d.project, e = p.evidence, b = d.latest_verified_live_build, ph = p.physical_reference;
    const container = get("dashboard-evidence");
    const milestone = card(container,t("Kernel & Meilenstein","Kernel & milestone"),p.versions.boringkernel+" · "+p.milestone.id);
    milestone.append(node("p",localized(p.milestone.title)),node("p",t("Redaktionell geprüft: ","Reviewed: ")+time(p.reviewed_at)));
    sourceLine(milestone,p.reviewed_source_commit,t("Stand","Source"));
    const ci = e?.automated?.github_push_workflows, host = e?.automated?.host_checks;
    const checks = card(container,t("Automatisierte Nachweise","Automated evidence"),
      numeric(ci?.success) && numeric(ci?.total) ? ci.success+"/"+ci.total+" "+t("Workflows","workflows") : "—");
    if (numeric(host?.passed)) checks.append(node("p",host.passed+" "+t("bestandene Host-Checks","passing host checks"),"dashboard-pass"));
    sourceLine(checks,e?.commit,t("Geprüfter Commit","Verified commit"));
    checks.append(node("p",t("Keine Aussage über spätere Commits.","Not a claim about later commits.")));
    const build = card(container,t("Verifizierte Live-ISO","Verified Live ISO"),b.kernel_version || "—");
    build.append(node("p",time(b.built_utc)+" · "+(numeric(b.iso?.size_bytes) ? new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(b.iso.size_bytes/1048576)+" MiB" : "—")));
    sourceLine(build,b.commit,t("Build-Commit","Build commit"));
    build.append(node("p","SHA-256"),node("code",b.iso.sha256));
    if (numeric(b.workflow?.run_id)) {
      const url = root+"/actions/runs/"+b.workflow.run_id;
      build.append(link(t("Workflow-Nachweis","Workflow evidence"),url));
      if (numeric(b.artifact?.id) && date(b.artifact?.expires_at) && Date.parse(b.artifact.expires_at)>Date.now() && d.artifact_within_retention_window !== false) {
        const p = node("p"); p.append(link(t("ISO-Artefakt (GitHub-Login)","ISO artifact (GitHub login)"),url+"/artifacts/"+b.artifact.id));
        p.append(document.createTextNode(" · "+t("Aufbewahrung bis ","Retention until ")+time(b.artifact.expires_at)+t("; Verfügbarkeit nicht garantiert.","; availability not guaranteed."))); build.append(p);
      } else build.append(node("p",t("Artefakt nicht mehr als verfügbar ausgewiesen.","Artifact no longer shown as available."),"dashboard-caution"));
    }
    const q = b.tests;
    const boots = card(container,t("QEMU · Live-ISO","QEMU · Live ISO"),numeric(q?.uefi_usb_boots) && Array.isArray(q?.negative_boots) ?
      q.uefi_usb_boots+" "+t("reguläre / ","normal / ")+q.negative_boots.length+" "+t("abgewiesene Boots","rejected boots") : "—");
    if (q?.storage_unchanged === true) boots.append(node("p",t("Angeschlossene Datenträger unverändert.","Attached storage unchanged."),"dashboard-pass"));
    sourceLine(boots,b.commit,t("Getesteter Commit","Tested commit"));
    const physical = card(container,t("Physischer Referenzstand","Physical reference"),ph?.milestone || "—");
    physical.append(node("p",time(ph?.validated_on)+" · "+(ph?.environment || "")),node("p",localized(ph?.scope)));
    sourceLine(physical,ph?.commit,t("Hardware-Commit","Hardware commit"));
    const status = card(container,t("Nachweisgrenzen","Evidence boundaries"),b.commit === current.sha ? t("ISO entspricht HEAD","ISO matches HEAD") : t("ISO-Nachweis ≠ HEAD","ISO evidence ≠ HEAD"));
    status.append(node("p",t("Projektstand und ISO-Nachweis können anderen Commits als der aktuelle Quellcode entsprechen.","Reviewed project status and ISO evidence may refer to commits other than current source.")));
    if (q?.physical === "not-tested") status.append(node("p",t("Aktuelle ISO: Hardware nicht getestet.","Current ISO: physical hardware not tested."),"dashboard-caution"));
    if (q?.ventoy === "not-tested") status.append(node("p","Ventoy: "+t("nicht getestet","not tested"),"dashboard-caution"));
    const features = get("dashboard-features");
    for (const f of p.features.slice(0,30)) {
      if (!localized(f?.description)) continue;
      const st = states[f.state];
      const el = card(features, f.id || "",st?.[0] || t("Status","Status"));
      el.append(node("p",localized(f.description)));
    }
    const limits = node("details",undefined,"dashboard-limits");
    limits.append(node("summary",t("Bekannte Einschränkungen","Known limitations")));
    const list = node("ul"); for (const l of p.limitations.slice(0,40)) if (localized(l)) list.append(node("li",localized(l)));
    limits.append(list); get("dashboard-limits").append(limits);
  }
  function roadmap(d) {
    const target = get("dashboard-roadmap");
    for (const item of d.roadmap.items.slice(0,40)) {
      if (!localized(item?.title)) continue;
      const st = states[item.state] || [t("Offen","Open"),"future"];
      const article = node("article",undefined,"roadmap-stage "+st[1]);
      const row = node("div",undefined,"stage-head");
      row.append(node("h4",localized(item.title)),node("span",st[0],"stage-status"));
      article.append(row); target.append(article);
    }
    if (target.childElementCount) get("dashboard-roadmap-fallback").hidden = true;
  }
  const mediaPath = x => typeof x === "string" && /^\/boringos\/(?:dashboard-media|live-assets)\/[a-zA-Z0-9_.-]+\.png$/.test(x) && !x.includes("..");
  function gallery(d, snapshot) {
    const target = get("dashboard-screenshots");
    get("dashboard-gallery-link").href = root+"/tree/"+d.commit.sha+"/website/screenshots";
    for (const item of d.screenshots.items.slice(0,24)) {
      if (!digest(item?.sha256) || !sha(item.commit) || !/^screenshots\/[a-zA-Z0-9_.-]+\.png$/.test(item.file) || item.file.includes("..")) continue;
      const local = d.local_screenshots?.[item.sha256] || snapshot?.local_screenshots?.[item.sha256];
      const figure = node("figure"), caption = node("figcaption");
      caption.append(node("strong",localized(item.caption)),node("small",(item.environment || "")+" · "+time(item.date)));
      sourceLine(caption,item.commit,t("Bildnachweis","Image source"));
      const upstream = root+"/blob/"+d.commit.sha+"/website/"+item.file;
      if (mediaPath(local) && numeric(item.width) && numeric(item.height) && item.width>0 && item.height>0) {
        const a = link("",local), img = node("img"); a.target = "_blank"; a.rel = "noopener";
        img.src = local; img.alt = localized(item.caption); img.width = item.width; img.height = item.height; img.loading = "lazy";
        img.addEventListener("error",()=>{a.replaceWith(link(t("Bild auf GitHub ansehen","View image on GitHub"),upstream));},{once:true});
        a.append(img); figure.append(a);
      } else figure.append(link(t("Bild auf GitHub ansehen","View image on GitHub"),upstream));
      figure.append(caption); target.append(figure);
    }
  }
  function chronology(d, snapshot) {
    const source = typeof d.changelog_text?.[lang] === "string" && sha(d.changelog_source_commit) ? d : snapshot;
    if (!source || typeof source.changelog_text?.[lang] !== "string" || !sha(source.changelog_source_commit)) return;
    get("dashboard-changelog-link").href = root+"/blob/"+source.changelog_source_commit+"/website/changelog-"+lang+".md";
    const target = get("dashboard-changelog");
    let article;
    for (const line of source.changelog_text[lang].slice(0,50000).split(/\n\s*\n|\n(?=## )/)) {
      const block = line.trim();
      if (block.startsWith("# ") || !block) continue;
      if (block.startsWith("## ")) {
        const [heading,...rest] = block.split("\n");
        article = node("article"); article.append(node("h4",heading.slice(3))); target.append(article);
        if (!rest.length) continue;
        addParagraph(rest.join(" "));
      } else if (article) addParagraph(block.replace(/\s+/g," "));
    }
    function addParagraph(value) {
      const p = node("p"); let from = 0;
      const pattern = /\[([^\]]+)\]\((https:\/\/github\.com\/dennishilk\/boringos\/commit\/[a-f0-9]{40})\)/g;
      for (const m of value.matchAll(pattern)) {
        p.append(document.createTextNode(value.slice(from,m.index)),link(m[1],m[2])); from=m.index+m[0].length;
      }
      p.append(document.createTextNode(value.slice(from))); article.append(p);
    }
  }
  async function main() {
    const [snapshot,live] = await Promise.all([fetchData("/boringos/dashboard-snapshot.json"),fetchData("/boringos/live-status.json")]);
    const current = good(live) ? live : snapshot;
    const notice = get("development-fallback");
    if (!good(current)) {
      notice.textContent = t("Daten momentan nicht verfügbar. GitHub enthält die Entwicklungshistorie.","Data unavailable at the moment. GitHub contains the development history."); return;
    }
    get("development-sha").textContent = current.commit.sha;
    get("development-date").textContent = time(current.commit.date);
    get("development-date").dateTime = current.commit.date;
    get("development-subject").textContent = current.commit.subject;
    get("development-link").href = root+"/commit/"+current.commit.sha;
    if (good(live)) { get("development-data-link").href="/boringos/live-status.json"; get("development-data-link").textContent=t("Live-JSON","Live JSON"); }
    else { get("development-data-link").textContent=t("Statusdaten (Snapshot)","Status data (snapshot)"); }
    get("development-details").hidden = false;
    const d = complete(live) ? live : complete(snapshot) ? snapshot : null;
    if (!d) { notice.textContent = t("Nur der Quellcommit ist verfügbar.","Only the source commit is available."); return; }
    notice.textContent = complete(live) ? t("Server-Feed · Nachweise sind separat nach Commit ausgewiesen.","Server feed · Evidence is identified separately by commit.") :
      good(live) ? t("Quellcommit live · Projektdaten aus dem geprüften Snapshot vom ","Live source commit · Project data from the reviewed snapshot dated ")+time(d.project.reviewed_at)+t("; der erweiterte Server-Feed steht noch nicht bereit.","; extended server feed not available yet.") :
      t("Live-Feed nicht verfügbar · gespeicherter Projekt-Snapshot vom ","Live feed unavailable · saved project snapshot dated ")+time(d.project.reviewed_at)+".";
    evidence(d,current.commit); roadmap(d); gallery(d,snapshot); chronology(d,snapshot);
  }
  main().catch(()=>{get("development-fallback").textContent=t("Ein Teil der Statusdaten konnte nicht geladen werden. Die GitHub-Nachweise sind weiterhin verlinkt.","Some status data could not be loaded. GitHub evidence remains linked.");});
})();
