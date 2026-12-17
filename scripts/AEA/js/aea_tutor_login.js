(() => {
  "use strict";

  // ==========================================================
  // Configuration and application state
  // ==========================================================

  const PB_URL = POCKETBASE_URL.trim().replace(/\/+$/, "");
  const DATABASE_MODE = Boolean(PB_URL);

  // Anonymous record mode: device-bound hidden account, no login UI.
  const ANON_MODE =
    DATABASE_MODE &&
    typeof anonRecordMode !== "undefined" &&
    anonRecordMode === true;

  const ANON_USERS_COLLECTION =
    typeof anonUsersCollection === "string" && anonUsersCollection.trim()
      ? anonUsersCollection.trim()
      : "anon_users";

  const ANON_CONVERSATIONS_COLLECTION =
    typeof anonConversationsCollection === "string" &&
    anonConversationsCollection.trim()
      ? anonConversationsCollection.trim()
      : "demo_conversations";

  // Must match the domain in the anon_users create rule.
  const ANON_EMAIL_DOMAIN = "anon.example.com";
  const ANON_STORAGE_KEY = "tutor_anon_account:" + PB_URL;

  // Non-persistent anonymous mode: a brand-new random identity is
  // prepared on every page load, so the visitor's history is not
  // carried between visits. The account is still created only when
  // the visitor starts the chat (see the start gate).
  const FRESH_ANON =
    ANON_MODE &&
    typeof freshAnonOnLoad !== "undefined" &&
    freshAnonOnLoad === true;

  // Login popup on page load: in named-account mode the login dialog opens
  // automatically right after the page loads. Set loginPopupOnLoad = false
  // to keep the dialog closed at startup; the "Log in" toolbar button still
  // opens it. Omitted parameter keeps the previous behaviour (popup shown).
  // Anonymous mode is unaffected (it shows the start gate instead).
  const LOGIN_POPUP_ON_LOAD =
    DATABASE_MODE &&
    !ANON_MODE &&
    !(
      typeof loginPopupOnLoad !== "undefined" &&
      loginPopupOnLoad === false
    );

  const SIGNUP_ENABLED =
    DATABASE_MODE &&
    !ANON_MODE &&
    typeof signUpAllow !== "undefined" &&
    signUpAllow === true;

  const USERS_PATH =
    "/api/collections/" +
    encodeURIComponent(
      ANON_MODE ? ANON_USERS_COLLECTION : POCKETBASE_USERS_COLLECTION
    );

  const RECORDS_PATH =
    "/api/collections/" +
    encodeURIComponent(
      ANON_MODE
        ? ANON_CONVERSATIONS_COLLECTION
        : POCKETBASE_CONVERSATIONS_COLLECTION
    ) +
    "/records";

  // Keep below the PocketBase JSON field limit configured below.
  const MAX_CHAT_BYTES = 40 * 1024 * 1024;

  let auth = null;             // Memory only; login again after reload.
  let currentRecord = null;
  let ready = false;
  let dirty = false;
  let awaitingReply = false;
  let attachmentJobs = 0;      // Fallback when aea_tutor_app.js is not loaded.
  let pendingQuizSummary = null;
  let localNumber = 0;
  let historyPage = 1;
  let historyPages = 1;

  let tools;
  let statusEl;
  let threadEl;
  let newChatBtn;
  let loginBtn;
  let retrySaveBtn;
  let historySelect;
  let olderHistoryBtn;
  let loginDialog;
  let loginForm;
  let importInput;
  let passwordResetDialog;
  let passwordResetForm;
  let passwordConfirmDialog;
  let passwordConfirmForm;
  let signUpDialog;
  let signUpForm;
  let signUpButton;
  let resendVerificationBtn;
  let resendVerificationDialog;
  let resendVerificationForm;

  const nowISO = () => new Date().toISOString();
  const tr = (key, vars) => (window.AEA_I18N ? window.AEA_I18N.t(key, vars) : key);

  function makeId() {
    return crypto.randomUUID();
  }

  function makeRecordId() {
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    const bytes = crypto.getRandomValues(new Uint8Array(15));

    return Array.from(bytes, n => alphabet[n % alphabet.length]).join("");
  }

  function numberLabel(number) {
    return String(number);
  }

  function savedMessage() {
    if (ANON_MODE) {
      return FRESH_ANON
        ? tr("login.status.savedAnonVisit")
        : tr("login.status.savedAnonDevice");
    }

    return tr("login.status.savedAccount");
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function usable() {
    return ready && !isProcessing && attachmentJobsActive() === 0;
  }

  // Attachment bookkeeping is owned by aea_tutor_app.js (the upload and
  // drawing guards live there now). Fall back to a local counter when
  // aea_tutor_app.js is not loaded (standalone chat page).
  function attachmentJobsActive() {
    return window.tutorAppState
      ? window.tutorAppState.attachmentJobs
      : attachmentJobs;
  }

  function markDirty() {
    dirty = true;

    setStatus(
      DATABASE_MODE
        ? tr("login.status.changesNotSaved")
        : tr("login.status.notSavedStandalone")
    );

    updateUI();
  }

  // mayAttach() moved to aea_tutor_app.js together with the attachment
  // and drawing guards it belongs to.

  // ==========================================================
  // Rendering safety
  // ==========================================================

  const originalMarkdown = renderMarkdown;
  const originalUserRenderer = renderUserContent;

  function escapeText(text) {
    const element = document.createElement("div");
    element.textContent = String(text);
    return element.innerHTML;
  }

  renderMarkdown = function(text) {
    if (!window.DOMPurify) {
      // Fail closed if the sanitizer failed to load.
      return escapeText(text);
    }

    try {
      const html = originalMarkdown(String(text));

      // Keep quiz containers and their data attributes through
      // sanitization; everything else stays restricted.
      return DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        ADD_TAGS: ["section", "label"],
        ADD_ATTR: ["data-quiz", "for", "value"],
        FORBID_TAGS: ["img", "style", "form", "input", "button"],
        FORBID_ATTR: ["style"]
      });
    } catch {
      return escapeText(text);
    }
  };

  renderUserContent = function(text) {
    try {
      return originalUserRenderer(String(text));
    } catch {
      return escapeText(text);
    }
  };

  // ==========================================================
  // HTTP
  // ==========================================================

  async function fetchJSON(url, options = {}, timeout = 30000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });

      const text = await response.text();

      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(
          tr("login.errors.nonJsonResponse", { status: response.status })
        );
      }

      if (!response.ok) {
        const detail =
          data.error?.message ||
          data.message ||
          response.statusText ||
          tr("login.errors.requestFailed");

        const error = new Error(tr("login.errors.httpError", { status: response.status, detail }));
        error.status = response.status;
        error.details = data.data;
        throw error;
      }

      return data;
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error(tr("login.errors.timeout"));
      }

      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  // ----------------------------------------------------------
  // Anonymous account (device-bound)
  // ----------------------------------------------------------

  let anonSignInPromise = null;

  function randomHex(byteCount) {
    return Array.from(
      crypto.getRandomValues(new Uint8Array(byteCount)),
      b => b.toString(16).padStart(2, "0")
    ).join("");
  }

  function loadAnonCredentials() {
    try {
      const raw = localStorage.getItem(ANON_STORAGE_KEY);
      if (!raw) return null;

      const data = JSON.parse(raw);

      if (
        typeof data?.email === "string" &&
        typeof data?.password === "string"
      ) {
        return data;
      }
    } catch {
      // Missing, corrupt or inaccessible storage.
    }

    return null;
  }

  function storeAnonCredentials(credentials) {
    try {
      localStorage.setItem(ANON_STORAGE_KEY, JSON.stringify(credentials));
    } catch {
      throw new Error(tr("login.errors.storageUnavailable"));
    }
  }

  function newAnonCredentials() {
    return {
      email: `anon-${crypto.randomUUID()}@${ANON_EMAIL_DOMAIN}`,
      password: randomHex(24),   // 48 chars; PocketBase maximum is 71
      created: false             // true once the account exists on the server
    };
  }

  function tokenIsFresh(token) {
    try {
      const part = token.split(".")[1]
        .replace(/-/g, "+")
        .replace(/_/g, "/");

      const payload = JSON.parse(
        atob(part.padEnd(Math.ceil(part.length / 4) * 4, "="))
      );

      // Treat tokens expiring within a minute as expired.
      return (
        typeof payload.exp === "number" &&
        payload.exp * 1000 > Date.now() + 60000
      );
    } catch {
      return false;
    }
  }

  function anonSignIn() {
    // Share one in-flight sign-in between concurrent callers.
    if (!anonSignInPromise) {
      anonSignInPromise = (async () => {
        let credentials = loadAnonCredentials();

        if (FRESH_ANON || !credentials) {
          credentials = newAnonCredentials();
          // Store BEFORE creating, so a lost response never orphans
          // the account: the next attempt reuses the same credentials.
          // In fresh mode this deliberately overwrites any previous
          // visit's credentials, so its history is not resumed.
          storeAnonCredentials(credentials);
        }

        let createError = null;

        if (!credentials.created) {
          try {
            await fetchJSON(PB_URL + USERS_PATH + "/records", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: credentials.email,
                password: credentials.password,
                passwordConfirm: credentials.password
              })
            });
          } catch (error) {
            // A 400 may mean an earlier attempt already created the
            // account. The sign-in below decides.
            if (error.status !== 400) throw error;
            createError = error;
          }
        }

        let result;

        try {
          result = await fetchJSON(
            PB_URL + USERS_PATH + "/auth-with-password",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                identity: credentials.email,
                password: credentials.password
              })
            }
          );
        } catch (error) {
          throw createError || error;
        }

        if (!result.token || !result.record?.id) {
          throw new Error(tr("login.errors.anonIncomplete"));
        }

        if (!credentials.created) {
          credentials.created = true;
          storeAnonCredentials(credentials);
        }

        auth = result;
        return result;
      })().finally(() => {
        anonSignInPromise = null;
      });
    }

    return anonSignInPromise;
  }

  async function connectAnon() {
    setStatus(tr("login.status.connecting"));

    if (!auth) await anonSignIn();

    if (!currentRecord) {
      await restoreLatest();
    } else {
      await saveCurrent();
      setStatus(tr("login.status.connected"));
    }
  }

  // ----------------------------------------------------------
  // Anonymous start gate
  // ----------------------------------------------------------
  // New visitors first see a small panel instead of the chat. The
  // anonymous account and its records are created only after the
  // visitor agrees to the anonymized data collection and starts the
  // chat. Returning devices (persistent mode) skip the gate.

  let anonGateEl = null;

  function showAnonGate() {
    anonGateEl = document.createElement("div");
    anonGateEl.id = "tutorAnonGate";

    // const title = document.createElement("strong");
    // title.textContent = "AI tutor chat";
    // anonGateEl.appendChild(title);

    const dataNote = document.createElement("p");
    dataNote.textContent = tr(FRESH_ANON ? "login.ui.anonVisit" : "login.ui.anonDevice");
    anonGateEl.appendChild(dataNote);

    const consentNote = document.createElement("p");
    consentNote.textContent = tr("login.ui.anonConsent");
    anonGateEl.appendChild(consentNote);

    const startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.textContent = tr(FRESH_ANON ? "login.ui.startChat" : "login.ui.startLoadChat");

    startBtn.addEventListener("click", () => {
      run(async () => {
        setStatus(tr("login.status.startingChat"));

        // Creates the anonymous account on first use, then restores
        // (persistent mode) or starts the conversation. The input is
        // disabled until this succeeds, so no message can be lost.
        await connectAnon();

        hideAnonGate();
      });
    });

    anonGateEl.appendChild(startBtn);

    chatBox.appendChild(anonGateEl);

    setStatus(tr("login.status.startToBegin"));
    updateUI();
  }

  function hideAnonGate() {
    anonGateEl?.remove();
    anonGateEl = null;
    updateUI();
  }

  function pbRequest(path, method = "GET", body) {
    if (ANON_MODE) {
      // Silently (re)authenticate from the stored credentials.
      if (!auth?.token || !tokenIsFresh(auth.token)) {
        return anonSignIn().then(() =>
          fetchJSON(PB_URL + path, {
            method,
            headers: {
              "Content-Type": "application/json",
              Authorization: auth.token
            },
            ...(body === undefined ? {} : { body: JSON.stringify(body) })
          })
        );
      }
    } else if (!auth?.token) {
      throw new Error(tr("login.errors.loginFirst"));
    }

    return fetchJSON(PB_URL + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: auth.token
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  }

  function scopeFilter() {
    return (
      `user = ${JSON.stringify(auth.record.id)}` +
      ` && origin = ${JSON.stringify(CHAT_ORIGIN)}`
    );
  }

  function listRecords({
    page = 1,
    perPage = 30,
    sort = "-updated,-id",
    fields = "id,user,origin,number,title,created,updated"
  } = {}) {
    const query = new URLSearchParams({
      page: String(page),
      perPage: String(perPage),
      sort,
      filter: scopeFilter(),
      fields
    });

    return pbRequest(`${RECORDS_PATH}?${query}`);
  }

  // ==========================================================
  // Shared conversation JSON
  // ==========================================================

  function collectChat() {
    return {
      version: 2,
      origin: CHAT_ORIGIN,
      chatNumber: currentRecord?.number ?? 0,
      sessionStartTime,
      exportTime: nowISO(),
      awaitingReply,
      pendingQuizSummary,
      messages: messages.map(({ token, wasPasted, ...rest }) => rest)
    };
  }

  // Available for your viewer/debugging code if needed.
  window.collectChat = collectChat;

  function checkSize(document) {
    if (
      new Blob([JSON.stringify(document)]).size > MAX_CHAT_BYTES
    ) {
      throw new Error(tr("login.errors.storageLimit"));
    }
  }

  function safeImageURL(value) {
    return (
      typeof value === "string" &&
      (
        /^data:image\/[a-z0-9.+-]+;base64,/i.test(value) ||
        /^https:\/\//i.test(value)
      )
    );
  }

  function validateConversation(value) {
    const source = Array.isArray(value) ? value : value?.messages;

    if (!Array.isArray(source) || source.length === 0) {
      throw new Error(tr("login.errors.noConversation"));
    }

    if (source.length > 20000) {
      throw new Error(tr("login.errors.tooManyMessages"));
    }

    const seenIds = new Set();

    const validated = source.map((message, index) => {
      if (
        !message ||
        !["system", "user", "assistant"].includes(message.role)
      ) {
        throw new Error(tr("login.errors.invalidRole", { index: index + 1 }));
      }

      const content = message.content;

      if (typeof content !== "string") {
        if (
          !Array.isArray(content) ||
          !content.every(part => {
            if (!part || typeof part !== "object") return false;

            if (part.type === "text") {
              return typeof part.text === "string";
            }

            if (part.type === "image_url") {
              return safeImageURL(part.image_url?.url);
            }

            return false;
          })
        ) {
          throw new Error(tr("login.errors.invalidContent", { index: index + 1 }));
        }
      }

      let id = message.id;

      if (typeof id !== "string" || !id || seenIds.has(id)) {
        id = makeId();
      }

      seenIds.add(id);

      return {
        ...message,
        id,
        deleted: message.deleted === true
      };
    });

    const result = {
      sessionStartTime:
        typeof value?.sessionStartTime === "string"
          ? value.sessionStartTime
          : nowISO(),
      awaitingReply: value?.awaitingReply === true,
      pendingQuizSummary:
        typeof value?.pendingQuizSummary === "string"
          ? value.pendingQuizSummary
          : null,
      messages: validated
    };

    checkSize(result);
    return result;
  }

  function freshConversation() {
    const timestamp = nowISO();

    const initial = [{
      id: makeId(),
      role: "system",
      content: CONTENT_USER,
      timestamp
    }];

    if (FIRST_MESSAGE) {
      initial.push({
        id: makeId(),
        role: "assistant",
        content: FIRST_MESSAGE,
        timestamp
      });
    }

    return {
      sessionStartTime: timestamp,
      awaitingReply: false,
      pendingQuizSummary: null,
      messages: initial
    };
  }

  function textFromMessage(message) {
    if (typeof message.content === "string") {
      return message.content;
    }

    return message.content
      .filter(part => part.type === "text")
      .map(part => part.text)
      .join("\n");
  }

  function formatConversationDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return tr("login.ui.unknownDate");
    }

    return new Intl.DateTimeFormat(window.AEA_I18N ? window.AEA_I18N.lang : undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
  }

  function conversationTitle(document) {
    return formatConversationDate(document.sessionStartTime);
  }

  function installConversation(document, record) {
    messages = document.messages;
    sessionStartTime = document.sessionStartTime;
    currentRecord = record;
    awaitingReply = document.awaitingReply === true;
    pendingQuizSummary =
      typeof document.pendingQuizSummary === "string"
        ? document.pendingQuizSummary
        : null;

    const lastVisible = messages.filter(
      message => !message.deleted && message.role !== "system"
    ).at(-1);

    // Do not resume a request unless the history actually ends
    // with an unanswered user message.
    awaitingReply =
      awaitingReply && lastVisible?.role === "user";

    dirty = false;
    ready = true;
    pastedInCurrentInput = false;

    input.value = "";
    input.style.height = "auto";
    clearAttachments();

    renderConversation();
    updateUI();
  }

  // ==========================================================
  // Display and soft deletion
  // ==========================================================

  function renderConversation() {
    // Remember whether the chat was pinned to the bottom, so the view
    // can be restored there after the re-render and again once MathJax
    // typesetting has changed message heights.
    const stickToBottom =
      chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 150;

    if (window.MathJax?.typesetClear) {
      MathJax.typesetClear([chatBox]);
    }

    chatBox.replaceChildren();

    const typesetting = [];

    for (const message of messages) {
      if (message.role === "system" || message.deleted) continue;

      const contentParts = Array.isArray(message.content)
        ? message.content
        : [];

      const imageParts = contentParts.filter(
        part => part.type === "image_url"
      );

      const metadata = Array.isArray(message.fileNames)
        ? message.fileNames
        : [];

      let imageIndex = 0;

      const attachments = metadata.map(file => {
        const isImage = file?.isImage === true;
        const image = isImage ? imageParts[imageIndex++] : null;

        return {
          name: String(file?.name || tr("login.ui.attachment")),
          isImage,
          dataUrl: image?.image_url?.url || null
        };
      });

      // Older exports do not contain attachment name metadata.
      for (; imageIndex < imageParts.length; imageIndex++) {
        attachments.push({
          name: `Image ${imageIndex + 1}`,
          isImage: true,
          dataUrl: imageParts[imageIndex].image_url.url
        });
      }

      const displayedText =
        typeof message.displayText === "string"
          ? message.displayText
          : textFromMessage(message);

      const element = addMessage(
        displayedText,
        message.role === "user" ? "user" : "bot",
        attachments,
        message.timestamp || null
      );

      if (message.role !== "user") {
        renderQuizzes(element);
      }

      if (element._typesetPromise) {
        typesetting.push(element._typesetPromise);
      }

      if (allowDelete) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "tutor-delete";
        button.textContent = tr("login.ui.delete");
        button.title = tr("login.ui.delete");
        button.setAttribute("aria-label", tr("login.ui.delete"));

        button.addEventListener("click", () => {
          run(async () => {
            if (!ready || !allowDelete) return;
            if (!confirm(tr("login.ui.confirmDelete"))) {
              return;
            }

            message.deleted = true;
            message.deletedAt = nowISO();

            const lastVisible = messages.filter(
              item => !item.deleted && item.role !== "system"
            ).at(-1);

            if (lastVisible?.role !== "user") {
              awaitingReply = false;
            }

            markDirty();
            renderConversation();
            await saveCurrent();
          });
        });

        // Place the button on the same line as the message timestamp,
        // so it does not add a separate row to each message.
        const timestampEl = element.querySelector(".message-timestamp");

        if (timestampEl) {
          const row = document.createElement("div");
          row.className = "tutor-delete-row";
          timestampEl.replaceWith(row);
          row.appendChild(timestampEl);
          row.appendChild(button);
        } else {
          element.appendChild(button);
        }
      }
    }

    if (stickToBottom) {
      chatBox.scrollTop = chatBox.scrollHeight;

      // MathJax typesetting and quiz cards change message heights
      // after the initial layout, which used to leave the chat
      // slightly above the new bottom. Re-pin to the bottom once
      // all typesetting has settled.
      Promise.allSettled(typesetting).then(() => {
        chatBox.scrollTop = chatBox.scrollHeight;
      });
    }

    updateUI();
  }

  // ==========================================================
  // Database saving and thread creation
  // ==========================================================

  async function saveCurrent() {
    if (!DATABASE_MODE) return;
    if (!dirty) return;

    if (!currentRecord?.id) {
      throw new Error(tr("login.errors.noRecord"));
    }

    const document = collectChat();
    checkSize(document);

    setStatus(tr("login.status.saving"));

    const saved = await pbRequest(
      `${RECORDS_PATH}/${encodeURIComponent(currentRecord.id)}`,
      "PATCH",
      {
        title: conversationTitle(document),
        conversation: document
      }
    );

    currentRecord = saved;
    dirty = false;

    setStatus(savedMessage());
    updateUI();
  }

  async function createRecord(document) {
    checkSize(document);

    // Reuse this ID while retrying creation. A lost HTTP response
    // can then be checked without creating another copy.
    const id = makeRecordId();

    for (let attempt = 0; attempt < 4; attempt++) {
      const highest = await listRecords({
        perPage: 1,
        sort: "-number",
        fields: "id,number"
      });

      const number = highest.items.length
        ? Number(highest.items[0].number) + 1
        : 1;

      const payload = {
        id,
        user: auth.record.id,
        origin: CHAT_ORIGIN,
        number,
        title: conversationTitle(document),
        conversation: {
          ...document,
          version: 2,
          origin: CHAT_ORIGIN,
          chatNumber: number
        }
      };

      try {
        return await pbRequest(RECORDS_PATH, "POST", payload);
      } catch (error) {
        // The create might have succeeded even if its response
        // was lost.
        try {
          const existing = await pbRequest(`${RECORDS_PATH}/${id}`);

          if (
            existing.user === auth.record.id &&
            existing.origin === CHAT_ORIGIN
          ) {
            return existing;
          }
        } catch {
          // No readable record with this ID.
        }

        // A simultaneous new-thread request may have taken the
        // same number. The unique index prevents duplicate numbers.
        if (error.status !== 400 || attempt === 3) {
          throw error;
        }
      }
    }

    throw new Error(tr("login.errors.allocateNumber"));
  }

  async function startConversation(document) {
    if (DATABASE_MODE) {
      setStatus(tr("login.status.creatingConversation"));

      // Do not replace the open conversation until creation succeeds.
      const record = await createRecord(document);
      const stored = validateConversation(record.conversation);

      installConversation(stored, record);
      setStatus(savedMessage());

      await refreshHistorySafely();
    } else {
      localNumber++;

      installConversation(document, {
        number: localNumber,
        id: null
      });

      setStatus(tr("login.status.standaloneMode"));
    }
  }

  async function loadRecord(id) {
    const record = await pbRequest(
      `${RECORDS_PATH}/${encodeURIComponent(id)}`
    );

    if (
      record.user !== auth.record.id ||
      record.origin !== CHAT_ORIGIN
    ) {
      throw new Error(tr("login.errors.wrongActivity"));
    }

    const document = validateConversation(record.conversation);
    installConversation(document, record);

    setStatus(tr("login.status.restored"));
  }

  async function restoreLatest() {
    setStatus(tr("login.status.loadingLatest"));

    const latest = await listRecords({
      perPage: 1,
      fields: "id"
    });

    if (latest.items.length) {
      await loadRecord(latest.items[0].id);
    } else {
      await startConversation(freshConversation());
    }

    // A quiz result submitted while logged out goes out once the
    // conversation is restored.
    if (pendingQuizSummary && ready && !awaitingReply) {
      const summary = pendingQuizSummary;
      pendingQuizSummary = null;
      window.sendUserMessage(summary);
    }

    await refreshHistorySafely();
  }

  // ==========================================================
  // Conversation browser
  // ==========================================================

  async function openSelectedHistory() {
    const id = historySelect.value;
    const previousId = currentRecord?.id || "";

    if (!id || !showConversationBrowser || id === previousId) {
      return;
    }

    if (!await mayLeaveConversation()) {
      historySelect.value = previousId;
      return;
    }

    try {
      await loadRecord(id);
    } catch (error) {
      // Keep the selector aligned with the conversation that is still open.
      historySelect.value = previousId;
      throw error;
    }
  }

  async function refreshHistory(append = false) {
    if (!DATABASE_MODE || !showConversationBrowser || !auth) return;

    if (!append) historyPage = 1;

    const result = await listRecords({ page: historyPage });

    historyPages = result.totalPages;

    if (!append) {
      historySelect.replaceChildren();

      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = tr("login.ui.chooseConversation");
      historySelect.appendChild(placeholder);
    }

    for (const record of result.items) {
      if (
        Array.from(historySelect.options).some(
          option => option.value === record.id
        )
      ) {
        continue;
      }

      const option = document.createElement("option");
      option.value = record.id;
      option.textContent =
        `${numberLabel(record.number)} — ` +
        formatConversationDate(record.created || record.updated);

      historySelect.appendChild(option);
    }

    if (
      currentRecord?.id &&
      Array.from(historySelect.options).some(
        option => option.value === currentRecord.id
      )
    ) {
      historySelect.value = currentRecord.id;
    }

    updateUI();
  }

  async function refreshHistorySafely() {
    try {
      await refreshHistory();
    } catch (error) {
      console.warn("History browser failed:", error);
      showToast(tr("login.history.refreshFailed"));
    }
  }

  // ==========================================================
  // Navigation safeguards
  // ==========================================================

  async function mayLeaveConversation() {
    if (DATABASE_MODE && dirty) {
      // A failed save throws, preventing the switch.
      await saveCurrent();
    }

    const hasDraft = Boolean(input.value.trim() || attachedFiles.length);

    if (hasDraft) {
      return confirm(
        tr("login.history.discardDraft")
      );
    }

    if (!DATABASE_MODE && dirty) {
      return confirm(tr("login.history.discardStandalone"));
    }

    return true;
  }

  window.addEventListener("beforeunload", event => {
    if (
      dirty ||
      isProcessing ||
      attachmentJobsActive() ||
      input.value.trim() ||
      attachedFiles.length
    ) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  // ==========================================================
  // Password reset
  // ==========================================================

  function getPasswordResetToken() {
    return new URL(window.location.href)
      .searchParams
      .get("resetToken");
  }

  function removePasswordResetToken() {
    const url = new URL(window.location.href);
    url.searchParams.delete("resetToken");

    history.replaceState(
      null,
      "",
      url.pathname + url.search + url.hash
    );
  }

  async function submitPasswordResetRequest(event) {
    event.preventDefault();

    await run(async () => {
      if (!DATABASE_MODE) {
        throw new Error(tr("login.errors.passwordResetUnavailable"));
      }

      const email =
        passwordResetForm.elements.email.value.trim();

      if (!email) {
        throw new Error(tr("login.errors.enterEmail"));
      }

      await fetchJSON(
        PB_URL + USERS_PATH + "/request-password-reset",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ email })
        }
      );

      passwordResetForm.reset();
      passwordResetDialog.close();

      // Keep this deliberately generic to avoid revealing whether
      // an email address has an account.
      showToast(
        tr("login.status.resetEmailSent"),
        10000
      );

      setStatus(
        tr("login.status.checkEmailReset")
      );

      if (!auth && !loginDialog.open) {
        loginDialog.showModal();
      }
    });
  }

  async function submitPasswordResetConfirmation(event) {
    event.preventDefault();

    await run(async () => {
      const token = getPasswordResetToken();
      const password =
        passwordConfirmForm.elements.password.value;
      const passwordConfirm =
        passwordConfirmForm.elements.passwordConfirm.value;

      if (!token) {
        throw new Error(tr("login.errors.resetTokenMissing"));
      }

      if (!password || !passwordConfirm) {
        throw new Error(tr("login.errors.enterNewPassword"));
      }

      if (password !== passwordConfirm) {
        throw new Error(tr("login.errors.passwordsMismatch"));
      }

      await fetchJSON(
        PB_URL + USERS_PATH + "/confirm-password-reset",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            token,
            password,
            passwordConfirm
          })
        }
      );

      // PocketBase invalidates existing tokens after a successful reset.
      auth = null;

      passwordConfirmForm.reset();
      passwordConfirmDialog.close();
      removePasswordResetToken();

      setStatus(
        tr("login.status.passwordChanged")
      );

      showToast(
        tr("login.status.passwordChangedToast"),
        6000
      );

      updateUI();

      if (!loginDialog.open) {
        loginDialog.showModal();
      }
    });
  }

  // ==========================================================
  // Sign up
  // ==========================================================

  async function requestVerificationEmail(email) {
    await fetchJSON(
      PB_URL + USERS_PATH + "/request-verification",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      }
    );
  }

  async function submitSignUp(event) {
    event.preventDefault();

    await run(async () => {
      if (!SIGNUP_ENABLED || auth) {
        throw new Error(tr("login.errors.accountUnavailable"));
      }

      const username = signUpForm.elements.username.value.trim();
      const email = signUpForm.elements.email.value.trim();
      const password = signUpForm.elements.password.value;
      const passwordConfirm =
        signUpForm.elements.passwordConfirm.value;

      if (!username || !email || !password || !passwordConfirm) {
        throw new Error(tr("login.errors.completeFields"));
      }

      if (!/^\S(?:.*\S)?$/.test(username.trim())) {
        throw new Error(tr("login.errors.nameRule"));
      }

      if (password !== passwordConfirm) {
        throw new Error(tr("login.errors.passwordsMismatch"));
      }

      try {
        await fetchJSON(PB_URL + USERS_PATH + "/records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            email,
            password,
            passwordConfirm
          })
        });
      } catch (error) {
        // Surface PocketBase's field-level errors (e.g. duplicate username).
        if (error.status === 400 && error.details) {
          const fieldError =
            error.details.username?.message ||
            error.details.email?.message;

          if (fieldError) {
            throw new Error(fieldError);
          }
        }

        throw error;
      } finally {
        signUpForm.elements.password.value = "";
        signUpForm.elements.passwordConfirm.value = "";
      }

      signUpForm.reset();
      signUpDialog.close();

      // The account itself exists at this point; a failed
      // verification request must not imply that signup failed,
      // or the pupil might create the same account again.
      let verificationRequested = false;

      try {
        await requestVerificationEmail(email);
        verificationRequested = true;
      } catch (error) {
        console.error(
          "Account created, but verification request failed:",
          error
        );
      }

      loginForm.elements.identity.value = email;
      loginDialog.showModal();
      loginForm.elements.password.focus();

      const notice = verificationRequested
        ? tr("login.status.signupCreated")
        : tr("login.status.signupCreatedNoEmail");

      setStatus(notice);
      showToast(notice, 10000);
    });
  }

  async function submitResendVerification(event) {
    event.preventDefault();

    await run(async () => {
      if (!DATABASE_MODE) {
        throw new Error(tr("login.errors.verificationUnavailable"));
      }

      const email =
        resendVerificationForm.elements.email.value.trim();

      if (!email) {
        throw new Error(tr("login.errors.enterEmail"));
      }

      await requestVerificationEmail(email);

      resendVerificationForm.reset();
      resendVerificationDialog.close();

      // Keep this deliberately generic to avoid revealing whether
      // an account exists or is already verified.
      showToast(
        tr("login.status.verificationEmailSent"),
        10000
      );

      setStatus(tr("login.status.checkEmailVerification"));

      if (!auth && !loginDialog.open) {
        loginDialog.showModal();
      }
    });
  }

  // ==========================================================
  // Login/logout
  // ==========================================================

  async function submitLogin(event) {
    event.preventDefault();

    await run(async () => {
      const identity = loginForm.elements.identity.value.trim();
      const password = loginForm.elements.password.value;

      if (!identity || !password) {
        throw new Error(tr("login.errors.enterLogin"));
      }

      let result;

      try {
        result = await fetchJSON(
          PB_URL + USERS_PATH + "/auth-with-password",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ identity, password })
          }
        );
      } finally {
        loginForm.elements.password.value = "";
      }

      if (!result.token || !result.record?.id) {
        throw new Error(tr("login.errors.loginIncomplete"));
      }

      if (auth && auth.record.id !== result.record.id) {
        throw new Error(tr("login.errors.switchAccount"));
      }

      auth = result;

      // Reauthentication preserves the current in-memory history.
      if (currentRecord) {
        await saveCurrent();
        setStatus(tr("login.status.loggedIn"));
      } else {
        await restoreLatest();
      }

      // A quiz result submitted while logged out goes out now.
      if (pendingQuizSummary && ready && !awaitingReply) {
        const summary = pendingQuizSummary;
        pendingQuizSummary = null;
        window.sendUserMessage(summary);
      }

      loginDialog.close();
    });
  }

  async function logout() {
    if (!await mayLeaveConversation()) return;

    auth = null;
    currentRecord = null;
    ready = false;
    dirty = false;
    awaitingReply = false;
    pendingQuizSummary = null;
    messages = [];

    input.value = "";
    pastedInCurrentInput = false;
    clearAttachments();
    chatBox.replaceChildren();
    historySelect.replaceChildren();

    setStatus(tr("login.status.loggedOut"));
    updateUI();
  }

  // ==========================================================
  // API key and AI requests
  // ==========================================================

  window.setApiKey = function() {
    if (DATABASE_MODE) return;

    const key = prompt(tr("login.errors.enterKey"));

    if (key?.trim()) {
      localStorage.setItem("api_key", key.trim());
      showToast(tr("login.status.keySaved"));
    }
  };

  function getApiKey() {
    if (DATABASE_MODE) {
      return API_FIRST_PART.trim() || null;
    }

    const suffix = localStorage.getItem("api_key");

    if (!suffix) return null;

    const key = API_FIRST_PART + suffix;

    // Only normalize when a % is present; otherwise
    // behave exactly as before.
    if (key.includes("%")) {
      return key.replace(/%/g, "") || null;
    }

    return key.trim() || null;
  }

  function buildUserContent(text, attachments) {
    if (!attachments.length) return text;

    const textParts = text ? [text] : [];

    for (const attachment of attachments) {
      if (!attachment.isImage && attachment.textContent) {
        textParts.push(
          `\n\n--- File: ${attachment.name} ---\n` +
          attachment.textContent +
          `\n--- End of ${attachment.name} ---`
        );
      }
    }

    const result = [];

    if (textParts.length) {
      result.push({ type: "text", text: textParts.join("") });
    } else {
      result.push({ type: "text", text: "?" });
    }

    for (const attachment of attachments) {
      if (attachment.isImage && attachment.dataUrl) {
        result.push({
          type: "image_url",
          image_url: { url: attachment.dataUrl }
        });
      }
    }

    return result;
  }

  // ----------------------------------------------------------
  // Hidden copy-paste note
  // ----------------------------------------------------------
  //
  // When copyPasteAIAlert is enabled and the message being answered
  // was composed with a text paste, a short note is appended to that
  // user message *in the AI request only*. The stored message keeps
  // its original content, so the note is never rendered in the chat,
  // never saved to PocketBase, and never included in an export.
  //
  // The wording comes from copyPasteAIAlertText in the artifact
  // configuration; the constant below is the fallback.

  const DEFAULT_PASTE_AI_ALERT =
    "System Note: This message was copy-pasted. Gently let the user " +
    "know that there is no need to copy-paste their messages from " +
    "somewhere else. Their messages don't need to be perfect, since " +
    "this is a safe space where mistakes are not punished, but are " +
    "rather a means of further development. You are interested in " +
    "their genuine thoughts and opinions.";

  function pasteAIAlertEnabled() {
    return (
      typeof copyPasteAIAlert !== "undefined" &&
      copyPasteAIAlert === true
    );
  }

  function pasteAIAlertText() {
    if (
      typeof copyPasteAIAlertText === "string" &&
      copyPasteAIAlertText.trim()
    ) {
      return copyPasteAIAlertText.trim();
    }

    return DEFAULT_PASTE_AI_ALERT;
  }

  // Diagnostic marker: confirms which session script is running and how
  // the copy/paste and login-popup options resolved (visible in the
  // console and on window.AEA_TUTOR_LOGIN).
  window.AEA_TUTOR_LOGIN = {
    script: (document.currentScript && document.currentScript.src) || "(inline)",
    copyPasteAIAlert: pasteAIAlertEnabled(),
    copyPasteProtection:
      typeof copyPasteProtection !== "undefined" &&
      copyPasteProtection === true,
    loginPopupOnLoad: LOGIN_POPUP_ON_LOAD
  };

  console.info(
    "[AEA] Session script:",
    window.AEA_TUTOR_LOGIN.script,
    "| copyPasteAIAlert:",
    window.AEA_TUTOR_LOGIN.copyPasteAIAlert,
    "| copyPasteProtection:",
    window.AEA_TUTOR_LOGIN.copyPasteProtection,
    "| loginPopupOnLoad:",
    window.AEA_TUTOR_LOGIN.loginPopupOnLoad
  );

  // Returns a copy of the message content with the note attached.
  // The original content object is never modified.
  function withPasteAIAlert(content) {
    const note = pasteAIAlertText();

    if (typeof content === "string") {
      return content + "\n\n" + note;
    }

    if (!Array.isArray(content)) return content;

    const parts = content.map(part => {
      if (part?.type === "image_url") {
        return {
          type: "image_url",
          image_url: { ...part.image_url }
        };
      }

      return {
        type: "text",
        text: String(part?.text ?? "")
      };
    });

    const textPart = parts.find(part => part.type === "text");

    if (textPart) {
      textPart.text += "\n\n" + note;
    } else {
      parts.push({ type: "text", text: note });
    }

    return parts;
  }

  function collectApiMessages() {
    const history = messages.filter(message =>
      !message.deleted &&
      ["user", "assistant"].includes(message.role)
    );

    const lastMessage = history.at(-1);

    // The note belongs to the message that is being answered right
    // now; earlier pasted messages must not collect notes again on
    // every subsequent turn.
    const alertOnLastMessage =
      pasteAIAlertEnabled() &&
      lastMessage?.role === "user" &&
      lastMessage.pasted === true;

    return [
      // Always use the teacher's current prompt.
      // Imported system messages remain in the archive but
      // cannot replace this configuration.
      { role: "system", content: CONTENT_USER },

      ...history.map(message => ({
        role: message.role,
        content:
          alertOnLastMessage && message === lastMessage
            ? withPasteAIAlert(message.content)
            : message.content
      }))
    ];
  }

  async function fetchAIReply(key, onText) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);

    let reader;

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          messages: collectApiMessages(),
          stream: true
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const raw = await response.text();
        let detail = response.statusText || tr("login.errors.requestFailed");

        try {
          const data = JSON.parse(raw);
          detail = data.error?.message || data.message || detail;
        } catch {
          // Do not display arbitrary server HTML.
        }

        throw new Error(tr("login.errors.httpError", { status: response.status, detail }));
      }

      const contentType =
        response.headers.get("content-type") || "";

      // Compatibility fallback: some endpoints return ordinary JSON
      // even when streaming was requested.
      if (contentType.includes("application/json")) {
        const data = await response.json();

        if (data.error) {
          throw new Error(
            data.error.message || tr("login.errors.aiRequestFailed")
          );
        }

        const reply = data.choices?.[0]?.message?.content;

        if (typeof reply !== "string" || !reply.trim()) {
          throw new Error(tr("login.errors.aiNoText"));
        }

        onText(reply);
        return reply;
      }

      if (!contentType.includes("text/event-stream")) {
        throw new Error(tr("login.errors.unsupportedStream"));
      }

      if (!response.body) {
        throw new Error(tr("login.errors.aiNoBody"));
      }

      reader = response.body.getReader();

      const decoder = new TextDecoder();
      let buffer = "";
      let dataLines = [];
      let reply = "";
      let completed = false;

      function processEvent() {
        if (!dataLines.length) return;

        const payload = dataLines.join("\n");
        dataLines = [];

        if (payload.trim() === "[DONE]") {
          completed = true;
          return;
        }

        let event;

        try {
          event = JSON.parse(payload);
        } catch {
          throw new Error(tr("login.errors.aiInvalidStream"));
        }

        if (event.error) {
          throw new Error(
            event.error.message || tr("login.errors.aiStreamFailed")
          );
        }

        const choice = event.choices?.find(
          item => item.index === 0
        );

        const delta = choice?.delta?.content;

        if (typeof delta === "string" && delta) {
          reply += delta;
          onText(reply);
        }
      }

      function processLines() {
        let newline;

        while (
          !completed &&
          (newline = buffer.indexOf("\n")) !== -1
        ) {
          let line = buffer.slice(0, newline);
          buffer = buffer.slice(newline + 1);

          // Support both LF and CRLF line endings.
          if (line.endsWith("\r")) {
            line = line.slice(0, -1);
          }

          if (line === "") {
            processEvent();
          } else if (line.startsWith("data:")) {
            let value = line.slice(5);

            if (value.startsWith(" ")) {
              value = value.slice(1);
            }

            dataLines.push(value);
          }

          // Ignore SSE comments and other fields.
        }
      }

      while (!completed) {
        const { value, done } = await reader.read();

        if (done) {
          buffer += decoder.decode();
          buffer += "\n\n";
          processLines();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        processLines();
      }

      // Do not silently save a connection-truncated reply as complete.
      if (!completed) {
        throw new Error(tr("login.errors.aiStreamEnded"));
      }

      if (!reply.trim()) {
        throw new Error(tr("login.errors.aiNoText"));
      }

      return reply;
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error(tr("login.errors.aiTimeout"));
      }

      throw error;
    } finally {
      clearTimeout(timer);

      if (reader) {
        try {
          await reader.cancel();
        } catch {
          // The connection may already be closed.
        }

        reader.releaseLock();
      }
    }
  }

  window.sendUserMessage = async function(text) {
    if (typeof text !== "string" || !text.trim()) return;

    pendingQuizSummary = text;

    // The credential check happens inside sendMessage; if it fails
    // the summary stays queued and goes out with the next send.
    await window.sendMessage();
  };

  window.sendMessage = async function() {
    if (!usable()) return;

    await run(async () => {
      const key = getApiKey();

      if (!key) {
        // A queued quiz summary stays pending; it goes out with the
        // next successful send once a key is configured.
        throw new Error(
          DATABASE_MODE
            ? tr("login.errors.credentialMissing")
            : tr("login.errors.insertKey")
        );
      }

      if (!awaitingReply) {
        // Quiz results are delivered through this path as programmatic
        // sends; the tutor treats them like any typed message.
        const quizSummary = pendingQuizSummary;
        pendingQuizSummary = null;

        const text = (quizSummary ?? input.value).trim();

        if (attachedFiles.some(file => file.processing)) {
          throw new Error(tr("login.errors.filesProcessing"));
        }

        if (!text && !attachedFiles.length) return;

        const attachments = [...attachedFiles];
        const timestamp = nowISO();
        const content = buildUserContent(text, attachments);

        // Plain observation flag, not an integrity token: records that
        // a text paste occurred while this message was composed. The
        // flag stays in the saved history, but the AI-only note is
        // attached at request time (see withPasteAIAlert). Quiz
        // summaries are generated by the app, not pasted, so they
        // never carry the flag.
        const wasPasted =
          quizSummary === null && pastedInCurrentInput;

        messages.push({
          id: makeId(),
          role: "user",
          content,
          displayText: text,
          fileNames: attachments.map(file => ({
            name: file.name,
            isImage: file.isImage
          })),
          timestamp,
          pasted: wasPasted
        });

        awaitingReply = true;
        pastedInCurrentInput = false;

        input.value = "";
        input.style.height = "auto";
        clearAttachments();

        markDirty();
        renderConversation();
      }

      // Save the user's message before making the AI request.
      // If this fails, the next send retries without adding it again.
      await saveCurrent();

      currentTypingEl = addProcessingMessage();
      setStatus(tr("login.status.waitingForAi"));

      // Smoothed streaming preview. The API often delivers the reply in
      // large chunks (or all at once, via the JSON fallback), which made
      // the whole message pop into the chat. The text is therefore
      // queued and revealed by a small pump at a readable pace, draining
      // any big backlog within a few seconds.
      let previewTextEl = null;
      let previewTarget = "";
      let previewShown = 0;
      let previewPump = null;

      const PREVIEW_TICK_MS = 16;
      const PREVIEW_MIN_CHUNK = 2;
      // ~500 ticks ≈ 7 s: the cap after which a large backlog is
      // revealed faster so the preview always catches up quickly.
      const PREVIEW_BACKLOG_TICKS = 500;

      // ```quiz and ```tools blocks are replaced by interactive
      // widgets (quiz cards / buttons) as soon as the reply completes,
      // and their raw JSON is hidden from the preview. When the
      // reveal reaches such a block, jump over its content at once so
      // the widget renders as early as possible instead of the pump
      // slowly typing hidden JSON characters.
      const skipFencedWidgets = () => {
        const openRe = /```(?:quiz|tools?)/gi;
        let match;

        while ((match = openRe.exec(previewTarget)) !== null) {
          const start = match.index;

          // Prose before the block: let the normal reveal type it.
          if (previewShown < start) return;

          // The opener line has not fully arrived yet.
          const openerEnd = previewTarget.indexOf("\n", start);
          if (openerEnd === -1) return;

          const close = previewTarget.indexOf("```", openerEnd + 1);
          const blockEnd =
            close === -1 ? previewTarget.length : close + 3;

          if (blockEnd <= previewShown) continue; // already revealed

          // Jump the reveal past the whole block (or past everything
          // received so far while the block is still streaming).
          previewShown = Math.max(previewShown, blockEnd);
          return;
        }
      };

      const pumpPreview = () => {
        if (previewPump) return;

        previewPump = (async () => {
          while (
            previewTextEl &&
            previewTextEl.isConnected &&
            previewShown < previewTarget.length
          ) {
            skipFencedWidgets();

            const backlog = previewTarget.length - previewShown;
            const chunk = Math.max(
              PREVIEW_MIN_CHUNK,
              Math.ceil(backlog / PREVIEW_BACKLOG_TICKS)
            );

            previewShown += chunk;

            // Never split a surrogate pair (emoji) in half.
            if (
              previewShown < previewTarget.length &&
              previewTarget.charCodeAt(previewShown - 1) >= 0xd800 &&
              previewTarget.charCodeAt(previewShown - 1) <= 0xdbff
            ) {
              previewShown++;
            }

            previewTextEl.textContent = previewTarget.slice(0, previewShown);

            const nearBottom =
              chatBox.scrollHeight -
              chatBox.scrollTop -
              chatBox.clientHeight < 100;

            if (nearBottom) {
              chatBox.scrollTop = chatBox.scrollHeight;
            }

            await new Promise(resolve =>
              setTimeout(resolve, PREVIEW_TICK_MS)
            );
          }

          previewPump = null;
        })();
      };

      try {
        const reply = await fetchAIReply(key, partialText => {
          if (!previewTextEl) {
            // Replace the waiting indicator with a temporary
            // assistant message when the first text arrives.
            currentTypingEl?.remove();

            currentTypingEl = addMessage(
              "",
              "bot",
              [],
              nowISO()
            );

            previewTextEl = document.createElement("div");
            previewTextEl.style.whiteSpace = "pre-wrap";
            previewTextEl.style.overflowWrap = "anywhere";

            currentTypingEl.appendChild(previewTextEl);

            const cursor = document.createElement("span");
            cursor.className = "stream-cursor";
            currentTypingEl.appendChild(cursor);

            setStatus(tr("login.status.aiReplying"));
          }

          // Queue the partial output; the pump above reveals it
          // gradually instead of popping each chunk in at once.
          previewTarget = partialText;
          pumpPreview();
        });

        // Let the smoothed preview finish catching up with the full
        // reply so the formatted render below never pops in the rest.
        if (previewPump) {
          await previewPump;
        }

        // Only add the assistant message to saved history after
        // the stream completes successfully.
        messages.push({
          id: makeId(),
          role: "assistant",
          content: reply,
          timestamp: nowISO()
        });

        // Render interactive quizzes in the live reply element before
        // the conversation is re-rendered from saved history.
        if (currentTypingEl) {
          currentTypingEl.innerHTML = renderMarkdown(reply);
          renderQuizzes(currentTypingEl);
        }

        awaitingReply = false;
        markDirty();

        await saveCurrent();
      } finally {
        currentTypingEl?.remove();
        currentTypingEl = null;
        renderConversation();
      }

      // If a quiz summary arrived while a reply was pending, send it
      // on immediately so the tutor answers it without another click.
      if (pendingQuizSummary && !awaitingReply) {
        const summary = pendingQuizSummary;
        pendingQuizSummary = null;
        await window.sendUserMessage(summary);
      }
    });

    // run() has finished and updated the UI.
    if (ready && !input.disabled) {
      input.focus({ preventScroll: true });
    }
  };

  // ==========================================================
  // Import/export
  // ==========================================================

  function exportConversation() {
    if (!allowExport || !ready || isProcessing) return;

    const blob = new Blob(
      [JSON.stringify(collectChat(), null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    const safeOrigin = CHAT_ORIGIN.replace(/[^a-z0-9_-]/gi, "_");

    anchor.href = url;
    anchor.download =
      `${safeOrigin}_${numberLabel(currentRecord?.number ?? 0)}_` +
      `${nowISO().replace(/[:.]/g, "-")}.json`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    // Exporting does not resolve a failed database save.
    if (!DATABASE_MODE) dirty = false;

    showToast(tr("login.status.downloadStarted"));
    updateUI();
  }

  async function importConversation(file) {
    if (!allowImport || !ready) return;

    if (file.size > MAX_CHAT_BYTES) {
      throw new Error(tr("login.errors.importTooLarge"));
    }

    const parsed = JSON.parse(await file.text());
    const document = validateConversation(parsed);

    if (!await mayLeaveConversation()) return;

    // In database mode this creates a new record and saves it
    // before replacing the currently displayed thread.
    await startConversation(document);

    showToast(tr("login.status.imported"));
  }

  
  // ==========================================================
  // Operation lock and UI state
  // ==========================================================

  async function run(operation) {
    if (isProcessing || attachmentJobsActive()) return;

    isProcessing = true;
    updateUI();

    try {
      await operation();
    } catch (error) {
      console.error(error);

      const suffix = DATABASE_MODE && dirty
        ? tr("login.status.errorSuffixDb")
        : awaitingReply
          ? tr("login.status.errorSuffixRetry")
          : "";

      setStatus(`⚠ ${error.message}${suffix}`);
      showToast(error.message, 6000);
    } finally {
      isProcessing = false;
      updateUI();
    }
  }

  function updateUI() {
    // Mirror the authoritative session state for aea_tutor_app.js, which
    // owns the attachment/drawing guards (see tutorAppState there).
    // This must run even before buildUI() creates the toolbar.
    if (window.tutorAppState) {
      window.tutorAppState.ready = ready;
      window.tutorAppState.isProcessing = isProcessing;
      window.tutorAppState.awaitingReply = awaitingReply;
    }

    if (!tools) return;

    const busy = isProcessing || attachmentJobsActive() > 0;
    const locked = !ready || busy;

    sendBtn.disabled = locked;
    sendBtn.textContent = awaitingReply ? "↻" : "➤";
    sendBtn.title = awaitingReply
      ? tr("login.ui.retryRequest")
      : tr("login.ui.sendMessage");

    input.disabled = locked || awaitingReply;

    attachBtn.hidden = !allowAttachments;
    attachBtn.disabled = locked || awaitingReply;

    // Image-only button: a restricted alternative to attachments. It
    // is independent of allowAttachments, so it can stay visible when
    // general file uploads are disabled and enforce image-only uploads.
    imageBtn.hidden = !allowImages;
    imageBtn.disabled = locked || awaitingReply;

    drawBtn.hidden = !allowDrawing;
    drawBtn.disabled = locked || awaitingReply;

    document.getElementById("apiBtn").hidden = DATABASE_MODE;

    const exportBtn = document.getElementById("exportBtn");
    exportBtn.hidden = !allowExport;
    exportBtn.disabled = locked;

    const importBtn = document.getElementById("importBtn");
    importBtn.hidden = !allowImport;
    importBtn.disabled = locked;

    newChatBtn.hidden = !allowNewChat;
    newChatBtn.disabled = locked;

    // Anonymous mode: no login/logout; the button only appears as
    // "Reconnect" while the conversation is not open (for example
    // after a failed start, including from the start gate).
    loginBtn.hidden = !DATABASE_MODE || (ANON_MODE && ready);
    loginBtn.disabled = busy;
    loginBtn.textContent = ANON_MODE
      ? tr("login.ui.reconnect")
      : (auth ? tr("login.ui.logOut") : tr("login.ui.logIn"));

    retrySaveBtn.hidden = !DATABASE_MODE || !dirty;
    retrySaveBtn.disabled = locked;

    const browse = DATABASE_MODE && showConversationBrowser;
    historySelect.hidden = !browse;
    olderHistoryBtn.hidden = !browse || historyPage >= historyPages;

    historySelect.disabled = locked;
    olderHistoryBtn.disabled = locked;

    loginForm.querySelector('button[type="submit"]').disabled = busy;

    if (signUpButton) {
      signUpButton.disabled = busy;
    }

    if (resendVerificationBtn) {
      resendVerificationBtn.disabled = busy;
    }

    if (signUpForm) {
      signUpForm.querySelectorAll("button, input").forEach(element => {
        element.disabled = busy;
      });
    }

    if (passwordResetForm) {
      passwordResetForm
        .querySelectorAll("button, input")
        .forEach(element => {
          element.disabled = busy;
        });
    }

    if (passwordConfirmForm) {
      passwordConfirmForm
        .querySelectorAll("button, input")
        .forEach(element => {
          element.disabled = busy;
        });
    }

    document.querySelectorAll(".tutor-delete").forEach(button => {
      button.disabled = locked;
    });

    document.querySelectorAll(".att-remove").forEach(button => {
      button.disabled = busy;
    });

    threadEl.textContent = currentRecord
      ? tr("login.ui.chatNumber", { number: numberLabel(currentRecord.number) })
      : "";

    document.querySelector(".upload-hint").hidden =
      !allowAttachments && !allowImages;
  }

  // ==========================================================
  // Create controls and initialize
  // ==========================================================

  function createButton(text, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", action);
    tools.appendChild(button);
    return button;
  }

  function buildUI() {
    const style = document.createElement("style");

    style.textContent = `
      [hidden] {
        display: none !important;
      }
      #toast {
        z-index: 2000; /* anything above the modal */
      }

      #tutorAnonGate {
        display: grid;
        justify-items: start;
        gap: 10px;
        margin: 24px 16px;
        padding: 18px 20px;
        background: #f8fafc;
        border: 1px solid #d6dbe4;
        border-radius: 12px;
        font-size: 13px;
        line-height: 1.5;
      }

      #tutorAnonGate p {
        margin: 0;
        color: #444;
      }

      #tutorAnonGate button {
        flex: initial;
        min-width: auto;
        max-width: none;
        height: auto;
        padding: 9px 16px;
        font-size: 13px;
      }

      #tutorTools {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        padding: 8px 12px;
        background: white;
        border-bottom: 1px solid #ddd;
        flex-shrink: 0;
      }

      #tutorTools button,
      #tutorLogin button,
      #tutorSignUp button,
      #tutorResendVerification button,
      #tutorPasswordReset button,
      #tutorPasswordConfirm button,
      .tutor-delete {
        flex: initial;
        min-width: auto;
        max-width: none;
        height: auto;
        padding: 7px 10px;
        font-size: 12px;
      }

      #tutorTools select {
        min-width: 0;
        max-width: 280px;
        padding: 7px;
        border: 1px solid #ccc;
        border-radius: 6px;
      }

      #tutorStatus {
        margin-left: auto;
        text-align: right;
        color: #555;
        font-size: 12px;
        overflow-wrap: anywhere;
      }

      #tutorThread {
        font-size: 13px;
        font-weight: 700;
      }

      .tutor-delete-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 8px;
      }

      .tutor-delete {
        flex: initial;
        margin-left: auto;
        padding: 1px 6px;
        font-size: 11px;
        font-style: italic;
        line-height: 1.2;
        background: none;
        border: none;
        border-radius: 4px;
        color: #999;
        cursor: pointer;
        box-shadow: none;
        transform: translateY(5px);
      }

      .tutor-delete:hover:not(:disabled) {
        background: #eee;
        color: #555;
      }

      @media (max-width: 600px) {
        .tutor-delete-row { margin-top: 6px; }
        .tutor-delete { padding: 3px 8px; }
      }

      #tutorLogin,
      #tutorSignUp,
      #tutorResendVerification,
      #tutorPasswordReset,
      #tutorPasswordConfirm {
        width: min(92vw, 380px);
        border: none;
        border-radius: 12px;
        padding: 22px;
      }

      #tutorLogin::backdrop,
      #tutorSignUp::backdrop,
      #tutorResendVerification::backdrop,
      #tutorPasswordReset::backdrop,
      #tutorPasswordConfirm::backdrop {
        background: rgba(0, 0, 0, 0.03);
      }

      #tutorLogin form,
      #tutorSignUp form,
      #tutorResendVerification form,
      #tutorPasswordReset form,
      #tutorPasswordConfirm form {
        display: grid;
        gap: 12px;
      }

      #tutorLogin label,
      #tutorSignUp label,
      #tutorResendVerification label,
      #tutorPasswordReset label,
      #tutorPasswordConfirm label {
        display: grid;
        gap: 5px;
      }

      #tutorLogin input,
      #tutorSignUp input,
      #tutorResendVerification input,
      #tutorPasswordReset input,
      #tutorPasswordConfirm input {
        box-sizing: border-box;
        width: 100%;
        padding: 10px;
        border: 1px solid #bbb;
        border-radius: 6px;
        font: inherit;
        font-size: 16px;
      }
    `;

    document.head.appendChild(style);

    tools = document.createElement("div");
    tools.id = "tutorTools";
    document.getElementById("pageHeader").after(tools);

    threadEl = document.createElement("span");
    threadEl.id = "tutorThread";
    tools.appendChild(threadEl);

    newChatBtn = createButton(tr("login.ui.newChat"), () => {
      run(async () => {
        if (!allowNewChat || !ready) return;
        if (!await mayLeaveConversation()) return;
        await startConversation(freshConversation());
      });
    });

    historySelect = document.createElement("select");
    historySelect.setAttribute("aria-label", tr("login.ui.savedConversations"));
    historySelect.addEventListener("change", () => {
      if (historySelect.value) {
        run(openSelectedHistory);
      }
    });
    tools.appendChild(historySelect);

    olderHistoryBtn = createButton(tr("login.ui.loadOlder"), () => {
      run(async () => {
        historyPage++;

        try {
          await refreshHistory(true);
        } catch (error) {
          historyPage--;
          throw error;
        }
      });
    });

    loginBtn = createButton(tr("login.ui.logIn"), () => {
      if (ANON_MODE) {
        // Manual "Reconnect" after a failure; also usable while the
        // start gate is shown.
        hideAnonGate();
        void run(connectAnon);
      } else if (auth) {
        run(logout);
      } else {
        loginDialog.showModal();
      }
    });
    retrySaveBtn = createButton(tr("login.ui.retrySave"), () => run(saveCurrent));

    statusEl = document.createElement("div");
    statusEl.id = "tutorStatus";
    statusEl.setAttribute("role", "status");
    statusEl.setAttribute("aria-live", "polite");
    tools.appendChild(statusEl);

    loginDialog = document.createElement("dialog");
    loginDialog.id = "tutorLogin";

    // Static markup only; pupil-provided values are never interpolated.
    loginDialog.innerHTML = `
      <form>
        <strong>${tr("login.ui.loginTitle")}</strong>

        <label>
          ${tr("login.ui.email")}
          <input name="identity" autocomplete="username" required>
        </label>

        <label>
          ${tr("login.ui.password")}
          <input
            name="password"
            type="password"
            autocomplete="current-password"
            required
          >
        </label>

        <button type="submit">${tr("login.ui.logIn")}</button>
        <button type="button" data-forgot>${tr("login.ui.resetPassword")}</button>
        <button type="button" data-close>${tr("login.ui.cancel")}</button>
      </form>
    `;

    document.body.appendChild(loginDialog);

    loginForm = loginDialog.querySelector("form");
    loginForm.addEventListener("submit", submitLogin);

    loginDialog.querySelector("[data-close]")
      .addEventListener("click", () => loginDialog.close());

    loginDialog.addEventListener("close", () => {
      loginForm.elements.password.value = "";
    });

    loginDialog.querySelector("[data-forgot]")
      .addEventListener("click", () => {
        const identity =
          loginForm.elements.identity.value.trim();

        // If the login identity already looks like an email address,
        // copy it into the reset form.
        if (identity.includes("@")) {
          passwordResetForm.elements.email.value = identity;
        }

        loginDialog.close();
        passwordResetDialog.showModal();

        passwordResetForm.elements.email.focus();
      });

    // ----------------------------------------------------------
    // Sign up dialog (only when self-registration is enabled)
    // ----------------------------------------------------------

    if (SIGNUP_ENABLED) {
      signUpButton = document.createElement("button");
      signUpButton.type = "button";
      signUpButton.textContent = tr("login.ui.createAccount");

      loginDialog.querySelector("[data-forgot]").before(signUpButton);

      signUpDialog = document.createElement("dialog");
      signUpDialog.id = "tutorSignUp";

      signUpDialog.innerHTML = `
        <form>
          <strong style="font-size:1.2em;">${tr("login.ui.createAccount")}</strong>

          <label>
            ${tr("login.ui.username")}
            <input
              name="username"
              autocomplete="name"
              required
              maxlength="50"
              title="${tr("login.ui.usernameTitle")}"
            >
          </label>

          <label>
            ${tr("login.ui.email")}
            <input
              name="email"
              type="email"
              autocomplete="email"
              required
            >
          </label>

          <label>
            ${tr("login.ui.password")}
            <input
              name="password"
              type="password"
              autocomplete="new-password"
              required
            >
          </label>

          <label>
            ${tr("login.ui.confirmPassword")}
            <input
              name="passwordConfirm"
              type="password"
              autocomplete="new-password"
              required
            >
          </label>

          <button type="submit">${tr("login.ui.createAccount")}</button>
          <button type="button" data-cancel>${tr("login.ui.backToLogin")}</button>

          <p>
            ${tr("login.ui.signupNoticeHtml")}
          </p>

        </form>
      `;

      document.body.appendChild(signUpDialog);

      signUpForm = signUpDialog.querySelector("form");
      signUpForm.addEventListener("submit", submitSignUp);

      signUpButton.addEventListener("click", () => {
        const identity = loginForm.elements.identity.value.trim();

        if (identity.includes("@")) {
          signUpForm.elements.email.value = identity;
        }

        loginDialog.close();
        signUpDialog.showModal();
        signUpForm.elements.username.focus();
      });

      signUpDialog.querySelector("[data-cancel]")
        .addEventListener("click", () => {
          signUpForm.reset();
          signUpDialog.close();
          loginDialog.showModal();
        });

      signUpDialog.addEventListener("close", () => {
        signUpForm.elements.password.value = "";
        signUpForm.elements.passwordConfirm.value = "";
      });
    }

    // ----------------------------------------------------------
    // Resend verification email dialog (also for accounts created
    // while signup was enabled, even if signup is now disabled)
    // ----------------------------------------------------------

    if (DATABASE_MODE) {
      resendVerificationBtn = document.createElement("button");
      resendVerificationBtn.type = "button";
      resendVerificationBtn.textContent =
        tr("login.ui.resendVerification");

      if (signUpButton) {
        signUpButton.after(resendVerificationBtn);
      } else {
        loginDialog.querySelector("[data-forgot]")
          .before(resendVerificationBtn);
      }

      resendVerificationBtn.addEventListener("click", () => {
        const identity =
          loginForm.elements.identity.value.trim();

        // If the login identity already looks like an email address,
        // copy it into the resend form.
        if (identity.includes("@")) {
          resendVerificationForm.elements.email.value = identity;
        }

        loginDialog.close();
        resendVerificationDialog.showModal();

        resendVerificationForm.elements.email.focus();
      });

      resendVerificationDialog = document.createElement("dialog");
      resendVerificationDialog.id = "tutorResendVerification";

      resendVerificationDialog.innerHTML = `
        <form>
          <strong>${tr("login.ui.resendVerification")}</strong>

          <p>
            ${tr("login.ui.resendIntro")}
          </p>

          <label>
            ${tr("login.ui.email")}
            <input
              name="email"
              type="email"
              autocomplete="email"
              required
            >
          </label>

          <button type="submit">${tr("login.ui.sendVerification")}</button>
          <button type="button" data-close>${tr("login.ui.cancel")}</button>
        </form>
      `;

      document.body.appendChild(resendVerificationDialog);

      resendVerificationForm =
        resendVerificationDialog.querySelector("form");

      resendVerificationForm.addEventListener(
        "submit",
        submitResendVerification
      );

      resendVerificationDialog
        .querySelector("[data-close]")
        .addEventListener("click", () => {
          resendVerificationDialog.close();

          if (!auth && !loginDialog.open) {
            loginDialog.showModal();
          }
        });
    }

    // ----------------------------------------------------------
    // Request password reset dialog
    // ----------------------------------------------------------

    passwordResetDialog = document.createElement("dialog");
    passwordResetDialog.id = "tutorPasswordReset";

    passwordResetDialog.innerHTML = `
      <form>
        <strong>${tr("login.ui.resetTitle")}</strong>

        <p>
          ${tr("login.ui.resetIntro")}
        </p>

        <label>
          ${tr("login.ui.email")}
          <input
            name="email"
            type="email"
            autocomplete="email"
            required
          >
        </label>

        <button type="submit">${tr("login.ui.sendReset")}</button>
        <button type="button" data-close>${tr("login.ui.cancel")}</button>
      </form>
    `;

    document.body.appendChild(passwordResetDialog);

    passwordResetForm =
      passwordResetDialog.querySelector("form");

    passwordResetForm.addEventListener(
      "submit",
      submitPasswordResetRequest
    );

    passwordResetDialog
      .querySelector("[data-close]")
      .addEventListener("click", () => {
        passwordResetDialog.close();

        if (!auth && !loginDialog.open) {
          loginDialog.showModal();
        }
      });

    // ----------------------------------------------------------
    // Confirm password reset dialog
    // ----------------------------------------------------------

    passwordConfirmDialog = document.createElement("dialog");
    passwordConfirmDialog.id = "tutorPasswordConfirm";

    passwordConfirmDialog.innerHTML = `
      <form>
        <strong>${tr("login.ui.chooseNewPassword")}</strong>

        <p>
          ${tr("login.ui.newPasswordIntro")}
        </p>

        <label>
          ${tr("login.ui.newPassword")}
          <input
            name="password"
            type="password"
            autocomplete="new-password"
            required
          >
        </label>

        <label>
          ${tr("login.ui.confirmNewPassword")}
          <input
            name="passwordConfirm"
            type="password"
            autocomplete="new-password"
            required
          >
        </label>

        <button type="submit">${tr("login.ui.changePassword")}</button>
        <button type="button" data-cancel>${tr("login.ui.cancel")}</button>
      </form>
    `;

    document.body.appendChild(passwordConfirmDialog);

    passwordConfirmForm =
      passwordConfirmDialog.querySelector("form");

    passwordConfirmForm.addEventListener(
      "submit",
      submitPasswordResetConfirmation
    );

    passwordConfirmDialog
      .querySelector("[data-cancel]")
      .addEventListener("click", () => {
        passwordConfirmForm.reset();
        passwordConfirmDialog.close();
        removePasswordResetToken();

        if (!auth && !loginDialog.open) {
          loginDialog.showModal();
        }
      });

    passwordConfirmDialog.addEventListener("close", () => {
      passwordConfirmForm.elements.password.value = "";
      passwordConfirmForm.elements.passwordConfirm.value = "";
    });

    importInput = document.createElement("input");
    importInput.type = "file";
    importInput.accept = ".json,application/json";
    document.body.appendChild(importInput);

    importInput.addEventListener("change", () => {
      const file = importInput.files[0];
      importInput.value = "";

      if (file) run(() => importConversation(file));
    });

    document.getElementById("exportBtn")
      .addEventListener("click", exportConversation);

    document.getElementById("importBtn")
      .addEventListener("click", () => {
        if (allowImport && usable()) importInput.click();
      });
  }

  window.addEventListener("DOMContentLoaded", async () => {
    buildUI();
    initDrawCanvas();
    updateUI();

    if (!window.isSecureContext || !crypto.subtle || !crypto.randomUUID) {
      setStatus(tr("login.errors.secureContext"));
      return;
    }

    if (!window.DOMPurify) {
      setStatus(tr("login.errors.sanitizerMissing"));
      return;
    }

    if (DATABASE_MODE) {
      if (FIRST_MESSAGE) {
        addMessage(FIRST_MESSAGE, "bot", null, nowISO());
      }

      if (ANON_MODE) {
        if (FRESH_ANON || !loadAnonCredentials()) {
          // New (or non-persistent) visitor: show the consent gate.
          // The account and records are created only after "Start".
          showAnonGate();
        } else {
          // Returning device: restore the previous chat immediately.
          await run(connectAnon);
        }
      } else if (getPasswordResetToken()) {
        setStatus(tr("login.status.chooseNewPassword"));
        passwordConfirmDialog.showModal();

        passwordConfirmForm.elements.password.focus();
      } else {
        setStatus(tr("login.status.logInToRestore"));

        if (LOGIN_POPUP_ON_LOAD) {
          loginDialog.showModal();
        }
      }
    } else {
      await run(() => startConversation(freshConversation()));
    }
  });
})();