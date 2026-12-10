(() => {
  "use strict";

  // ===== مفاتيح localStorage =====
  const KEYS = {
    progress: "excel-platform:progress",
    last: "excel-platform:lastLesson",
    notes: "excel-platform:notes",
    theme: "excel-platform:theme",
  };

  const $ = (id) => document.getElementById(id);

  // ===== أدوات التخزين والأمان =====
  const readStore = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeStore = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn("تعذّر الحفظ في localStorage:", err);
    }
  };

  const esc = (str) =>
    String(str ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );

  // ===== الحالة =====
  let progress = readStore(KEYS.progress, {});
  let notes = readStore(KEYS.notes, {});
  let currentId = null;
  const openLectures = new Set();

  const flat = [];          // كل الدروس بالترتيب
  const byId = new Map();   // الوصول السريع للدرس بمعرّفه

  LECTURES.forEach((lecture) => {
    lecture.lessons.forEach((lesson) => {
      const item = { lecture, lesson };
      flat.push(item);
      byId.set(lesson.id, item);
    });
  });

  // ===== إحصائيات =====
  const isDone = (id) => Boolean(progress[id]);

  function lectureStats(lecture) {
    const done = lecture.lessons.filter((l) => isDone(l.id)).length;
    const total = lecture.lessons.length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function globalStats() {
    const total = flat.length;
    const done = flat.filter((i) => isDone(i.lesson.id)).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  // ===== الإشعارات =====
  function toast(message) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    $("toastContainer").appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  // ===== الوضع الداكن / الفاتح =====
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const btn = $("themeToggle");
    btn.textContent = theme === "dark" ? "☀️" : "🌙";
    btn.title = theme === "dark" ? "التبديل للوضع الفاتح" : "التبديل للوضع الداكن";
    try {
      localStorage.setItem(KEYS.theme, theme);
    } catch {}
  }

  // ===== تحويل روابط YouTube إلى روابط تضمين =====
  function toEmbedUrl(url) {
    const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
    return m ? `https://www.youtube.com/embed/${m[1]}` : null;
  }

  // ===== مشغّل الفيديو =====
  function renderPlayer(lesson) {
    const wrap = $("playerWrap");
    const src = lesson.video;

    if (!src) {
      wrap.innerHTML = `<div class="no-video">🎬 لا يوجد فيديو لهذا الدرس بعد</div>`;
      return;
    }

    const yt = toEmbedUrl(src);
    wrap.innerHTML = `
      <div class="video-stage">
        ${!yt && /\.(mp4|webm|ogg)(\?.*)?$/i.test(src)
          ? `<video src="${esc(src)}" controls playsinline preload="metadata"></video>`
          : `<iframe src="${esc(yt ?? src)}" title="${esc(lesson.title)}"
              referrerpolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen></iframe>`}
      </div>
      <div class="zoom-pan-layer" aria-hidden="true"></div>
      <div class="zoom-select-layer" aria-label="اختر منطقة للتكبير"></div>
      <div class="zoom-toolbar" dir="ltr">
        <button type="button" data-zoom="in" title="تكبير">＋</button>
        <button type="button" data-zoom="out" title="تصغير">－</button>
        <button type="button" data-zoom="select" title="اختر منطقة للتكبير">⛶</button>
        <button type="button" data-zoom="reset" title="إعادة الحجم">↺</button>
      </div>`;

    const stage = wrap.querySelector(".video-stage");
    const selectLayer = wrap.querySelector(".zoom-select-layer");
    const panLayer = wrap.querySelector(".zoom-pan-layer");
    const video = wrap.querySelector("video");
    let scale = 1;
    let panX = 0;
    let panY = 0;
    let selecting = false;
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragPanX = 0;
    let dragPanY = 0;

    const clampPan = () => {
      const rect = wrap.getBoundingClientRect();
      panX = Math.min(0, Math.max(rect.width * (1 - scale), panX));
      panY = Math.min(0, Math.max(rect.height * (1 - scale), panY));
    };

    const applyZoom = () => {
      clampPan();
      stage.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
      panLayer.classList.toggle("active", scale > 1);
    };

    const resetZoom = () => {
      scale = 1;
      panX = 0;
      panY = 0;
      selecting = false;
      selectLayer.classList.remove("active");
      wrap.classList.remove("selecting");
      applyZoom();
    };

    const zoomAt = (clientX, clientY, nextScale) => {
      const rect = wrap.getBoundingClientRect();
      const screenX = clientX - rect.left;
      const screenY = clientY - rect.top;
      const pointX = (screenX - panX) / scale;
      const pointY = (screenY - panY) / scale;
      scale = Math.min(4, Math.max(1, nextScale));
      panX = screenX - pointX * scale;
      panY = screenY - pointY * scale;
      if (scale === 1) resetZoom();
      else applyZoom();
    };

    wrap.querySelector(".zoom-toolbar").addEventListener("click", (e) => {
      const button = e.target.closest("[data-zoom]");
      if (!button) return;
      const action = button.dataset.zoom;
      const rect = wrap.getBoundingClientRect();

      if (action === "in") zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, scale + 0.5);
      if (action === "out") zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, scale - 0.5);
      if (action === "reset") resetZoom();
      if (action === "select") {
        selecting = !selecting;
        selectLayer.classList.toggle("active", selecting);
        wrap.classList.toggle("selecting", selecting);
      }
    });

    selectLayer.addEventListener("click", (e) => {
      zoomAt(e.clientX, e.clientY, scale === 1 ? 2 : scale + 0.5);
      selecting = false;
      selectLayer.classList.remove("active");
      wrap.classList.remove("selecting");
    });

    panLayer.addEventListener("pointerdown", (e) => {
      dragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragPanX = panX;
      dragPanY = panY;
      panLayer.setPointerCapture(e.pointerId);
      panLayer.classList.add("dragging");
    });
    panLayer.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      panX = dragPanX + e.clientX - dragStartX;
      panY = dragPanY + e.clientY - dragStartY;
      applyZoom();
    });
    panLayer.addEventListener("pointerup", (e) => {
      dragging = false;
      panLayer.releasePointerCapture(e.pointerId);
      panLayer.classList.remove("dragging");
    });

    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, scale + (e.deltaY < 0 ? 0.25 : -0.25));
    }, { passive: false });

    if (video) {
      video.addEventListener("ended", () => {
        if (!isDone(lesson.id)) {
          setDone(lesson.id, true);
          toast("🎉 تم إكمال الدرس تلقائيًا");
        }
      });
    }
  }

  // ===== القائمة الجانبية =====
  function renderSidebar() {
    const q = $("searchInput").value.trim().toLowerCase();

    const html = LECTURES.map((lecture) => {
      const matchLecture = !q || lecture.title.toLowerCase().includes(q);
      const lessons = lecture.lessons.filter(
        (l) => !q || matchLecture || `${l.title} ${l.summary ?? ""}`.toLowerCase().includes(q)
      );
      if (!lessons.length) return "";

      const s = lectureStats(lecture);
      const isOpen = q ? true : openLectures.has(lecture.id);

      return `
        <div class="lecture ${isOpen ? "open" : ""}">
          <button class="lecture-head" data-toggle="${esc(lecture.id)}">
            <div class="lecture-title">
              <span>${esc(lecture.title)}</span>
              <small>${s.done} / ${s.total} دروس مكتملة</small>
            </div>
            <span class="chev">▾</span>
            <div class="mini-bar"><div style="width:${s.pct}%"></div></div>
          </button>
          <ul class="lesson-list">
            ${lessons.map((l) => `
              <li>
                <button class="lesson-item ${l.id === currentId ? "active" : ""} ${isDone(l.id) ? "done" : ""}"
                        data-lesson="${esc(l.id)}">
                  <span class="status">${isDone(l.id) ? "✓" : ""}</span>
                  <span class="lesson-name">${esc(l.title)}</span>
                  <small>${esc(l.duration ?? "")}</small>
                </button>
              </li>`).join("")}
          </ul>
        </div>`;
    }).join("");

    $("lectureList").innerHTML = html || `<p class="muted pad">لا توجد نتائج مطابقة للبحث</p>`;
  }

  // ===== عرض الدرس =====
  function renderLesson() {
    const item = byId.get(currentId);
    if (!item) return;

    const { lecture, lesson } = item;
    const lessonNumber = lecture.lessons.indexOf(lesson) + 1;
    const flatIndex = flat.indexOf(item);

    renderPlayer(lesson);

    $("breadcrumb").textContent = `${lecture.title} · الدرس ${lessonNumber} من ${lecture.lessons.length}`;
    $("lessonTitle").textContent = lesson.title;
    $("lessonMeta").innerHTML = `<span>⏱ ${esc(lesson.duration || "غير محددة")}</span>`;
    $("lessonSummary").textContent = lesson.summary || "لا يوجد ملخص لهذا الدرس.";

    const resources = lesson.resources || [];
    $("lessonResources").innerHTML = resources.length
      ? resources
          .map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">📎 ${esc(r.title)}</a></li>`)
          .join("")
      : `<li class="muted">لا توجد ملفات مرفقة</li>`;

    $("notesInput").value = notes[lesson.id] || "";
    $("notesStatus").textContent = "";

    $("prevBtn").disabled = flatIndex <= 0;
    $("nextBtn").disabled = flatIndex >= flat.length - 1;

    updateCompleteBtn();
  }

  function updateCompleteBtn() {
    if (!currentId) return;
    const btn = $("completeBtn");
    const done = isDone(currentId);
    btn.textContent = done ? "✓ مكتمل (إلغاء العلامة)" : "وضع علامة كمكتمل";
    btn.classList.toggle("is-done", done);
  }

  // ===== التقدم =====
  function updateProgressUI() {
    const { pct, done, total } = globalStats();
    $("globalPercent").textContent = `${pct}%`;
    $("globalBar").style.width = `${pct}%`;
    $("globalCount").textContent = `(${done} / ${total} درس)`;
  }

  function setDone(id, value) {
    if (value) progress[id] = true;
    else delete progress[id];

    writeStore(KEYS.progress, progress);
    updateProgressUI();
    updateCompleteBtn();
    renderSidebar();
  }

  // ===== التنقل =====
  function selectLesson(id) {
    const item = byId.get(id) ?? flat[0];
    if (!item) return;

    currentId = item.lesson.id;
    writeStore(KEYS.last, currentId);
    openLectures.add(item.lecture.id);

    $("homeView").classList.add("hidden");
    $("lessonView").classList.remove("hidden");

    renderLesson();
    renderSidebar();

    if (window.innerWidth <= 900) $("sidebar").classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showHome() {
    currentId = null;
    const saved = byId.get(readStore(KEYS.last, null));

    $("resumeCard").classList.toggle("hidden", !saved);
    if (saved) {
      $("resumeTitle").textContent = saved.lesson.title;
      $("resumeMeta").textContent =
        `${saved.lecture.title} · ${isDone(saved.lesson.id) ? "مكتمل ✓" : "غير مكتمل"}`;
    }

    $("lessonView").classList.add("hidden");
    $("homeView").classList.remove("hidden");
    renderSidebar();
  }

  const step = (delta) => {
    const idx = flat.findIndex((i) => i.lesson.id === currentId);
    const target = flat[idx + delta];
    if (target) selectLesson(target.lesson.id);
  };

  // ===== الملاحظات =====
  $("notesInput").addEventListener("input", (e) => {
    if (!currentId) return;
    const text = e.target.value;

    if (text.trim()) notes[currentId] = text;
    else delete notes[currentId];

    writeStore(KEYS.notes, notes);
    $("notesStatus").textContent = "✔ تم الحفظ تلقائيًا";
  });

  $("copyNoteBtn").addEventListener("click", async () => {
    const text = $("notesInput").value;
    if (!text.trim()) return toast("لا توجد ملاحظات لنسخها");

    try {
      await navigator.clipboard.writeText(text);
      toast("تم نسخ الملاحظة 📋");
    } catch {
      $("notesInput").select();
      document.execCommand("copy");
      toast("تم نسخ الملاحظة 📋");
    }
  });

  $("clearNoteBtn").addEventListener("click", () => {
    if (!currentId) return;
    if (!confirm("هل تريد مسح ملاحظة هذا الدرس؟")) return;

    delete notes[currentId];
    writeStore(KEYS.notes, notes);
    $("notesInput").value = "";
    $("notesStatus").textContent = "";
    toast("تم مسح الملاحظة");
  });

  // ===== أزرار الدرس =====
  $("completeBtn").addEventListener("click", () => {
    if (!currentId) return;
    const nowDone = !isDone(currentId);
    setDone(currentId, nowDone);
    toast(nowDone ? "🎉 أحسنت! تم إكمال الدرس" : "تم إلغاء علامة الإكمال");
  });

  $("prevBtn").addEventListener("click", () => step(-1));
  $("nextBtn").addEventListener("click", () => step(1));

  // ===== القائمة: فتح/إغلاق المحاضرات واختيار الدرس =====
  $("lectureList").addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-toggle]");
    if (toggle) {
      const id = toggle.dataset.toggle;
      openLectures.has(id) ? openLectures.delete(id) : openLectures.add(id);
      renderSidebar();
      return;
    }

    const lessonBtn = e.target.closest("[data-lesson]");
    if (lessonBtn) selectLesson(lessonBtn.dataset.lesson);
  });

  $("searchInput").addEventListener("input", renderSidebar);

  // ===== الصفحة الرئيسية =====
  $("resumeBtn").addEventListener("click", () => selectLesson(readStore(KEYS.last, null)));
  $("startBtn").addEventListener("click", () => selectLesson(flat[0]?.lesson.id));
  $("brand").addEventListener("click", showHome);

  // ===== إعادة التعيين =====
  $("resetBtn").addEventListener("click", () => {
    const ok = confirm(
      "هل أنت متأكد من إعادة تعيين التقدم؟\nسيتم مسح علامات إكمال جميع الدروس (الملاحظات لن تُحذف)."
    );
    if (!ok) return;

    progress = {};
    writeStore(KEYS.progress, progress);
    updateProgressUI();
    renderSidebar();

    if (currentId) updateCompleteBtn();
    else showHome();

    toast("تمت إعادة تعيين التقدم");
  });

  // ===== القائمة في الموبايل =====
  $("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));

  // ===== الوضع الداكن / الفاتح =====
  $("themeToggle").addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });

  // ===== التهيئة =====
  function init() {
    applyTheme(localStorage.getItem(KEYS.theme) || "dark");
    if (flat.length) openLectures.add(flat[0].lecture.id);
    updateProgressUI();
    showHome();
  }

  init();
})();