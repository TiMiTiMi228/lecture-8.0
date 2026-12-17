(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var toastEl = $("#toast");
  var toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  function typeLabel(t) {
    return {
      entity: "Внешняя сущность",
      process: "Процесс",
      store: "Хранилище данных",
      flow: "Поток данных",
      folder: "Папка"
    }[t] || t;
  }

  /* ---------- Меню и прогресс ---------- */
  var menuBtn = $("#menuBtn");
  var navLinks = $("#navLinks");
  var progressLine = $("#progressLine");

  function closeMenu() {
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Открыть меню");
  }

  menuBtn.addEventListener("click", function () {
    var open = navLinks.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  });

  $$(".nav-links a").forEach(function (a) {
    a.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });

  var sections = $$("main section[id]");
  var navMap = {};
  $$(".nav-links a").forEach(function (a) {
    var id = a.getAttribute("href").slice(1);
    navMap[id] = a;
  });

  function onScroll() {
    var y = window.scrollY;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progressLine.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    var current = "";
    for (var i = 0; i < sections.length; i++) {
      if (y >= sections[i].offsetTop - 140) current = sections[i].id;
    }
    Object.keys(navMap).forEach(function (id) {
      navMap[id].classList.toggle("active", id === current);
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Копирование кода ---------- */
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = $(btn.getAttribute("data-copy"));
      if (!target) return;
      var text = target.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showToast("Скопировано");
        }, function () {
          showToast("Не удалось скопировать");
        });
      } else {
        showToast("Копирование не поддерживается");
      }
    });
  });

  /* ============================================================
     DFD-МОДЕЛЬ
     ============================================================ */
  (function () {
    var data = {
      E1: {
        type: "entity", name: "Клиент",
        desc: "Внешняя сущность, инициирующая заявку и получающая результат.",
        extra: { "Роль": "Источник / получатель", "Связи": "П1, П4" }
      },
      E2: {
        type: "entity", name: "Менеджер",
        desc: "Согласует заявки по регламенту, контролирует сроки.",
        extra: { "Роль": "Управление", "Связи": "П3" }
      },
      E3: {
        type: "entity", name: "Биллинг",
        desc: "Рассчитывает стоимость работ и выставляет счёт.",
        extra: { "Роль": "Источник", "Связи": "П4" }
      },
      P1: {
        type: "process", name: "Принять заявку",
        desc: "Регистрирует обращение клиента в системе, присваивает номер.",
        extra: { "Вход": "Обращение клиента", "Выход": "Номер заявки", "Механизм": "Менеджер + CRM" }
      },
      P2: {
        type: "process", name: "Проверить данные",
        desc: "Валидирует полноту и корректность заявки по справочникам.",
        extra: { "Вход": "Данные заявки", "Выход": "Валидная заявка", "Механизм": "Скрипт проверки" }
      },
      P3: {
        type: "process", name: "Согласовать",
        desc: "Утверждает условия, сроки и стоимость.",
        extra: { "Вход": "Валидная заявка", "Выход": "Согласованная заявка", "Механизм": "Руководитель" }
      },
      P4: {
        type: "process", name: "Исполнить",
        desc: "Выполняет работы и фиксирует результат в архиве.",
        extra: { "Вход": "Согласованная заявка", "Выход": "Результат работ", "Механизм": "Исполнитель" }
      },
      D1: {
        type: "store", name: "База заявок",
        desc: "Хранит все зарегистрированные заявки с текущими статусами.",
        extra: { "Запись": "П1", "Чтение": "П2" }
      },
      D2: {
        type: "store", name: "Справочник клиентов",
        desc: "Содержит нормативные и контактные данные клиентов.",
        extra: { "Запись": "—", "Чтение": "П2" }
      },
      D3: {
        type: "store", name: "Архив заявок",
        desc: "Закрытые заявки с результатами и актами.",
        extra: { "Запись": "П4", "Чтение": "—" }
      },
      F1: {
        type: "flow", name: "Заявка",
        desc: "Клиент передаёт обращение в процесс П1.",
        extra: { "От": "E1 · Клиент", "К": "P1 · Принять" }
      },
      F2: {
        type: "flow", name: "Номер заявки",
        desc: "Присвоенный номер передаётся из П1 в П2.",
        extra: { "От": "P1 · Принять", "К": "P2 · Проверить" }
      },
      F3: {
        type: "flow", name: "Запись заявки",
        desc: "П1 сохраняет заявку в хранилище D1.",
        extra: { "От": "P1 · Принять", "К": "D1 · Заявки" }
      },
      F4: {
        type: "flow", name: "Данные заявки",
        desc: "П2 читает сохранённую заявку из D1.",
        extra: { "От": "D1 · Заявки", "К": "P2 · Проверить" }
      },
      F5: {
        type: "flow", name: "Нормативы",
        desc: "D2 поставляет справочные данные для проверки.",
        extra: { "От": "D2 · Справочник", "К": "P2 · Проверить" }
      },
      F6: {
        type: "flow", name: "Готово",
        desc: "Валидная заявка передаётся на согласование.",
        extra: { "От": "P2 · Проверить", "К": "P3 · Согласовать" }
      },
      F7: {
        type: "flow", name: "Регламент",
        desc: "Менеджер задаёт правила согласования.",
        extra: { "От": "E2 · Менеджер", "К": "P3 · Согласовать" }
      },
      F8: {
        type: "flow", name: "Согласовано",
        desc: "Согласованная заявка передаётся в исполнение.",
        extra: { "От": "P3 · Согласовать", "К": "P4 · Исполнить" }
      },
      F9: {
        type: "flow", name: "Стоимость",
        desc: "Биллинг передаёт расчёт стоимости в П4.",
        extra: { "От": "E3 · Биллинг", "К": "P4 · Исполнить" }
      },
      F10: {
        type: "flow", name: "Результат",
        desc: "П4 сохраняет результат работ в архив D3.",
        extra: { "От": "P4 · Исполнить", "К": "D3 · Архив" }
      }
    };

    var panel = $("#dfdDetail");

    function selectDfd(id) {
      var item = data[id];
      if (!item || !panel) return;

      $$("#model svg .active").forEach(function (el) { el.classList.remove("active"); });
      var target = $('#model svg [data-id="' + id + '"]');
      if (target) target.classList.add("active");

      panel.replaceChildren();

      var t = document.createElement("span");
      t.className = "dtype " + item.type;
      t.textContent = typeLabel(item.type);
      panel.appendChild(t);

      var h = document.createElement("h4");
      h.textContent = id + " · " + item.name;
      panel.appendChild(h);

      var p = document.createElement("p");
      p.textContent = item.desc;
      panel.appendChild(p);

      if (item.extra) {
        var kv = document.createElement("div");
        kv.className = "kv";
        Object.keys(item.extra).forEach(function (k) {
          var s = document.createElement("span");
          s.textContent = k;
          var b = document.createElement("b");
          b.textContent = item.extra[k];
          kv.appendChild(s);
          kv.appendChild(b);
        });
        panel.appendChild(kv);
      }
    }

    $$("#model svg [data-id]").forEach(function (el) {
      el.addEventListener("click", function () { selectDfd(el.getAttribute("data-id")); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectDfd(el.getAttribute("data-id"));
        }
      });
    });

    selectDfd("P1");
  })();

  /* ============================================================
     IDEF0-ДЕКОМПОЗИЦИЯ
     ============================================================ */
  (function () {
    var steps = [
      {
        id: "A1",
        title: "Принять заявку",
        desc: "Регистрация обращения клиента в системе.",
        input: ["Обращение клиента", "Контактные данные"],
        control: ["Регламент приёма", "Форма заявки"],
        output: ["Зарегистрированная заявка", "Номер обращения"],
        mechanism: ["Менеджер", "CRM-система"]
      },
      {
        id: "A2",
        title: "Проверить данные",
        desc: "Валидация полноты и корректности заявки.",
        input: ["Зарегистрированная заявка"],
        control: ["Правила валидации", "Справочник клиентов"],
        output: ["Валидная заявка", "Список ошибок"],
        mechanism: ["Специалист поддержки", "Скрипт проверки"]
      },
      {
        id: "A3",
        title: "Согласовать",
        desc: "Утверждение условий, сроков и стоимости.",
        input: ["Валидная заявка", "Расчёт стоимости"],
        control: ["Матрица согласования", "Бюджет"],
        output: ["Согласованная заявка"],
        mechanism: ["Руководитель", "Система согласования"]
      },
      {
        id: "A4",
        title: "Исполнить",
        desc: "Выполнение работ по заявке.",
        input: ["Согласованная заявка"],
        control: ["Техническое задание", "Сроки"],
        output: ["Результат работ", "Акт выполнения"],
        mechanism: ["Исполнитель", "Оборудование"]
      },
      {
        id: "A5",
        title: "Закрыть и отчитаться",
        desc: "Фиксация результата и закрытие заявки.",
        input: ["Акт выполнения"],
        control: ["Регламент закрытия", "KPI"],
        output: ["Закрытая заявка", "Отчёт"],
        mechanism: ["Менеджер", "Система отчётности"]
      }
    ];

    var current = 0;
    var stepsEl = $("#idefSteps");
    var diagramEl = $("#idefDiagram");

    function buildList(items) {
      var ul = document.createElement("ul");
      items.forEach(function (text) {
        var li = document.createElement("li");
        li.textContent = text;
        ul.appendChild(li);
      });
      return ul;
    }

    function buildSide(cls, title, items) {
      var box = document.createElement("div");
      box.className = "idef-side " + cls;
      var h = document.createElement("h5");
      h.textContent = title;
      box.appendChild(h);
      box.appendChild(buildList(items));
      return box;
    }

    function renderSteps() {
      stepsEl.replaceChildren();
      steps.forEach(function (s, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "idef-step" + (i === current ? " active" : "");
        btn.setAttribute("aria-pressed", i === current ? "true" : "false");
        btn.setAttribute("aria-label", s.id + " · " + s.title);

        var n = document.createElement("span");
        n.className = "n";
        n.textContent = s.id;

        var b = document.createElement("b");
        b.textContent = s.title;

        var sm = document.createElement("small");
        sm.textContent = s.input[0] || "";

        btn.appendChild(n);
        btn.appendChild(b);
        btn.appendChild(sm);

        btn.addEventListener("click", function () {
          current = i;
          renderSteps();
          renderDiagram();
        });

        stepsEl.appendChild(btn);
      });
    }

    function renderDiagram() {
      var s = steps[current];
      diagramEl.replaceChildren();

      diagramEl.appendChild(buildSide("control", "Управление (Control)", s.control));
      diagramEl.appendChild(buildSide("input", "Вход (Input)", s.input));

      var box = document.createElement("div");
      box.className = "idef-box";
      var n = document.createElement("span");
      n.className = "n";
      n.textContent = s.id;
      var h = document.createElement("h4");
      h.textContent = s.title;
      var p = document.createElement("p");
      p.textContent = s.desc;
      box.appendChild(n);
      box.appendChild(h);
      box.appendChild(p);
      diagramEl.appendChild(box);

      diagramEl.appendChild(buildSide("output", "Выход (Output)", s.output));
      diagramEl.appendChild(buildSide("mechanism", "Механизм (Mechanism)", s.mechanism));
    }

    renderSteps();
    renderDiagram();
  })();

  /* ============================================================
     КЛАССИФИКАТОР-ДЕРЕВО
     ============================================================ */
  (function () {
    var treeData = [
      {
        id: "1", label: "Внешние сущности", type: "folder",
        desc: "Объекты вне системы, которые обмениваются с ней данными.",
        children: [
          { id: "1.1", label: "Клиент", type: "entity", desc: "Подаёт заявку, получает результат." },
          { id: "1.2", label: "Менеджер", type: "entity", desc: "Согласует заявку, контролирует сроки." },
          { id: "1.3", label: "Биллинг", type: "entity", desc: "Рассчитывает стоимость, выставляет счёт." },
          { id: "1.4", label: "Исполнитель", type: "entity", desc: "Выполняет работы по заявке." }
        ]
      },
      {
        id: "2", label: "Процессы", type: "folder",
        desc: "Функции преобразования входов в выходы.",
        children: [
          { id: "2.1", label: "Принять заявку", type: "process", desc: "Регистрирует обращение клиента." },
          { id: "2.2", label: "Проверить данные", type: "process", desc: "Валидирует заявку по справочникам." },
          { id: "2.3", label: "Согласовать", type: "process", desc: "Утверждает условия и сроки." },
          { id: "2.4", label: "Исполнить", type: "process", desc: "Выполняет работы по заявке." },
          { id: "2.5", label: "Закрыть", type: "process", desc: "Фиксирует результат и закрывает заявку." }
        ]
      },
      {
        id: "3", label: "Хранилища данных", type: "folder",
        desc: "Места долговременного хранения информации.",
        children: [
          { id: "3.1", label: "База заявок", type: "store", desc: "Все зарегистрированные заявки." },
          { id: "3.2", label: "Справочник клиентов", type: "store", desc: "Карточки клиентов и нормативы." },
          { id: "3.3", label: "Архив", type: "store", desc: "Закрытые заявки с результатами." }
        ]
      },
      {
        id: "4", label: "Потоки данных", type: "folder",
        desc: "Направленные передачи информации между элементами.",
        children: [
          { id: "4.1", label: "Заявка", type: "flow", desc: "Клиент → П1." },
          { id: "4.2", label: "Запись заявки", type: "flow", desc: "П1 → D1." },
          { id: "4.3", label: "Данные заявки", type: "flow", desc: "D1 → П2." },
          { id: "4.4", label: "Готово", type: "flow", desc: "П2 → П3." },
          { id: "4.5", label: "Регламент", type: "flow", desc: "Менеджер → П3." },
          { id: "4.6", label: "Согласовано", type: "flow", desc: "П3 → П4." },
          { id: "4.7", label: "Стоимость", type: "flow", desc: "Биллинг → П4." },
          { id: "4.8", label: "Результат", type: "flow", desc: "П4 → D3." }
        ]
      }
    ];

    var treeEl = $("#tree");
    var detailEl = $("#treeDetail");

    function selectNode(node, row) {
      $$("#tree .tree-item.active").forEach(function (el) { el.classList.remove("active"); });
      row.classList.add("active");

      detailEl.replaceChildren();

      var h = document.createElement("h4");
      h.textContent = node.id + " · " + node.label;
      detailEl.appendChild(h);

      var p = document.createElement("p");
      p.textContent = node.desc || "Описание не задано.";
      detailEl.appendChild(p);

      var meta = document.createElement("p");
      meta.className = "meta";
      if (node.children) {
        meta.textContent = "Тип: " + typeLabel("folder") + " · дочерних элементов: " + node.children.length;
      } else {
        meta.textContent = "Тип: " + typeLabel(node.type);
      }
      detailEl.appendChild(meta);
    }

    function buildNode(node) {
      var li = document.createElement("li");
      li.setAttribute("role", "treeitem");

      var row = document.createElement("div");
      row.className = "tree-item";
      row.setAttribute("tabindex", "0");
      row.setAttribute("data-id", node.id);

      var toggle = document.createElement("span");
      toggle.className = "tree-toggle";
      toggle.setAttribute("aria-hidden", "true");

      var num = document.createElement("span");
      num.className = "tree-num";
      num.textContent = node.id;

      var label = document.createElement("span");
      label.className = "tree-label";
      label.textContent = node.label;

      if (node.children && node.children.length) {
        toggle.textContent = "▶";
        toggle.classList.add("open");
        li.setAttribute("aria-expanded", "true");

        toggle.addEventListener("click", function (e) {
          e.stopPropagation();
          var children = row.parentNode.querySelector(".children");
          if (!children) return;
          var isCollapsed = children.classList.toggle("collapsed");
          toggle.classList.toggle("open", !isCollapsed);
          li.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
        });
      } else {
        toggle.classList.add("leaf");
      }

      row.appendChild(toggle);
      row.appendChild(num);
      row.appendChild(label);

      if (node.children && node.children.length) {
        var badge = document.createElement("span");
        badge.className = "tree-badge folder";
        badge.textContent = node.children.length + " эл.";
        row.appendChild(badge);
      } else if (node.type) {
        var b2 = document.createElement("span");
        b2.className = "tree-badge " + node.type;
        b2.textContent = typeLabel(node.type);
        row.appendChild(b2);
      }

      row.addEventListener("click", function () { selectNode(node, row); });
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectNode(node, row);
        }
      });

      li.appendChild(row);

      if (node.children && node.children.length) {
        var childrenUl = document.createElement("ul");
        childrenUl.className = "children";
        childrenUl.setAttribute("role", "group");
        node.children.forEach(function (child) {
          childrenUl.appendChild(buildNode(child));
        });
        li.appendChild(childrenUl);
      }

      return li;
    }

    function renderTree() {
      treeEl.replaceChildren();
      var rootUl = document.createElement("ul");
      rootUl.setAttribute("role", "group");
      treeData.forEach(function (node) {
        rootUl.appendChild(buildNode(node));
      });
      treeEl.appendChild(rootUl);
    }

    function expandAll() {
      $$("#tree .children").forEach(function (c) { c.classList.remove("collapsed"); });
      $$("#tree .tree-toggle:not(.leaf)").forEach(function (t) { t.classList.add("open"); });
      $$("#tree .tree-item").forEach(function (row) {
        var parentLi = row.parentNode;
        if (parentLi && parentLi.querySelector && parentLi.querySelector(".children")) {
          parentLi.setAttribute("aria-expanded", "true");
        }
      });
    }

    function collapseAll() {
      $$("#tree .children").forEach(function (c) { c.classList.add("collapsed"); });
      $$("#tree .tree-toggle:not(.leaf)").forEach(function (t) { t.classList.remove("open"); });
      $$("#tree .tree-item").forEach(function (row) {
        var parentLi = row.parentNode;
        if (parentLi && parentLi.querySelector && parentLi.querySelector(".children")) {
          parentLi.setAttribute("aria-expanded", "false");
        }
      });
    }

    $("#treeExpandAll").addEventListener("click", expandAll);
    $("#treeCollapseAll").addEventListener("click", collapseAll);

    renderTree();
  })();

  /* ============================================================
     ЧЕК-ЛИСТ
     ============================================================ */
  (function () {
    var items = [
      "В документе есть <!DOCTYPE html>, <html lang=\"ru\">, <head> и <body>",
      "Указаны meta charset=\"UTF-8\" и meta name=\"viewport\"",
      "Теги не пересекаются, одиночные теги оформлены правильно",
      "У изображений есть осмысленный alt",
      "Используются семантические теги: header, nav, main, footer",
      "Переменные объявляются через const, let — только при необходимости",
      "Шаблонные строки используют обратные кавычки",
      "Понимаю разницу между null и undefined",
      "Умею работать с объектами и массивами",
      "Условия if / else if / else написаны корректно",
      "Понимаю путь запроса: браузер → DNS → сервер → HTML → CSS/JS",
      "Различаю протокол, домен, путь, файл, параметры и якорь",
      "Знаю, чем статический хостинг отличается от VPS",
      "Понимаю, зачем нужен HTTPS",
      "Различаю коды 200, 301, 404, 403, 500",
      "Все интерактивные элементы доступны с клавиатуры",
      "Фокус видим",
      "У полей есть label",
      "Ошибки связаны с полями через aria-describedby",
      "Динамические изменения объявляются через aria-live",
      "aria-* атрибуты написаны корректно",
      "Умею делать fetch-запрос",
      "Проверяю response.ok",
      "Читаю JSON через response.json()",
      "Обрабатываю ошибки и показываю понятное сообщение",
      "Не вставляю данные с сервера через innerHTML без необходимости",
      "Понимаю разницу между внешней сущностью, процессом и хранилищем на DFD",
      "Умею читать IDEF0-блок: вход, выход, управление, механизм",
      "Ориентируюсь в иерархическом классификаторе предметной области",
      "Могу описать свой проект в терминах DFD/IDEF0"
    ];

    var box = $("#checklistBox");
    var bar = $("#checklistBar");
    var doneEl = $("#checklistDone");
    var totalEl = $("#checklistTotal");
    var pctEl = $("#checklistPct");
    var resetBtn = $("#checklistReset");
    var key = "fe-conspect-checklist-v2";

    var saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch (e) {
      saved = {};
    }

    function save() {
      try {
        localStorage.setItem(key, JSON.stringify(saved));
      } catch (e) { /* ignore */ }
    }

    function update() {
      var done = 0;
      Object.keys(saved).forEach(function (k) {
        if (saved[k]) done++;
      });
      var total = items.length;
      var pct = total ? Math.round((done / total) * 100) : 0;
      bar.style.width = pct + "%";
      doneEl.textContent = String(done);
      totalEl.textContent = String(total);
      pctEl.textContent = pct + "%";
    }

    items.forEach(function (text, i) {
      var id = "chk-" + i;
      var wrap = document.createElement("div");
      wrap.className = "check" + (saved[id] ? " done" : "");

      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.id = id;
      cb.checked = !!saved[id];

      var label = document.createElement("label");
      label.htmlFor = id;
      label.textContent = text;

      cb.addEventListener("change", function () {
        saved[id] = cb.checked;
        wrap.classList.toggle("done", cb.checked);
        save();
        update();
      });

      wrap.appendChild(cb);
      wrap.appendChild(label);
      box.appendChild(wrap);
    });

    resetBtn.addEventListener("click", function () {
      saved = {};
      save();
      $$(".check", box).forEach(function (el) {
        el.classList.remove("done");
        var cb = $("input[type=checkbox]", el);
        if (cb) cb.checked = false;
      });
      update();
      showToast("Прогресс сброшен");
    });

    update();
  })();

  /* ---------- Toast-демо ---------- */
  var demoToastBtn = $("#demoToastBtn");
  if (demoToastBtn) {
    demoToastBtn.addEventListener("click", function () {
      showToast("Это toast: role=status, aria-live=polite");
    });
  }

})();
