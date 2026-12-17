/*
 * AEA i18n — all user-interface strings for the artifact wrapper, chat app and
 * session layer.
 *
 * Language selection: define `ARTIFACT_LANGUAGE` in the artifact's
 * configuration block (ISO 639-1; e.g. "en", "sk"). If it is missing or
 * unknown, English is used.
 *
 * The dictionaries expose flat `ui.*` keys (compatible with ARTIFACT_UI_TEXT),
 * and nested `chat.*` / `login.*` keys used by the chat scripts. Use
 * AEA_I18N.t(key, { placeholders }) to translate; `plural(key, count)` selects
 * one/few/many when the entry is an object.
 */
(function () {
  "use strict";

  const EN = {
    ui: {
      hideMaterial: "Hide study material (chat full width)",
      showChat: "Show chat",
      chatFab: "🤖",
      hideChat: "Hide chat (material full width)",
      showMaterial: "Show study material",
      widthCycle: "Change chat width",
      clearMarks: "Remove highlights and tutor notes (your own notes stay)",
      resize: "Drag to resize, double-click to reset",
      notFound: "This passage could not be found in the material.",
      notReady: "The study material is not loaded yet.",
      hl: "Highlight",
      hlOff: "click again to remove",
      focus: "Show in text",
      hlFocus: "Highlight & show",
      annotate: "Show note",
      annotateOff: "click again to remove note",
      colors: "Highlight colour",
      color: "Colour",
      colorNames: { yellow: "yellow", green: "green", blue: "blue", pink: "pink", orange: "orange" },
      tutorNote: "Tutor's note",
      myNote: "My note",
      newNote: "New note",
      note: "Note",
      ask: "Ask",
      askTitle: "Ask the tutor about this passage",
      addNoteTitle: "Attach your own note to the selected text",
      edit: "Edit",
      del: "Delete",
      save: "Save",
      cancel: "Cancel",
      close: "Close",
      notePlaceholder: "Write your note…",
      askPrefix: "About this passage: ",
      toolsError: "⚠️ Interactive buttons could not be rendered.",
      preparing: "⏳ Preparing interactive buttons…",
      quizPreparing: "⏳ Preparing quiz…",
      imageCard: "Annotated image",
      imageAnnotationsTitle: "Annotations",
      imageAnnotationsDialog: "Annotated image preview",
      imageCardHint: "Click to open the annotated preview",
      imageAnnotationsCount: { one: "annotation", other: "annotations" },
      imageAnnotationsShown: "shown",
      imageMissing: "This image is no longer available in the conversation.",
      imageAnnotationsEmpty: "This preview has no usable annotations.",
      imageAnnotationsNone: "No annotations.",
      imageAnnotationsTemporary: "Moving, resizing, recolouring or hiding annotations is temporary and is not saved.",
      imageAnnotationsShowAll: "Show all",
      imageAnnotationsHideAll: "Hide all",
      imageAnnotationsZoomOut: "Zoom out",
      imageAnnotationsZoomIn: "Zoom in",
      imageAnnotationsFit: "Fit to window",
      imageAnnotationsColor: "Change colour",
      imageAnnotationsOpacity: "Opacity",
      imageAnnotationsCustomColor: "Custom colour",
      imageAnnotationsDone: "Done",
      imageAnnotationsCollapse: "Collapse the annotation list",
      imageAnnotationsExpand: "Expand the annotation list",
      imageAnnotationsHint: "Drag an overlay to move it · corner handles resize · Pan mode drags the image · + / − to zoom · Esc to close",
      figurePreview: "Image preview",
      figurePreviewHint: "Drag to pan · scroll or + / − to zoom · double-click to toggle · Esc to close",
      zoomReset: "Reset",
      imageAnnotationsPan: "Pan",
      imageAnnotationsPanOn: "Pan mode on: drag anywhere in the preview to move around the image.",
      imageAnnotationsPanOff: "Pan mode off.",
      imageAnnotationsExport: "Export PNG",
      imageAnnotationsExported: "Annotated image exported.",
      imageAnnotationsExportFailed: "The annotated image could not be exported (the image may be cross-origin).",
      imageAnnotationsNoteFallback: "Note",
      imageFallbackName: "Image",
      chatSettings: "Chat settings",
      skills: "Skills",
      skillImageAnnotations: "Image annotations",
      skillImageAnnotationsHint: "The tutor can attach an interactive annotated preview of an image you uploaded. You can show or hide each annotation, move it, resize it and change its colour in the preview.",
      skillImageAnnotationsOn: "Image annotations enabled.",
      skillImageAnnotationsOff: "Image annotations disabled.",
      nothing: "Nothing to display: no study material is embedded and no chat is configured.",
      chatLoadError: "The chat could not be loaded. Check your connection and reload the page.",
      frameLost: "The material navigated to a page that cannot be read."
    },
    chat: {
      ui: {
        sendMessage: "Send message",
        retryRequest: "Retry the unanswered request",
        attachFiles: "Attach files",
        attachImage: "Attach an image",
        draw: "Handwrite / Draw",
        setKey: "Set key",
        saveChat: "Save chat",
        importChat: "Import chat",
        messagePlaceholder: "Type a message...",
        dropFiles: "Drop files here",
        fullSize: "full size",
        drawBlack: "Black",
        drawRed: "Red",
        drawBlue: "Blue",
        drawGreen: "Green",
        eraser: "Eraser",
        clearCanvas: "Clear canvas",
        size: "Size:",
        cancel: "Cancel",
        attach: "Attach",
        send: "Send",
        assistantTyping: "Assistant is typing",
        studyMaterial: "Study material",
        chat: "Chat",
        switchView: "Switch view"
      },
      attachments: {
        tooLarge: "⚠️ \"{name}\" is too large (max 20 MB).",
        noText: "⚠️ No text found in \"{name}\".",
        extracted: "✅ Extracted from \"{name}\" ({size} KB text).",
        failed: "❌ Failed: \"{name}\": {message}",
        attachFailed: "Attachment failed: {message}",
        imagesOnly: "⚠️ Only images can be attached here.",
        notImage: "⚠️ \"{name}\" is not an image. Only images can be attached here.",
        imagePasted: "📋 Image pasted.",
        noTextExtracted: "(No text content extracted)",
        textExtractFailed: "(Failed to extract text)",
        drawingAttached: "✏️ Drawing attached."
      },
      extract: {
        noWordDocument: "No word/document.xml found",
        noWordBody: "No w:body found",
        noContentXml: "No content.xml found",
        pdfjsMissing: "PDF.js library failed to load.",
        unsupportedFormat: "Unsupported format: .{ext}"
      },
      quiz: {
        previous: "Previous",
        next: "Next",
        finish: "Finish quiz",
        chooseBeforeContinue: "Choose an answer before continuing.",
        chooseBeforeFinish: "Choose an answer before finishing.",
        progress: "Question {current} of {total}",
        complete: "Quiz complete",
        score: "You got {correct} out of {total} correct.",
        correct: "Correct.",
        correctAnswer: "Correct answer: {answer}",
        tryAgain: "Try again",
        submit: "Submit results to chat",
        submitted: "Results submitted",
        renderFailed: "⚠️ Quiz could not be rendered.",
        renderError: "⚠️ Quiz could not be rendered: {error}",
        errorInvalidJson: "its data was invalid JSON ({message}).",
        errorNoQuestions: "it has no questions array.",
        errorTooManyQuestions: "it contains more than 30 questions.",
        errorTooFewOptions: "question {number} has fewer than two options.",
        errorTooManyOptions: "question {number} has more than eight options.",
        errorInvalidAnswer: "question {number} has an invalid answer index.",
        summaryTitle: "Quiz result — \"{title}\": {correct}/{total} correct ({percent}%).",
        summaryMissed: "Question {number}: \"{question}\" I chose \"{chosen}\"; the correct answer was \"{answer}\".",
        summaryReview: "Please briefly help me review what I missed.",
        summaryPerfect: "I answered everything correctly.",
        summaryNoAnswer: "no answer",
        summaryUntitled: "Untitled quiz",
        moreMissed: "(+{count} more missed)"
      }
    },
    login: {
      ui: {
        newChat: "＋ New chat",
        loadOlder: "Load older",
        logIn: "Log in",
        logOut: "Log out",
        reconnect: "Reconnect",
        retrySave: "Retry save",
        savedConversations: "Saved conversations",
        chooseConversation: "Choose a saved conversation",
        chatNumber: "Chat {number}",
        unknownDate: "Unknown date",
        attachment: "Attachment",
        sendMessage: "Send message",
        retryRequest: "Retry the unanswered request",
        delete: "Delete",
        confirmDelete: "Delete this message from the visible conversation?",
        loginTitle: "Login",
        email: "Email address",
        password: "Password",
        resetPassword: "Reset password",
        cancel: "Cancel",
        createAccount: "Create account",
        username: "Full name or User name",
        usernameTitle: "2-50 characters, starting with a letter. Spaces, apostrophes, hyphens, and periods are allowed.",
        confirmPassword: "Confirm password",
        backToLogin: "Back to login",
        resendVerification: "Resend verification email",
        resendIntro: "Enter the email address of your account. We will send you a new verification link.",
        sendVerification: "Send verification link",
        resetTitle: "Reset password",
        resetIntro: "Enter the email address associated with your account. We will send you a password reset link.",
        sendReset: "Send reset link",
        chooseNewPassword: "Choose a new password",
        newPasswordIntro: "Enter the new password that you want to use for your account.",
        newPassword: "New password",
        confirmNewPassword: "Confirm new password",
        changePassword: "Change password",
        signupNoticeHtml: "Shortly after signing up, you'll receive a verification link by email.<br><br><strong style=\"color:#c0392b; font-size:1em;\">⚠️ IMPORTANT: You must open that link and verify your address before your first login.</strong><br><br>If you don't see the email, check your spam folder or contact the admin.<br><br><strong>Please use the same email address for the entire course.</strong> All your activity and results are tied to it, so don't create multiple accounts.<br><br><i style=\"font-size: 0.8rem; line-height: 1.4; color: #6b7280;\">Your name and email are used only for account identification. They're never published or shared, and are deleted after the course ends or upon request.</i>",
        anonVisit: "This chat saves anonymized data: your messages are stored under a random, nameless profile for this visit. No personal data that could identify you is collected.",
        anonDevice: "This chat saves anonymized data: your messages are stored under a random, nameless profile bound to this device. No personal data that could identify you is collected.",
        anonConsent: "By starting the chat you agree to this anonymized data collection.",
        startChat: "Start chat",
        startLoadChat: "Start / Load chat",
        secureContextRequired: "This application requires HTTPS or localhost. Please open it from a secure web server.",
        sanitizerMissing: "The HTML sanitizer did not load. Check the script connection and reload the page."
      },
      status: {
        savedAnonVisit: "✓ Saved (anonymous visit).",
        savedAnonDevice: "✓ Saved (anonymous profile on this device).",
        savedAccount: "✓ Saved to your account.",
        changesNotSaved: "Changes not yet saved.",
        notSavedStandalone: "Not saved to a database. Download a copy before leaving.",
        connecting: "Connecting…",
        connected: "✓ Connected.",
        startingChat: "Starting the chat…",
        startToBegin: "Start the chat to begin.",
        saving: "Saving…",
        creatingConversation: "Creating conversation…",
        standaloneMode: "Standalone mode — save using 💾.",
        restored: "✓ Conversation restored.",
        loadingLatest: "Loading your latest conversation…",
        checkEmailReset: "Check your email for a password reset link.",
        passwordChanged: "✓ Password changed. Log in with your new password.",
        passwordChangedToast: "✓ Your password has been changed.",
        checkEmailVerification: "Check your email for a verification link.",
        loggedIn: "✓ Logged in.",
        loggedOut: "Logged out. Log in to continue.",
        waitingForAi: "Waiting for the AI…",
        aiReplying: "AI is replying…",
        chooseNewPassword: "Choose a new password for your account.",
        logInToRestore: "Log in to restore your conversation.",
        keySaved: "✓ Key saved.",
        downloadStarted: "Conversation download started.",
        imported: "✓ Conversation imported.",
        resetEmailSent: "If an account exists for that email address, a password reset link has been sent. Check your inbox and spam folder.",
        verificationEmailSent: "If an account needs verification, a new verification link has been sent. Check your inbox and spam folder.",
        signupCreated: "Account created. Check your email for a verification link, then log in.",
        signupCreatedNoEmail: "Account created, but the verification email could not be requested. Check mail settings or use Resend verification email.",
        errorSuffixDb: " Changes remain in this tab; use Retry save.",
        errorSuffixRetry: " Use ↻ to retry the AI response."
      },
      history: {
        refreshFailed: "Conversation is open, but the history list could not refresh.",
        discardDraft: "The unsent text or attachments will be discarded. Continue?",
        discardStandalone: "This conversation has not been exported since its last change. Continue and replace it?"
      },
      errors: {
        nonJsonResponse: "Server returned a non-JSON response (HTTP {status}).",
        requestFailed: "Request failed",
        timeout: "The request timed out. Please try again.",
        storageUnavailable: "Browser storage is unavailable (private mode or blocked), so your history cannot be kept on this device.",
        storageLimit: "This conversation exceeds the 40 MiB storage limit. Download a copy before leaving.",
        anonIncomplete: "The anonymous sign-in response was incomplete.",
        loginFirst: "Please log in first.",
        noConversation: "The file does not contain a conversation.",
        tooManyMessages: "The conversation contains too many messages.",
        invalidRole: "Invalid role in message {index}.",
        invalidContent: "Invalid content in message {index}.",
        noRecord: "No database conversation is open.",
        allocateNumber: "Could not allocate a conversation number.",
        wrongActivity: "This conversation does not belong to this activity.",
        passwordResetUnavailable: "Password reset is unavailable in standalone mode.",
        enterEmail: "Enter your email address.",
        resetTokenMissing: "The password reset token is missing. Open the complete link from the reset email.",
        enterNewPassword: "Enter and confirm your new password.",
        passwordsMismatch: "The passwords do not match.",
        accountUnavailable: "Account creation is unavailable.",
        completeFields: "Complete all account fields.",
        nameRule: "Name must be 2-50 characters, with no leading or trailing spaces.",
        verificationUnavailable: "Email verification is unavailable in standalone mode.",
        enterLogin: "Enter your username/email and password.",
        loginIncomplete: "The login response was incomplete.",
        switchAccount: "Log out before switching to another pupil account.",
        importTooLarge: "The import file exceeds 40 MiB.",
        enterKey: "Enter key:",
        aiRequestFailed: "The AI request failed.",
        aiNoText: "The AI returned no text response.",
        aiNoBody: "The AI response has no readable body.",
        aiInvalidStream: "The AI returned an invalid stream event.",
        aiStreamFailed: "The AI stream failed.",
        aiStreamEnded: "The AI stream ended before completion. Please retry.",
        aiTimeout: "The AI request timed out. Please try again.",
        unsupportedStream: "The AI endpoint did not return a supported streaming response.",
        httpError: "HTTP {status}: {detail}",
        credentialMissing: "The AI endpoint credential has not been configured.",
        insertKey: "Please insert the key using 🔑.",
        filesProcessing: "Files are still being processed.",
        secureContext: "This application requires HTTPS or localhost. Please open it from a secure web server.",
        sanitizerMissing: "The HTML sanitizer did not load. Check the script connection and reload the page.",
        loadFailed: "The chat could not be loaded. Check your connection and reload the page."
      }
    }
  };

  const SK = {
    ui: {
      hideMaterial: "Skryť študijný materiál (chat na celú šírku)",
      showChat: "Zobraziť chat",
      chatFab: "🤖",
      hideChat: "Skryť chat (materiál na celú šírku)",
      showMaterial: "Zobraziť študijný materiál",
      widthCycle: "Zmeniť šírku chatu",
      clearMarks: "Odstrániť zvýraznenia a poznámky lektora (vlastné poznámky zostanú)",
      resize: "Potiahnutím zmeniť veľkosť, dvojklikom obnoviť",
      notFound: "Tento úryvok sa v materiáli nepodarilo nájsť.",
      notReady: "Študijný materiál ešte nie je načítaný.",
      hl: "Zvýrazniť",
      hlOff: "kliknutím znova odstrániť",
      focus: "Zobraziť v texte",
      hlFocus: "Zvýrazniť a zobraziť",
      annotate: "Zobraziť poznámku",
      annotateOff: "kliknutím znova odstrániť poznámku",
      colors: "Farba zvýraznenia",
      color: "Farba",
      colorNames: { yellow: "žltá", green: "zelená", blue: "modrá", pink: "ružová", orange: "oranžová" },
      tutorNote: "Poznámka lektora",
      myNote: "Moja poznámka",
      newNote: "Nová poznámka",
      note: "Poznámka",
      ask: "Spýtať sa",
      askTitle: "Spýtať sa lektora na tento úryvok",
      addNoteTitle: "Pridať vlastnú poznámku k vybranému textu",
      edit: "Upraviť",
      del: "Odstrániť",
      save: "Uložiť",
      cancel: "Zrušiť",
      close: "Zavrieť",
      notePlaceholder: "Napíšte poznámku…",
      askPrefix: "K tomuto úryvku: ",
      toolsError: "⚠️ Interaktívne tlačidlá sa nepodarilo vykresliť.",
      preparing: "⏳ Pripravujem interaktívne tlačidlá…",
      quizPreparing: "⏳ Pripravujem kvíz…",
      imageCard: "Anotovaný obrázok",
      imageAnnotationsTitle: "Anotácie",
      imageAnnotationsDialog: "Náhľad anotovaného obrázka",
      imageCardHint: "Kliknutím otvoríte anotovaný náhľad",
      imageAnnotationsCount: { one: "anotácia", few: "anotácie", many: "anotácií" },
      imageAnnotationsShown: "zobrazených",
      imageMissing: "Tento obrázok už v konverzácii nie je dostupný.",
      imageAnnotationsEmpty: "Tento náhľad nemá žiadne použiteľné anotácie.",
      imageAnnotationsNone: "Žiadne anotácie.",
      imageAnnotationsTemporary: "Presúvanie, zmena veľkosti, farby a skrývanie anotácií sú dočasné a neukladajú sa.",
      imageAnnotationsShowAll: "Zobraziť všetky",
      imageAnnotationsHideAll: "Skryť všetky",
      imageAnnotationsZoomOut: "Oddialiť",
      imageAnnotationsZoomIn: "Priblížiť",
      imageAnnotationsFit: "Prispôsobiť oknu",
      imageAnnotationsColor: "Zmeniť farbu",
      imageAnnotationsOpacity: "Priehľadnosť",
      imageAnnotationsCustomColor: "Vlastná farba",
      imageAnnotationsDone: "Hotovo",
      imageAnnotationsCollapse: "Zbaliť zoznam anotácií",
      imageAnnotationsExpand: "Rozbaliť zoznam anotácií",
      imageAnnotationsHint: "Potiahnutím anotáciu presuniete · rohy menia jej veľkosť · režim Posúvať posúva obrázok · + / − priblíženie · Esc zavrie",
      figurePreview: "Náhľad obrázka",
      figurePreviewHint: "Potiahnutím posúvate · kolieskom alebo + / − približujete · dvojklikom prepnete · Esc zavrie",
      zoomReset: "Obnoviť",
      imageAnnotationsPan: "Posúvať",
      imageAnnotationsPanOn: "Režim posúvania je zapnutý: potiahnutím kamkoľvek v náhľade sa pohybujete po obrázku.",
      imageAnnotationsPanOff: "Režim posúvania je vypnutý.",
      imageAnnotationsExport: "Exportovať PNG",
      imageAnnotationsExported: "Anotovaný obrázok bol exportovaný.",
      imageAnnotationsExportFailed: "Anotovaný obrázok sa nepodarilo exportovať (obrázok môže byť z inej domény).",
      imageAnnotationsNoteFallback: "Poznámka",
      imageFallbackName: "Obrázok",
      chatSettings: "Nastavenia chatu",
      skills: "Zručnosti",
      skillImageAnnotations: "Anotácie obrázkov",
      skillImageAnnotationsHint: "Lektor môže k obrázku, ktorý nahráte, priložiť interaktívny anotovaný náhľad. Každú anotáciu môžete v náhľade zobraziť alebo skryť, presunúť, zmeniť jej veľkosť a farbu.",
      skillImageAnnotationsOn: "Anotácie obrázkov sú zapnuté.",
      skillImageAnnotationsOff: "Anotácie obrázkov sú vypnuté.",
      nothing: "Nie je čo zobraziť: nie je vložený študijný materiál ani nastavený chat.",
      chatLoadError: "Chat sa nepodarilo načítať. Skontrolujte pripojenie a obnovte stránku.",
      frameLost: "Materiál prešiel na stránku, ktorú nemožno načítať."
    },
    chat: {
      ui: {
        sendMessage: "Odoslať správu",
        retryRequest: "Zopakovať nezodpovedanú požiadavku",
        attachFiles: "Priložiť súbory",
        attachImage: "Priložiť obrázok",
        draw: "Písať / kresliť",
        setKey: "Nastaviť kľúč",
        saveChat: "Uložiť chat",
        importChat: "Importovať chat",
        messagePlaceholder: "Napíšte správu…",
        dropFiles: "Sem presuňte súbory",
        fullSize: "plná veľkosť",
        drawBlack: "Čierna",
        drawRed: "Červená",
        drawBlue: "Modrá",
        drawGreen: "Zelená",
        eraser: "Guma",
        clearCanvas: "Vymazať plátno",
        size: "Veľkosť:",
        cancel: "Zrušiť",
        attach: "Priložiť",
        send: "Odoslať",
        assistantTyping: "Asistent píše",
        studyMaterial: "Študijný materiál",
        chat: "Chat",
        switchView: "Prepnúť zobrazenie"
      },
      attachments: {
        tooLarge: "⚠️ „{name}“ je príliš veľký (max. 20 MB).",
        noText: "⚠️ V „{name}“ sa nenašiel žiadny text.",
        extracted: "✅ Extrahované z „{name}“ ({size} KB textu).",
        failed: "❌ Zlyhalo: „{name}“: {message}",
        attachFailed: "Priloženie zlyhalo: {message}",
        imagesOnly: "⚠️ Tu možno priložiť iba obrázky.",
        notImage: "⚠️ „{name}“ nie je obrázok. Tu možno priložiť iba obrázky.",
        imagePasted: "📋 Obrázok vložený.",
        noTextExtracted: "(Nebol extrahovaný žiadny text)",
        textExtractFailed: "(Text sa nepodarilo extrahovať)",
        drawingAttached: "✏️ Kresba priložená."
      },
      extract: {
        noWordDocument: "Súbor word/document.xml sa nenašiel",
        noWordBody: "Element w:body sa nenašiel",
        noContentXml: "Súbor content.xml sa nenašiel",
        pdfjsMissing: "Knižnicu PDF.js sa nepodarilo načítať.",
        unsupportedFormat: "Nepodporovaný formát: .{ext}"
      },
      quiz: {
        previous: "Predchádzajúca",
        next: "Ďalšia",
        finish: "Dokončiť kvíz",
        chooseBeforeContinue: "Pred pokračovaním vyberte odpoveď.",
        chooseBeforeFinish: "Pred dokončením vyberte odpoveď.",
        progress: "Otázka {current} z {total}",
        complete: "Kvíz dokončený",
        score: "Správne odpovede: {correct} z {total}.",
        correct: "Správne.",
        correctAnswer: "Správna odpoveď: {answer}",
        tryAgain: "Skúsiť znova",
        submit: "Odoslať výsledky do chatu",
        submitted: "Výsledky odoslané",
        renderFailed: "⚠️ Kvíz sa nepodarilo vykresliť.",
        renderError: "⚠️ Kvíz sa nepodarilo vykresliť: {error}",
        errorInvalidJson: "jeho údaje neboli platný JSON ({message}).",
        errorNoQuestions: "neobsahuje pole otázok.",
        errorTooManyQuestions: "obsahuje viac ako 30 otázok.",
        errorTooFewOptions: "otázka {number} má menej ako dve možnosti.",
        errorTooManyOptions: "otázka {number} má viac ako osem možností.",
        errorInvalidAnswer: "otázka {number} má neplatný index odpovede.",
        summaryTitle: "Výsledok kvízu — „{title}“: {correct}/{total} správne ({percent} %).",
        summaryMissed: "Otázka {number}: „{question}“ – vybral/a som „{chosen}“; správna odpoveď bola „{answer}“.",
        summaryReview: "Prosím, stručne mi pomôž prejsť to, v čom som sa pomýlil/a.",
        summaryPerfect: "Odpovedal/a som všetko správne.",
        summaryNoAnswer: "bez odpovede",
        summaryUntitled: "Kvíz bez názvu",
        moreMissed: "(+{count} ďalších)"
      }
    },
    login: {
      ui: {
        newChat: "＋ Nový chat",
        loadOlder: "Načítať staršie",
        logIn: "Prihlásiť sa",
        logOut: "Odhlásiť sa",
        reconnect: "Pripojiť znova",
        retrySave: "Skúsiť uložiť znova",
        savedConversations: "Uložené konverzácie",
        chooseConversation: "Vyberte uloženú konverzáciu",
        chatNumber: "Chat {number}",
        unknownDate: "Neznámy dátum",
        attachment: "Príloha",
        sendMessage: "Odoslať správu",
        retryRequest: "Zopakovať nezodpovedanú požiadavku",
        delete: "Odstrániť",
        confirmDelete: "Odstrániť túto správu zo zobrazeného chatu?",
        loginTitle: "Prihlásenie",
        email: "E-mailová adresa",
        password: "Heslo",
        resetPassword: "Obnoviť heslo",
        cancel: "Zrušiť",
        createAccount: "Vytvoriť účet",
        username: "Celé meno alebo používateľské meno",
        usernameTitle: "2 – 50 znakov, začína písmenom. Povolené sú medzery, apostrofy, spojovníky a bodky.",
        confirmPassword: "Potvrdiť heslo",
        backToLogin: "Späť na prihlásenie",
        resendVerification: "Znovu odoslať overovací e-mail",
        resendIntro: "Zadajte e-mailovú adresu svojho účtu. Pošleme vám nový overovací odkaz.",
        sendVerification: "Odoslať overovací odkaz",
        resetTitle: "Obnoviť heslo",
        resetIntro: "Zadajte e-mailovú adresu priradenú k účtu. Pošleme vám odkaz na obnovenie hesla.",
        sendReset: "Odoslať odkaz na obnovenie",
        chooseNewPassword: "Zvoľte nové heslo",
        newPasswordIntro: "Zadajte nové heslo, ktoré chcete používať pre svoj účet.",
        newPassword: "Nové heslo",
        confirmNewPassword: "Potvrdiť nové heslo",
        changePassword: "Zmeniť heslo",
        signupNoticeHtml: "Hneď po registrácii vám príde e-mailom overovací odkaz.<br><br><strong style=\"color:#c0392b; font-size:1em;\">⚠️ DÔLEŽITÉ: Pred prvým prihlásením musíte otvoriť tento odkaz a overiť svoju adresu.</strong><br><br>Ak e-mail nevidíte, skontrolujte priečinok spam alebo kontaktujte správcu.<br><br><strong>Používajte prosím rovnakú e-mailovú adresu počas celého kurzu.</strong> Všetka vaša aktivita a výsledky sú s ňou spojené, preto si nevytvárajte viac účtov.<br><br><i style=\"font-size: 0.8rem; line-height: 1.4; color: #6b7280;\">Vaše meno a e-mail slúžia iba na identifikáciu účtu. Nikdy sa nezverejňujú ani nezdieľajú a po skončení kurzu alebo na požiadanie sa odstránia.</i>",
        anonVisit: "Tento chat ukladá anonymizované údaje: vaše správy sa ukladajú pod náhodným profilom bez mena pre túto návštevu. Nezhromažďujú sa žiadne osobné údaje, ktoré by vás mohli identifikovať.",
        anonDevice: "Tento chat ukladá anonymizované údaje: vaše správy sa ukladajú pod náhodným profilom bez mena pre toto zariadenie. Nezhromažďujú sa žiadne osobné údaje, ktoré by vás mohli identifikovať.",
        anonConsent: "Spustením chatu súhlasíte s týmto anonymizovaným zhromažďovaním údajov.",
        startChat: "Spustiť chat",
        startLoadChat: "Spustiť / načítať chat",
        secureContextRequired: "Táto aplikácia vyžaduje HTTPS alebo localhost. Otvorte ju prosím zo zabezpečeného webového servera.",
        sanitizerMissing: "HTML sanitizér sa nenačítal. Skontrolujte pripojenie skriptu a obnovte stránku."
      },
      status: {
        savedAnonVisit: "✓ Uložené (anonymná návšteva).",
        savedAnonDevice: "✓ Uložené (anonymný profil v tomto zariadení).",
        savedAccount: "✓ Uložené do vášho účtu.",
        changesNotSaved: "Zmeny ešte nie sú uložené.",
        notSavedStandalone: "Neuložené do databázy. Pred odchodom si stiahnite kópiu.",
        connecting: "Pripájam…",
        connected: "✓ Pripojené.",
        startingChat: "Spúšťam chat…",
        startToBegin: "Začnite chat.",
        saving: "Ukladám…",
        creatingConversation: "Vytváram konverzáciu…",
        standaloneMode: "Samostatný režim — uložte pomocou 💾.",
        restored: "✓ Konverzácia obnovená.",
        loadingLatest: "Načítavam najnovšiu konverzáciu…",
        checkEmailReset: "Skontrolujte e-mail, poslali sme odkaz na obnovenie hesla.",
        passwordChanged: "✓ Heslo bolo zmenené. Prihláste sa novým heslom.",
        passwordChangedToast: "✓ Vaše heslo bolo zmenené.",
        checkEmailVerification: "Skontrolujte e-mail, poslali sme overovací odkaz.",
        loggedIn: "✓ Prihlásené.",
        loggedOut: "Odhlásené. Pokračujte prihlásením.",
        waitingForAi: "Čakám na AI…",
        aiReplying: "AI odpovedá…",
        chooseNewPassword: "Zvoľte si nové heslo pre svoj účet.",
        logInToRestore: "Prihláste sa na obnovenie konverzácie.",
        keySaved: "✓ Kľúč uložený.",
        downloadStarted: "Sťahovanie konverzácie sa začalo.",
        imported: "✓ Konverzácia importovaná.",
        resetEmailSent: "Ak pre túto e-mailovú adresu existuje účet, poslali sme odkaz na obnovenie hesla. Skontrolujte doručenú poštu a priečinok spam.",
        verificationEmailSent: "Ak účet potrebuje overenie, poslali sme nový overovací odkaz. Skontrolujte doručenú poštu a priečinok spam.",
        signupCreated: "Účet bol vytvorený. Skontrolujte e-mail, otvorte overovací odkaz a potom sa prihláste.",
        signupCreatedNoEmail: "Účet bol vytvorený, ale overovací e-mail sa nepodarilo odoslať. Skontrolujte nastavenia pošty alebo použite možnosť Znovu odoslať overovací e-mail.",
        errorSuffixDb: " Zmeny zostávajú na tejto karte; použite „Skúsiť uložiť znova“.",
        errorSuffixRetry: " Použite ↻ na zopakovanie odpovede AI."
      },
      history: {
        refreshFailed: "Konverzácia je otvorená, ale zoznam histórie sa nepodarilo obnoviť.",
        discardDraft: "Neodoslaný text alebo prílohy sa stratia. Pokračovať?",
        discardStandalone: "Táto konverzácia nebola od poslednej zmeny exportovaná. Pokračovať a nahradiť ju?"
      },
      errors: {
        nonJsonResponse: "Server vrátil odpoveď, ktorá nie je JSON (HTTP {status}).",
        requestFailed: "Požiadavka zlyhala",
        timeout: "Požiadavka vypršala. Skúste to znova.",
        storageUnavailable: "Úložisko prehliadača nie je dostupné (súkromný režim alebo blokované), preto sa história v tomto zariadení nedá uchovať.",
        storageLimit: "Táto konverzácia presahuje limit úložiska 40 MiB. Pred odchodom si stiahnite kópiu.",
        anonIncomplete: "Odpoveď anonymného prihlásenia bola neúplná.",
        loginFirst: "Najprv sa prihláste.",
        noConversation: "Súbor neobsahuje konverzáciu.",
        tooManyMessages: "Konverzácia obsahuje príliš veľa správ.",
        invalidRole: "Neplatná rola v správe {index}.",
        invalidContent: "Neplatný obsah v správe {index}.",
        noRecord: "Nie je otvorená žiadna databázová konverzácia.",
        allocateNumber: "Nepodarilo sa prideliť číslo konverzácie.",
        wrongActivity: "Táto konverzácia nepatrí k tejto aktivite.",
        passwordResetUnavailable: "Obnovenie hesla nie je v samostatnom režime dostupné.",
        enterEmail: "Zadajte svoju e-mailovú adresu.",
        resetTokenMissing: "Chýba token na obnovenie hesla. Otvorte celý odkaz z e-mailu na obnovenie.",
        enterNewPassword: "Zadajte a potvrďte nové heslo.",
        passwordsMismatch: "Heslá sa nezhodujú.",
        accountUnavailable: "Vytváranie účtu nie je dostupné.",
        completeFields: "Vyplňte všetky polia účtu.",
        nameRule: "Meno musí mať 2 – 50 znakov, bez medzier na začiatku a na konci.",
        verificationUnavailable: "Overenie e-mailu nie je v samostatnom režime dostupné.",
        enterLogin: "Zadajte používateľské meno/e-mail a heslo.",
        loginIncomplete: "Odpoveď prihlásenia bola neúplná.",
        switchAccount: "Pred prepnutím na iný žiacky účet sa odhláste.",
        importTooLarge: "Importovaný súbor presahuje 40 MiB.",
        enterKey: "Zadajte kľúč:",
        aiRequestFailed: "Požiadavka na AI zlyhala.",
        aiNoText: "AI nevrátila žiadnu textovú odpoveď.",
        aiNoBody: "Odpoveď AI neobsahuje čitateľný text.",
        aiInvalidStream: "AI vrátila neplatnú udalosť streamu.",
        aiStreamFailed: "Stream AI zlyhal.",
        aiStreamEnded: "Stream AI sa skončil pred dokončením. Skúste to znova.",
        aiTimeout: "Požiadavka na AI vypršala. Skúste to znova.",
        unsupportedStream: "Koncový bod AI nevrátil podporovanú streamovaciu odpoveď.",
        httpError: "HTTP {status}: {detail}",
        credentialMissing: "Prihlasovací údaj ku koncovému bodu AI nie je nastavený.",
        insertKey: "Vložte kľúč pomocou 🔑.",
        filesProcessing: "Súbory sa ešte spracúvajú.",
        secureContext: "Táto aplikácia vyžaduje HTTPS alebo localhost. Otvorte ju prosím zo zabezpečeného webového servera.",
        sanitizerMissing: "HTML sanitizér sa nenačítal. Skontrolujte pripojenie skriptu a obnovte stránku.",
        loadFailed: "Chat sa nepodarilo načítať. Skontrolujte pripojenie a obnovte stránku."
      }
    }
  };

  const DICTIONARIES = { en: EN, sk: SK };
  const requestedRaw = (typeof ARTIFACT_LANGUAGE !== "undefined" && ARTIFACT_LANGUAGE
    ? String(ARTIFACT_LANGUAGE)
    : "en").trim().toLowerCase();
  const requestedBase = requestedRaw.split(/[-_]/)[0];
  const language = Object.prototype.hasOwnProperty.call(DICTIONARIES, requestedBase)
    ? requestedBase
    : "en";
  if (requestedBase !== language) {
    console.warn("[AEA i18n] Unknown ARTIFACT_LANGUAGE \"" + requestedRaw + "\"; using English.");
  }

  function lookup(dictionary, key) {
    if (!dictionary || typeof key !== "string") return undefined;
    let value = dictionary;
    for (const part of key.split(".")) {
      if (value == null || typeof value !== "object") return undefined;
      value = value[part];
    }
    return value;
  }

  function firstValue(dictionary, key) {
    const value = lookup(dictionary, key);
    if (value == null) return undefined;
    if (typeof value === "object") {
      return value.other ?? value.many ?? value.few ?? value.one;
    }
    return value;
  }

  function format(template, vars) {
    return String(template == null ? "" : template).replace(/\{(\w+)\}/g, (match, name) => {
      if (!vars || vars[name] == null) return match;
      return String(vars[name]);
    });
  }

  function t(key, vars) {
    const value = firstValue(DICTIONARIES[language], key);
    const fallback = value == null ? firstValue(DICTIONARIES.en, key) : value;
    if (fallback == null) return key;
    return format(fallback, vars);
  }

  function plural(key, count, vars) {
    const raw = lookup(DICTIONARIES[language], key) ?? lookup(DICTIONARIES.en, key);
    const merged = Object.assign({}, vars || {}, { count });
    if (raw == null) return String(count);
    if (typeof raw !== "object") return format(raw, merged);

    let form;
    const n = Number(count);
    if (language === "sk") {
      if (n === 1) form = "one";
      else if (Number.isInteger(n) && n >= 2 && n <= 4) form = "few";
      else form = "many";
    } else {
      form = n === 1 ? "one" : "other";
    }
    return format(raw[form] ?? raw.other ?? raw.many ?? raw.few ?? raw.one ?? "", merged);
  }

  function has(key) {
    return lookup(DICTIONARIES[language], key) != null || lookup(EN, key) != null;
  }

  function apply(root) {
    const scope = root || document;
    if (!scope || typeof scope.querySelectorAll !== "function") return;

    scope.querySelectorAll("[data-i18n]").forEach(element => {
      const key = element.getAttribute("data-i18n");
      if (key && has(key)) element.textContent = t(key);
    });
    scope.querySelectorAll("[data-i18n-html]").forEach(element => {
      const key = element.getAttribute("data-i18n-html");
      if (key && has(key)) element.innerHTML = t(key);
    });
    scope.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
      const key = element.getAttribute("data-i18n-placeholder");
      if (key && has(key)) element.setAttribute("placeholder", t(key));
    });
    scope.querySelectorAll("[data-i18n-title]").forEach(element => {
      const key = element.getAttribute("data-i18n-title");
      if (!key || !has(key)) return;
      const value = t(key);
      element.setAttribute("title", value);
      if (!element.hasAttribute("aria-label")) element.setAttribute("aria-label", value);
    });
    scope.querySelectorAll("[data-i18n-aria-label]").forEach(element => {
      const key = element.getAttribute("data-i18n-aria-label");
      if (key && has(key)) element.setAttribute("aria-label", t(key));
    });
    scope.querySelectorAll("[data-i18n-alt]").forEach(element => {
      const key = element.getAttribute("data-i18n-alt");
      if (key && has(key)) element.setAttribute("alt", t(key));
    });
  }

  const api = {
    lang: language,
    requested: requestedRaw,
    languages: Object.keys(DICTIONARIES),
    t,
    plural,
    has,
    apply,
    dictionaries: DICTIONARIES,
    ui: DICTIONARIES[language].ui,
    chat: DICTIONARIES[language].chat,
    login: DICTIONARIES[language].login
  };

  window.AEA_I18N = api;

  if (document.documentElement) document.documentElement.lang = language;

  function applyOnReady() { apply(document); }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyOnReady, { once: true });
  } else {
    applyOnReady();
  }
})();


