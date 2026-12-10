/* موعد — booking system for clinics and salons.
   Offline, single-page, no backend. Data lives in the browser. */
(function () {
  "use strict";

  var KEY = "mawid.v1";
  var I18N = {
    ar: {
      brand: "موعد", brandSub: "حجز المواعيد", navToday: "مواعيد اليوم", navCal: "الحجز",
      navSrv: "الخدمات", navSet: "الإعدادات", backup: "نسخة احتياطية", restore: "استرجاع",
      newBooking: "حجز جديد", stCount: "مواعيد اليوم", stDone: "تمّت", stLeft: "متبقية",
      stRevenue: "إيراد اليوم", todayList: "جدول اليوم", printDay: "طباعة اليوم",
      slots: "المواعيد المتاحة", addService: "+ خدمة", workData: "بيانات العمل والمواعيد",
      fName: "اسم المكان", fPhone: "رقم واتساب", fOpen: "بداية العمل", fClose: "نهاية العمل",
      fSlot: "مدة الفترة (دقيقة)", fCurrency: "العملة", save: "حفظ", saved: "تم الحفظ",
      fClientName: "اسم العميل", fClientPhone: "الهاتف", fService: "الخدمة", fDate: "التاريخ",
      fTime: "الوقت", fNotes: "ملاحظات", saveBooking: "حفظ الحجز", cancel: "إلغاء",
      thTime: "الوقت", thClient: "العميل", thService: "الخدمة", thPhone: "الهاتف",
      thStatus: "الحالة", thActions: "", thName: "الخدمة", thMins: "المدة", thPrice: "السعر",
      booked: "محجوز", done: "تم", cancelled: "ملغي", free: "متاح",
      noBookings: "مفيش مواعيد في اليوم ده.", pickDay: "اختار يوم فيه عمل.",
      closedDay: "اليوم ده إجازة.", needName: "اكتب اسم العميل", needService: "اختار الخدمة",
      take: "احجز", markDone: "تم", markCancel: "إلغاء", whatsapp: "واتساب",
      confirmDeleteSrv: "حذف الخدمة؟", days: ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"],
      thTotal: "الإجمالي", bookedOn: "حجز مؤكد", docDay: "جدول اليوم"
    },
    en: {
      brand: "Mawid", brandSub: "Appointments", navToday: "Today", navCal: "Book",
      navSrv: "Services", navSet: "Settings", backup: "Backup", restore: "Restore",
      newBooking: "New booking", stCount: "Appointments today", stDone: "Done", stLeft: "Remaining",
      stRevenue: "Today's revenue", todayList: "Today's schedule", printDay: "Print day",
      slots: "Available times", addService: "+ Service", workData: "Business and hours",
      fName: "Business name", fPhone: "WhatsApp number", fOpen: "Opens", fClose: "Closes",
      fSlot: "Slot length (min)", fCurrency: "Currency", save: "Save", saved: "Saved",
      fClientName: "Client name", fClientPhone: "Phone", fService: "Service", fDate: "Date",
      fTime: "Time", fNotes: "Notes", saveBooking: "Save booking", cancel: "Cancel",
      thTime: "Time", thClient: "Client", thService: "Service", thPhone: "Phone",
      thStatus: "Status", thActions: "", thName: "Service", thMins: "Minutes", thPrice: "Price",
      booked: "Booked", done: "Done", cancelled: "Cancelled", free: "Free",
      noBookings: "No appointments on this day.", pickDay: "Pick a working day.",
      closedDay: "Closed on this day.", needName: "Enter the client name", needService: "Choose a service",
      take: "Book", markDone: "Done", markCancel: "Cancel", whatsapp: "WhatsApp",
      confirmDeleteSrv: "Delete this service?", days: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],
      thTotal: "Total", bookedOn: "Booking confirmed", docDay: "Day schedule"
    }
  };

  var state = null, view = "today", editingBooking = null, calDay = null;

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function t(k) { var d = I18N[state && state.lang || "ar"]; return d[k] !== undefined ? d[k] : k; }
  function $(id) { return document.getElementById(id); }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    var v = (Math.round((Number(n) || 0) * 100) / 100).toLocaleString(state.lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 });
    return v + " " + (state.settings.currency || "EGP");
  }
  function defaults() {
    return {
      lang: "ar",
      settings: { name: "", phone: "", open: "10:00", close: "20:00", slot: 30, currency: "EGP", days: [false, true, true, true, true, true, true] },
      services: [
        { id: uid(), name: "كشف", mins: 30, price: 200 },
        { id: uid(), name: "متابعة", mins: 15, price: 100 }
      ],
      bookings: []
    };
  }
  function load() {
    try { var raw = localStorage.getItem(KEY); state = raw ? JSON.parse(raw) : defaults(); }
    catch (e) { state = defaults(); }
    if (!state.settings) state.settings = defaults().settings;
    if (!Array.isArray(state.services)) state.services = [];
    if (!Array.isArray(state.bookings)) state.bookings = [];
    if (!state.settings.days) state.settings.days = [false, true, true, true, true, true, true];
    if (!state.lang) state.lang = "ar";
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alert(String(e.message)); } }

  function minutes(hhmm) { var p = String(hhmm || "0:0").split(":"); return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0); }
  function hhmm(m) { var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; }
  function dayOfWeek(iso) { var d = new Date(iso + "T00:00:00"); return d.getDay(); }
  function isOpen(iso) { return !!state.settings.days[dayOfWeek(iso)]; }
  function slotsFor(iso) {
    var out = [], step = Number(state.settings.slot) || 30;
    var from = minutes(state.settings.open), to = minutes(state.settings.close);
    for (var m = from; m + step <= to; m += step) out.push(hhmm(m));
    return out;
  }
  function serviceById(id) { return state.services.filter(function (s) { return s.id === id; })[0] || null; }
  function bookingsOn(iso) {
    return state.bookings.filter(function (b) { return b.date === iso && b.status !== "cancelled"; })
      .sort(function (a, b) { return a.time.localeCompare(b.time); });
  }
  function isTaken(iso, time, exceptId) {
    return state.bookings.some(function (b) {
      return b.date === iso && b.time === time && b.status !== "cancelled" && b.id !== exceptId;
    });
  }
  function statusBadge(b) {
    var cls = b.status === "done" ? "done" : b.status === "cancelled" ? "cancelled" : "booked";
    var label = b.status === "done" ? t("done") : b.status === "cancelled" ? t("cancelled") : t("booked");
    return '<span class="badge ' + cls + '">' + label + "</span>";
  }
  function waLink(b) {
    var phone = String(state.settings.phone || "").replace(/[^0-9]/g, "");
    if (!phone) return "";
    var s = serviceById(b.serviceId);
    var txt = t("bookedOn") + "\n" + (state.settings.name || "") + "\n" + b.date + " — " + b.time + "\n" + (s ? s.name : "");
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(txt);
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
      var k = el.getAttribute("data-i18n");
      if (I18N[state.lang][k] !== undefined && typeof I18N[state.lang][k] === "string") el.textContent = I18N[state.lang][k];
    });
    $("langToggle").textContent = state.lang === "ar" ? "EN" : "ع";
  }

  function setView(v) {
    view = v;
    Array.prototype.forEach.call(document.querySelectorAll(".nav-btn"), function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-view") === v);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".view"), function (s) {
      s.classList.toggle("is-active", s.id === "view-" + v);
    });
    var titles = { today: "navToday", calendar: "navCal", services: "navSrv", settings: "navSet" };
    $("viewTitle").textContent = t(titles[v]);
    $("viewSub").textContent = state.settings.name || "";
    if (v === "today") renderToday();
    if (v === "calendar") renderCalendar();
    if (v === "services") renderServices();
    if (v === "settings") fillSettings();
  }

  function renderToday() {
    var iso = todayISO(), list = bookingsOn(iso);
    var done = list.filter(function (b) { return b.status === "done"; });
    var rev = done.reduce(function (a, b) { var s = serviceById(b.serviceId); return a + (s ? Number(s.price) || 0 : 0); }, 0);
    $("stCount").textContent = String(list.length);
    $("stDone").textContent = String(done.length);
    $("stLeft").textContent = String(list.filter(function (b) { return b.status === "booked"; }).length);
    $("stRevenue").textContent = money(rev);

    var html = "<thead><tr><th>" + t("thTime") + "</th><th>" + t("thClient") + "</th><th>" + t("thService") + "</th><th>" + t("thPhone") + "</th><th>" + t("thStatus") + "</th><th></th></tr></thead><tbody>";
    if (!list.length) html += '<tr><td colspan="6" class="empty">' + (isOpen(iso) ? t("noBookings") : t("closedDay")) + "</td></tr>";
    list.forEach(function (b) {
      var s = serviceById(b.serviceId);
      html += "<tr><td class='num'>" + esc(b.time) + "</td><td>" + esc(b.client) + "</td><td>" + esc(s ? s.name : "—") + "</td><td class='num'>" + esc(b.phone || "") + "</td><td>" + statusBadge(b) + "</td><td>" + actions(b) + "</td></tr>";
    });
    $("todayTable").innerHTML = html + "</tbody>";
    bindActions($("todayTable"));
  }
  function actions(b) {
    var out = "";
    if (b.status === "booked") {
      out += '<button class="link-btn" data-done="' + b.id + '">' + t("markDone") + "</button>";
      out += '<button class="link-btn" data-cancel="' + b.id + '">' + t("markCancel") + "</button>";
    }
    if (b.phone && state.settings.phone) out += '<a class="link-btn" href="' + esc(waLink(b)) + '" target="_blank" rel="noopener">' + t("whatsapp") + "</a>";
    return out;
  }
  function bindActions(root) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-done]"), function (btn) {
      btn.addEventListener("click", function () {
        var b = state.bookings.filter(function (x) { return x.id === btn.getAttribute("data-done"); })[0];
        if (b) { b.status = "done"; save(); setView(view); }
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-cancel]"), function (btn) {
      btn.addEventListener("click", function () {
        var b = state.bookings.filter(function (x) { return x.id === btn.getAttribute("data-cancel"); })[0];
        if (b) { b.status = "cancelled"; save(); setView(view); }
      });
    });
  }

  function renderCalendar() {
    if (!calDay) calDay = todayISO();
    $("calDate").value = calDay;
    var sel = $("calService");
    var keep = sel.value;
    sel.innerHTML = state.services.map(function (s) {
      return '<option value="' + s.id + '">' + esc(s.name) + " — " + s.mins + " " + (state.lang === "ar" ? "د" : "min") + "</option>";
    }).join("");
    if (keep && state.services.some(function (s) { return s.id === keep; })) sel.value = keep;

    var grid = $("slotGrid");
    $("calTitle").textContent = t("slots") + " — " + calDay;
    if (!isOpen(calDay)) {
      grid.innerHTML = '<p class="empty">' + t("closedDay") + "</p>";
      $("calHint").textContent = "";
      return;
    }
    var list = slotsFor(calDay);
    var taken = bookingsOn(calDay).length;
    $("calHint").textContent = (list.length - taken) + " / " + list.length;
    grid.innerHTML = list.map(function (time) {
      var b = state.bookings.filter(function (x) { return x.date === calDay && x.time === time && x.status !== "cancelled"; })[0];
      if (b) return '<button class="slot taken" disabled><b>' + time + "</b><small>" + esc(b.client) + "</small></button>";
      return '<button class="slot" data-slot="' + time + '"><b>' + time + "</b><small>" + t("free") + "</small></button>";
    }).join("");
    Array.prototype.forEach.call(grid.querySelectorAll("[data-slot]"), function (btn) {
      btn.addEventListener("click", function () { openBooking(null, calDay, btn.getAttribute("data-slot")); });
    });
  }

  function renderServices() {
    var html = "<thead><tr><th>" + t("thName") + "</th><th>" + t("thMins") + "</th><th>" + t("thPrice") + "</th><th></th></tr></thead><tbody>";
    if (!state.services.length) html += '<tr><td colspan="4" class="empty">—</td></tr>';
    state.services.forEach(function (s) {
      html += "<tr><td>" + esc(s.name) + "</td><td class='num'>" + s.mins + "</td><td class='num'>" + money(s.price) + "</td><td><button class='link-btn' data-delsrv='" + s.id + "'>" + t("markCancel") + "</button></td></tr>";
    });
    $("serviceTable").innerHTML = html + "</tbody>";
    Array.prototype.forEach.call($("serviceTable").querySelectorAll("[data-delsrv]"), function (btn) {
      btn.addEventListener("click", function () {
        if (!confirm(t("confirmDeleteSrv"))) return;
        state.services = state.services.filter(function (s) { return s.id !== btn.getAttribute("data-delsrv"); });
        save(); renderServices();
      });
    });
  }

  function fillSettings() {
    var s = state.settings;
    $("setName").value = s.name || "";
    $("setPhone").value = s.phone || "";
    $("setOpen").value = s.open;
    $("setClose").value = s.close;
    $("setSlot").value = s.slot;
    $("setCurrency").value = s.currency || "EGP";
    var box = $("dayToggles");
    box.innerHTML = "";
    (I18N[state.lang].days).forEach(function (label, i) {
      var chip = document.createElement("button");
      chip.className = "day-chip" + (s.days[i] ? " on" : "");
      chip.textContent = label;
      chip.addEventListener("click", function () {
        s.days[i] = !s.days[i];
        chip.classList.toggle("on", s.days[i]);
      });
      box.appendChild(chip);
    });
  }
  function saveSettings() {
    var s = state.settings;
    s.name = $("setName").value.trim();
    s.phone = $("setPhone").value.replace(/[^0-9]/g, "");
    s.open = $("setOpen").value || "10:00";
    s.close = $("setClose").value || "20:00";
    s.slot = Math.max(5, Number($("setSlot").value) || 30);
    s.currency = $("setCurrency").value;
    save();
    $("saveHint").textContent = t("saved");
    setTimeout(function () { $("saveHint").textContent = ""; }, 1600);
  }

  function openBooking(id, date, time) {
    editingBooking = id ? state.bookings.filter(function (b) { return b.id === id; })[0] : null;
    $("modalTitle").textContent = editingBooking ? editingBooking.client : t("newBooking");
    $("bkService").innerHTML = state.services.map(function (s) {
      return '<option value="' + s.id + '">' + esc(s.name) + " — " + s.mins + " " + (state.lang === "ar" ? "د" : "min") + "</option>";
    }).join("");
    var d = date || todayISO();
    $("bkDate").value = d;
    fillTimes(d);
    if (time) $("bkTime").value = time;
    $("bkName").value = editingBooking ? editingBooking.client : "";
    $("bkPhone").value = editingBooking ? (editingBooking.phone || "") : "";
    $("bkNotes").value = editingBooking ? (editingBooking.notes || "") : "";
    if (editingBooking) $("bkService").value = editingBooking.serviceId;
    $("modalHint").textContent = "";
    $("modal").classList.add("open");
  }
  function fillTimes(date) {
    var sel = $("bkTime"), keep = sel.value;
    sel.innerHTML = slotsFor(date).map(function (time) {
      var taken = isTaken(date, time, editingBooking ? editingBooking.id : null);
      return '<option value="' + time + '"' + (taken ? " disabled" : "") + ">" + time + (taken ? " — " + t("booked") : "") + "</option>";
    }).join("");
    if (keep) sel.value = keep;
  }
  function saveBooking() {
    var name = $("bkName").value.trim();
    if (!name) { $("modalHint").textContent = t("needName"); return; }
    var serviceId = $("bkService").value;
    if (!serviceId) { $("modalHint").textContent = t("needService"); return; }
    var date = $("bkDate").value, time = $("bkTime").value;
    if (isTaken(date, time, editingBooking ? editingBooking.id : null)) { $("modalHint").textContent = t("booked"); return; }
    if (editingBooking) {
      editingBooking.client = name;
      editingBooking.phone = $("bkPhone").value.trim();
      editingBooking.serviceId = serviceId;
      editingBooking.date = date;
      editingBooking.time = time;
      editingBooking.notes = $("bkNotes").value.trim();
    } else {
      state.bookings.push({ id: uid(), client: name, phone: $("bkPhone").value.trim(), serviceId: serviceId, date: date, time: time, notes: $("bkNotes").value.trim(), status: "booked", createdAt: new Date().toISOString() });
    }
    save();
    $("modal").classList.remove("open");
    calDay = date;
    setView(view === "calendar" ? "calendar" : "today");
  }

  function buildPrint() {
    var iso = todayISO(), list = bookingsOn(iso), s = state.settings;
    var rows = list.map(function (b) {
      var sv = serviceById(b.serviceId);
      return "<tr><td class='num'>" + esc(b.time) + "</td><td>" + esc(b.client) + "</td><td>" + esc(sv ? sv.name : "") + "</td><td class='num'>" + esc(b.phone || "") + "</td><td>" + (b.status === "done" ? t("done") : t("booked")) + "</td></tr>";
    }).join("");
    $("printRoot").innerHTML =
      '<div class="doc"><div class="head"><div><h1>' + esc(s.name || "") + "</h1><div>" + t("docDay") + " — " + iso + "</div></div>" +
      "<div>" + esc(s.phone || "") + "</div></div>" +
      "<table><thead><tr><th>" + t("thTime") + "</th><th>" + t("thClient") + "</th><th>" + t("thService") + "</th><th>" + t("thPhone") + "</th><th>" + t("thStatus") + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
  }

  function exportBackup() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mawid-backup-" + todayISO() + ".json";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 800);
  }
  function importBackup(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var data = JSON.parse(fr.result);
        if (!data || !data.settings) throw new Error("bad file");
        state = data;
        if (!Array.isArray(state.services)) state.services = [];
        if (!Array.isArray(state.bookings)) state.bookings = [];
        save(); applyLang(); setView(view);
      } catch (e) { alert(e.message); }
    };
    fr.readAsText(file);
  }

  function init() {
    load(); applyLang(); setView("today");

    Array.prototype.forEach.call(document.querySelectorAll(".nav-btn"), function (b) {
      b.addEventListener("click", function () { setView(b.getAttribute("data-view")); });
    });
    $("langToggle").addEventListener("click", function () {
      state.lang = state.lang === "ar" ? "en" : "ar";
      save(); applyLang(); setView(view);
    });
    $("btnNew").addEventListener("click", function () { openBooking(null, view === "calendar" ? calDay : todayISO()); });
    $("modalClose").addEventListener("click", function () { $("modal").classList.remove("open"); });
    $("btnCancelBooking").addEventListener("click", function () { $("modal").classList.remove("open"); });
    $("btnSaveBooking").addEventListener("click", saveBooking);
    $("bkDate").addEventListener("change", function () { fillTimes($("bkDate").value); });
    $("calDate").addEventListener("change", function () { calDay = $("calDate").value; renderCalendar(); });
    $("prevDay").addEventListener("click", function () { shiftDay(-1); });
    $("nextDay").addEventListener("click", function () { shiftDay(1); });
    function shiftDay(n) {
      var d = new Date((calDay || todayISO()) + "T00:00:00");
      d.setDate(d.getDate() + n);
      calDay = d.toISOString().slice(0, 10);
      renderCalendar();
    }
    $("btnAddService").addEventListener("click", function () {
      var name = prompt(t("thName"));
      if (!name) return;
      var mins = Number(prompt(t("thMins"), "30")) || 30;
      var price = Number(prompt(t("thPrice"), "0")) || 0;
      state.services.push({ id: uid(), name: name, mins: mins, price: price });
      save(); renderServices();
    });
    $("btnSaveSettings").addEventListener("click", saveSettings);
    $("btnPrintDay").addEventListener("click", function () { buildPrint(); window.print(); });
    $("btnExport").addEventListener("click", exportBackup);
    $("fileRestore").addEventListener("change", function (e) { if (e.target.files[0]) importBackup(e.target.files[0]); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
