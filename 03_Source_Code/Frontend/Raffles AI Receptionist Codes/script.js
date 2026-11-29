
"use strict";

// ============================================================
// RAFFLES UNIVERSITY - AI VIRTUAL HELPDESK
// FYP1 - UNIFIED WEBSITE SCRIPT
// ============================================================

// ============================================================
// 1. COLAB BACKEND SETTINGS
// ============================================================

const API_BASE_URL = "https://ballet-wear-recruiting-examinations.trycloudflare.com/H-iN6C73YF-bPYpeBNeH2HZdSTZGwy6C";

const API_TIMEOUT_MS = 90000;

// ============================================================
// 2. FOUR RECEPTIONIST AVATARS
// ============================================================

const avatars = {
    amelia: {
        name: "Amelia",
        image: "assets/amelia.png",
        number: "02"
    },

    mei: {
        name: "Mei",
        image: "assets/Receptionist_Chinese.png",
        number: "03"
    },

    priya: {
        name: "Priya",
        image: "assets/Receptionist_Indian.png",
        number: "04"
    },

    zara: {
        name: "Zara",
        image: "assets/Receptionist_Black.png",
        number: "01"
    }
};


// ============================================================
// 3. LANGUAGE CONFIGURATION
// ============================================================

const locales = {
    en: {
        name: "English",
        welcome:
            "Welcome to Raffles University! How can I help you?",
        ready: "Ready to assist",
        thinking: "Thinking...",
        listening: "Listening...",
        transcribing: "Transcribing your speech...",
        error: "Sorry, something went wrong. Please try again."
    },

    ms: {
        name: "Bahasa Melayu",
        welcome:
            "Selamat datang ke Raffles University! Bagaimana saya boleh membantu?",
        ready: "Sedia membantu",
        thinking: "Sedang memproses...",
        listening: "Sedang mendengar...",
        transcribing: "Sedang menukar suara kepada teks...",
        error: "Maaf, terdapat masalah. Sila cuba lagi."
    },

    zh: {
        name: "Mandarin",
        welcome:
            "欢迎来到莱佛士大学！有什么可以帮助您？",
        ready: "随时为您服务",
        thinking: "正在处理...",
        listening: "正在聆听...",
        transcribing: "正在识别语音...",
        error: "抱歉，出现错误。请重试。"
    },

    ta: {
        name: "Tamil",
        welcome:
            "ராஃபிள்ஸ் பல்கலைக்கழகத்திற்கு வரவேற்கிறோம்!",
        ready: "உதவத் தயாராக உள்ளேன்",
        thinking: "செயலாக்கப்படுகிறது...",
        listening: "கேட்கிறேன்...",
        transcribing: "பேச்சு உரையாக மாற்றப்படுகிறது...",
        error: "மன்னிக்கவும், பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்."
    }
};


// ============================================================
// 4. WEBSITE ELEMENTS
// ============================================================

const get = (id) => document.getElementById(id);

const avatarImage = get("active-avatar");
const idleVideo = get("idle-video");

const avatarName = get("avatar-name");
const displayTitle = get("display-title");
const avatarStatus = get("avatar-status");
const avatarSubtitle = get("avatar-subtitle");
const avatarCode = get("avatar-code");

const chatMessages = get("chat-messages");
const questionInput = get("question-input");
const chatForm = get("chat-form");
const languageSelect = get("language-select");

const soundWave = get("sound-wave");
const sendButton = get("send-button");
const micButton = get("mic-button");
const retryMicButton = get("retry-mic");
const micFeedback = get("mic-feedback");

function showMicFeedback(message = "", retry = false) {
    if (micFeedback) micFeedback.textContent = message;
    if (retryMicButton) retryMicButton.hidden = !retry;
}
const clearChatButton = get("clear-chat");

const hologramFrame = get("hologram-frame");


// ============================================================
// 5. APPLICATION STATE
// ============================================================

const avatarByLanguage = { en: "zara", ms: "amelia", zh: "mei", ta: "priya" };
let activeAvatar = avatarByLanguage.en;

let isBusy = false;
let requestToken = 0;

let requestController = null;
let currentAudio = null;
let currentResponseVideo = null;

let mediaRecorder = null;
let microphoneStream = null;
let recordingChunks = [];

let isRecording = false;
let recordingLanguage = "en";
let recordingToken = 0;


// ============================================================
// 6. HELPER FUNCTIONS
// ============================================================

function getLanguage() {
    const selected = languageSelect?.value || "en";

    return locales[selected] ? selected : "en";
}

function getLocale() {
    return locales[getLanguage()];
}

function setStatus(message) {
    if (avatarStatus) {
        avatarStatus.textContent = message;
    }

    if (soundWave) {
        soundWave.classList.toggle(
            "active",
            message === "Speaking..."
        );
    }
}

function setSubtitle(message) {
    if (avatarSubtitle) {
        avatarSubtitle.textContent = String(message);
    }
}

function setBusy(value) {
    isBusy = value;

    if (sendButton) {
        sendButton.disabled = value;
    }

    if (questionInput) {
        questionInput.disabled = value;
    }
}


// ============================================================
// 7. CONVERSATION HISTORY
// ============================================================

function addMessage(message, type = "assistant") {
    if (!chatMessages) return;

    const element = document.createElement("div");

    element.className = `chat-message ${type}`;

    // Prevent AI responses from injecting HTML.
    element.textContent = String(message);

    chatMessages.appendChild(element);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}


// ============================================================
// 8. STOP AUDIO AND VIDEO
// ============================================================

function stopPlayback() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.src = "";
        currentAudio = null;
    }

    if (currentResponseVideo) {
        currentResponseVideo.pause();
        currentResponseVideo.remove();
        currentResponseVideo = null;
    }

    if (idleVideo) {
        idleVideo.pause();
        idleVideo.hidden = true;
        idleVideo.removeAttribute("src");
        idleVideo.load();
    }

    if (avatarImage) {
        avatarImage.hidden = false;
    }
}


// ============================================================
// 9. CANCEL ACTIVE REQUEST
// ============================================================

function cancelPendingRequest() {
    showMicFeedback();
    requestToken++;
    recordingToken++;

    if (requestController) {
        requestController.abort();
        requestController = null;
    }

    if (
        mediaRecorder &&
        mediaRecorder.state === "recording"
    ) {
        mediaRecorder.stop();
    }

    if (microphoneStream) {
        microphoneStream.getTracks().forEach(
            (track) => track.stop()
        );
        microphoneStream = null;
    }

    isRecording = false;
    micButton?.classList.remove("listening");
    micButton?.setAttribute("aria-label", "Record question");
    micButton?.setAttribute("title", "Record question");

    stopPlayback();
    setBusy(false);
}


// ============================================================
// 10. RESET CONVERSATION
// ============================================================

function resetConversation() {
    cancelPendingRequest();

    chatMessages?.replaceChildren();

    const avatar = avatars[activeAvatar];
    const language = getLocale();

    addMessage(
        `Hello! I'm ${avatar.name}. ${language.welcome}`,
        "assistant"
    );

    setSubtitle(language.welcome);
    setStatus(language.ready);
}


// ============================================================
// 11. SELECT RECEPTIONIST
// ============================================================

function selectAvatar(id) {
    const avatar = avatars[id];

    if (!avatar) return;

    activeAvatar = id;

    resetConversation();

    if (avatarImage) {
        avatarImage.src = avatar.image;
        avatarImage.alt =
            `${avatar.name} virtual receptionist`;
        avatarImage.hidden = false;
    }

    if (avatarName) {
        avatarName.textContent = avatar.name;
    }

    if (displayTitle) {
        displayTitle.textContent =
            avatar.name.toUpperCase();
    }

    if (avatarCode) {
        avatarCode.textContent =
            `AVATAR ${avatar.number} / 04`;
    }

    console.log("Selected avatar:", avatar.name);
}


// ============================================================
// 12. API REQUEST HELPER
// ============================================================

async function postJSON(path, body, signal = undefined) {
    const response = await fetch(
        `${API_BASE_URL}${path}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body),
            signal
        }
    );

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(
            "Invalid response from the Colab server."
        );
    }

    if (!response.ok) {
        throw new Error(
            data.error || `Server error ${response.status}`
        );
    }

    return data;
}


// ============================================================
// 13. EDGE-TTS AUDIO PLAYBACK
// ============================================================


const lastFaqByLanguage = new Map();

async function playCachedVideo(path, token) {
    if (!path || !hologramFrame || token !== requestToken) return;

    const video = document.createElement("video");
    video.className = "avatar-video";
    video.src = API_BASE_URL + path;
    video.playsInline = true;
    video.controls = false;
    video.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:3";

    const restorePortrait = () => {
        if (currentResponseVideo !== video) return;
        video.remove();
        currentResponseVideo = null;
        if (avatarImage) avatarImage.hidden = false;
        setStatus(getLocale().ready);
    };
    video.onended = restorePortrait;
    video.onerror = restorePortrait;
    video.onplaying = () => {
        if (token === requestToken) setStatus("Speaking...");
    };

    hologramFrame.appendChild(video);
    currentResponseVideo = video;
    if (avatarImage) avatarImage.hidden = true;
    try {
        await video.play();
    } catch {
        if (currentResponseVideo === video) {
            video.controls = true;
            setStatus("Press play to hear the answer");
        }
    }
}

// ============================================================
// 15. REAL MULTILINGUAL AI QUESTION ANSWERING
// ============================================================

async function sendQuestion() {
    if (isBusy || isRecording) return;

    const question = questionInput?.value.trim();

    if (!question) return;

    if (question.length > 1000) {
        addMessage(
            "Please keep questions below 1000 characters."
        );
        return;
    }

    recordingToken++;
    showMicFeedback();
    const selectedLanguage = getLanguage();

    const token = ++requestToken;

    const controller = new AbortController();
    requestController = controller;

    setBusy(true);

    stopPlayback();

    addMessage(question, "user");

    questionInput.value = "";

    setStatus(locales[selectedLanguage].thinking);
    setSubtitle(locales[selectedLanguage].thinking);

    const timeout = setTimeout(() => {
        controller.abort();
    }, API_TIMEOUT_MS);

    try {
        const result = await postJSON(
            "/api/ask",
            {
                question,
                language: selectedLanguage
            },
            controller.signal
        );

        if (token !== requestToken) return;

        let answer = result.answer || "No answer returned.";
        let videoPath = result.video_url;
        if (result.action === "replay_last_answer") {
            videoPath = lastFaqByLanguage.get(selectedLanguage);
            if (!videoPath) answer = result.fallback || answer;
        } else if (result.status === "faq" && videoPath) {
            lastFaqByLanguage.set(selectedLanguage, videoPath);
        }

        addMessage(answer, "assistant");

        setSubtitle(answer);
        setStatus(locales[selectedLanguage].ready);

        console.log("AI result:", result);
        console.log("Match status:", result.status);
        console.log("Emotion:", result.emotion);

        setBusy(false);
        requestController = null;

        void playCachedVideo(videoPath, token);

    } catch (error) {
        if (token !== requestToken) return;

        console.error("AI request failed:", error);

        let message = getLocale().error;

        if (error.name === "AbortError") {
            message =
                "The AI request timed out. Please retry.";
        }

        addMessage(message, "assistant");
        setSubtitle(message);
        setStatus("Connection error");

    } finally {
        clearTimeout(timeout);

        if (token === requestToken) {
            requestController = null;
            setBusy(false);
        }
    }
}


// ============================================================
// 16. MICROPHONE - RECORD AUDIO FOR WHISPER
// ============================================================

// This uses MediaRecorder rather than the browser's
// SpeechRecognition service.
//
// Student speaks -> audio uploaded to Colab ->
// Whisper transcription -> Q&A brain.

async function startMicrophone() {

    // Second click stops recording.
    if (
        mediaRecorder &&
        mediaRecorder.state === "recording"
    ) {
        mediaRecorder.stop();
        return;
    }

    if (isBusy || isRecording) return;

    if (
        !navigator.mediaDevices?.getUserMedia ||
        !window.MediaRecorder
    ) {
        addMessage(
            "Microphone recording isn't supported. " +
            "Please use Chrome or Edge through Live Server."
        );
        return;
    }

    const token = ++recordingToken;
    stopPlayback();
    showMicFeedback("Allow microphone access, then speak.");

    try {
        microphoneStream =
            await navigator.mediaDevices.getUserMedia({
                audio: true
            });

        if (token !== recordingToken) {
            microphoneStream.getTracks().forEach(
                (track) => track.stop()
            );
            return;
        }

        recordingChunks = [];
        recordingLanguage = getLanguage();

        const preferredTypes = [
            "audio/webm;codecs=opus",
            "audio/webm",
            "audio/mp4"
        ];

        const mimeType = preferredTypes.find(
            (type) => MediaRecorder.isTypeSupported(type)
        );

        mediaRecorder = new MediaRecorder(
            microphoneStream,
            mimeType ? { mimeType } : undefined
        );

        isRecording = true;

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                recordingChunks.push(event.data);
            }
        };

        mediaRecorder.onstart = () => {
            micButton?.classList.add("listening");
            micButton?.setAttribute("aria-label", "Stop recording");
            micButton?.setAttribute("title", "Stop recording");
            showMicFeedback("Recording. Click the mic again to stop.");

            setStatus(
                locales[recordingLanguage].listening
            );

            setSubtitle(
                "Speak your question, then click the microphone again."
            );
        };

        mediaRecorder.onstop = async () => {
            isRecording = false;

            micButton?.classList.remove("listening");
            micButton?.setAttribute("aria-label", "Record question");
            micButton?.setAttribute("title", "Record question");

            microphoneStream?.getTracks().forEach(
                (track) => track.stop()
            );

            microphoneStream = null;

            if (token !== recordingToken) return;

            const type =
                mediaRecorder.mimeType || "audio/webm";

            const blob = new Blob(
                recordingChunks,
                { type }
            );

            if (blob.size < 1500) {
                showMicFeedback("No audio captured. Try recording again.", true);
                setStatus(getLocale().ready);
                return;
            }

            await transcribeRecording(
                blob,
                recordingLanguage,
                token
            );
        };

        mediaRecorder.onerror = (event) => {
            console.error(
                "Recording error:",
                event
            );
            showMicFeedback("Recording failed. Try again or type your question.", true);
            setStatus("Microphone error");
        };

        mediaRecorder.start();

    } catch (error) {
        isRecording = false;

        microphoneStream?.getTracks().forEach(
            (track) => track.stop()
        );

        microphoneStream = null;

        micButton?.classList.remove("listening");
        micButton?.setAttribute("aria-label", "Record question");
        micButton?.setAttribute("title", "Record question");

        showMicFeedback("Microphone access failed. Check your browser permissions or type your question.", true);

        setStatus("Microphone error");

        console.error(error);
    }
}


// ============================================================
// 17. WHISPER SPEECH-TO-TEXT
// ============================================================

async function transcribeRecording(
    audioBlob,
    selectedLanguage,
    token
) {
    if (token !== recordingToken) return;

    const fileExtension =
        audioBlob.type.includes("mp4")
            ? "mp4"
            : "webm";

    const form = new FormData();

    form.append(
        "audio",
        audioBlob,
        `question.${fileExtension}`
    );

    form.append("language", selectedLanguage);

    setStatus(
        locales[selectedLanguage].transcribing
    );

    showMicFeedback("Transcribing your recording…");

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/transcribe`,
            {
                method: "POST",
                body: form
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Transcription failed."
            );
        }

        if (token !== recordingToken) return;

        const transcript = String(
            data.text || ""
        ).trim();

        if (!transcript) {
            showMicFeedback("No speech recognized. Try recording again or type your question.", true);

            setStatus(getLocale().ready);
            return;
        }

        console.log(
            "Whisper transcription:",
            transcript
        );

        questionInput.value = transcript;

        setStatus(getLocale().ready);

        questionInput.focus();
        showMicFeedback("Review or edit the transcript, then send it.", true);

    } catch (error) {
        if (token !== recordingToken) return;

        console.error("Whisper error:", error);

        showMicFeedback("Transcription failed. Try recording again or type your question.", true);

        setStatus("Microphone error");
    }
}


// ============================================================
// 18. FORM SUBMISSION
// ============================================================

chatForm?.addEventListener(
    "submit",
    (event) => {
        event.preventDefault();
        sendQuestion();
    }
);


// ============================================================
// 19. CTRL + ENTER SHORTCUT
// ============================================================

questionInput?.addEventListener(
    "keydown",
    (event) => {
        if (
            event.key === "Enter" &&
            (event.ctrlKey || event.metaKey)
        ) {
            event.preventDefault();
            sendQuestion();
        }
    }
);


// ============================================================
// 21. SUGGESTED QUESTIONS
// ============================================================

document.querySelectorAll(".quick-btn").forEach(
    (button) => {
        button.addEventListener("click", () => {
            questionInput.value =
                button.dataset.question ||
                button.textContent.trim();

            questionInput.focus();
        });
    }
);


// ============================================================
// 22. LANGUAGE SWITCHING
// ============================================================

languageSelect?.addEventListener(
    "change",
    () => selectAvatar(avatarByLanguage[getLanguage()])
);


// ============================================================
// 23. MICROPHONE BUTTON
// ============================================================

retryMicButton?.addEventListener("click", startMicrophone);

micButton?.addEventListener(
    "click",
    startMicrophone
);


// ============================================================
// 24. CLEAR CONVERSATION
// ============================================================

clearChatButton?.addEventListener(
    "click",
    resetConversation
);


// ============================================================
// 25. CHECK COLAB CONNECTION
// ============================================================

function setBackendDot(online) {
    const indicator = get("backend-status");
    const label = get("backend-status-label");
    if (!indicator || !label) return;
    indicator.dataset.state = online ? "online" : "offline";
    label.textContent = online ? "SYSTEM READY" : "SERVER OFFLINE";
}

async function checkBackendConnection() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/health`
        );

        if (!response.ok) {
            throw new Error(
                `HTTP ${response.status}`
            );
        }

        const data = await response.json();

        console.log("✅ COLAB BACKEND ONLINE");
        console.log("Health:", data);
        console.log("Whisper:", data.whisper);
        console.log(
            "Avatar Forcing:",
            data.avatar_forcing
        );
        console.log(
            "Pretranslated Q&A:",
            data.pretranslated
        );

        setBackendDot(true);
        return true;

    } catch (error) {
        console.warn(
            "⚠️ COLAB BACKEND OFFLINE:",
            error
        );

        setStatus("AI server offline");

        setBackendDot(false);
        return false;
    }
}


// ============================================================
// 26. INITIALIZE WEBSITE
// ============================================================

function initializeWebsite() {
    if (languageSelect) languageSelect.value = "en";
    selectAvatar(avatarByLanguage.en);

    checkBackendConnection();

    console.log(
        "===================================="
    );

    console.log(
        "RAFFLES UNIVERSITY AI VIRTUAL HELPDESK"
    );

    console.log(
        "Four language-assigned avatars configured."
    );

    console.log(
        "Four languages configured."
    );

    console.log(
        "Whisper microphone enabled."
    );

console.log(
        "Avatar Forcing:",
        ENABLE_TALKING_VIDEO
    );

    console.log(
        "===================================="
    );
}

initializeWebsite();
