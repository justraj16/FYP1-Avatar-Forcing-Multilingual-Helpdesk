(() => {
    const frame = document.querySelector("#hologram-frame");
    const portrait = document.querySelector("#active-avatar");
    const language = document.querySelector("#language-select");

    if (!frame || !portrait || !language) return;

    const clipByLanguage = {
        en: "zara-idle.mp4",
        ms: "amelia-idle.mp4",
        zh: "mei-idle.mp4",
        ta: "priya-idle.mp4"
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const idle = document.createElement("video");
    idle.classList.add("raffles-idle-loop");
    idle.loop = true;
    idle.muted = true;
    idle.playsInline = true;
    idle.preload = "metadata";
    idle.setAttribute("aria-hidden", "true");
    idle.style.cssText = `
        display: none;
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: inherit;
        pointer-events: none;
    `;
    portrait.after(idle);

    let loadedClip = "";
    let loadFailed = false;

    function replyIsShowing() {
        return [...frame.querySelectorAll("video.avatar-video")].some(
            video => video.id !== "idle-video" && !video.hidden
        );
    }

    function canShowIdle() {
        return !document.hidden && !reducedMotion.matches && !replyIsShowing();
    }

    function syncIdle() {
        const clip = clipByLanguage[language.value] || clipByLanguage.en;

        if (loadedClip !== clip) {
            idle.pause();
            idle.style.display = "none";
            loadedClip = clip;
            loadFailed = false;
            idle.src = `assets/idle/${clip}`;
        }

        if (!canShowIdle() || loadFailed) {
            idle.pause();
            idle.style.display = "none";
            return;
        }

        if (idle.paused) {
            const requestedClip = loadedClip;
            idle.play().catch(() => {
                if (loadedClip === requestedClip && idle.paused) {
                    idle.style.display = "none";
                }
            });
        }
    }

    idle.addEventListener("playing", () => {
        idle.style.display = canShowIdle() ? "block" : "none";
    });

    idle.addEventListener("error", () => {
        loadFailed = true;
        idle.style.display = "none";
    });

    language.addEventListener("change", syncIdle);
    document.addEventListener("visibilitychange", syncIdle);
    reducedMotion.addEventListener("change", syncIdle);

    // The answer player adds its video to this frame and removes it when done.
    new MutationObserver(syncIdle).observe(frame, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"]
    });

    syncIdle();
})();