(function () {
  "use strict";

  const STORAGE_KEY = "quadrado_cubo_a11y_v1";

  function initApp() {
    const liveRegion = document.getElementById("a11y-live");
    const toggleBtn = document.getElementById("a11y-toggle");
    const panel = document.getElementById("a11y-panel");

    const fontDecreaseBtn = document.getElementById("font-decrease");
    const fontResetBtn = document.getElementById("font-reset");
    const fontIncreaseBtn = document.getElementById("font-increase");
    const fontPercentEl = document.getElementById("font-percent");

    const contrastBtn = document.getElementById("toggle-contrast");
    const spacingBtn = document.getElementById("toggle-spacing");
    const motionBtn = document.getElementById("toggle-motion");
    const speechBtn = document.getElementById("toggle-speech");
    const resetAllBtn = document.getElementById("reset-all-a11y");

    const slider = document.getElementById("scale-slider");
    const scaleValueEl = document.getElementById("scale-value");
    const outLength = document.getElementById("out-length");
    const outArea = document.getElementById("out-area");
    const outVolume = document.getElementById("out-volume");
    const outRatio = document.getElementById("out-ratio");

    let fontScale = 1;
    let isSpeakingSummary = false;
    let speechTimeoutId = null;

    const state = {
      fontScale: 1,
      highContrast: false,
      readableSpacing: false,
      reduceMotion: false
    };

    function announce(message) {
      if (!liveRegion) return;
      liveRegion.textContent = "";
      window.setTimeout(() => {
        liveRegion.textContent = message;
      }, 30);
    }

    function saveState() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (_) {
        // Ignora bloqueios de armazenamento do navegador
      }
    }

    function loadState() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (typeof parsed.fontScale === "number") {
          state.fontScale = parsed.fontScale;
        }
        state.highContrast = Boolean(parsed.highContrast);
        state.readableSpacing = Boolean(parsed.readableSpacing);
        state.reduceMotion = Boolean(parsed.reduceMotion);
      } catch (_) {
        // Ignora JSON inválido ou armazenamento indisponível
      }
    }

    function setPanelOpen(isOpen, restoreFocus = false) {
      if (!panel || !toggleBtn) return;
      panel.classList.toggle("open", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(isOpen));

      if (isOpen) {
        const firstFocusable = panel.querySelector("button, [href], input, [tabindex]:not([tabindex='-1'])");
        if (firstFocusable) {
          firstFocusable.focus();
        }
        announce("Menu de acessibilidade aberto.");
      } else if (restoreFocus) {
        toggleBtn.focus();
      }
    }

    if (toggleBtn && panel) {
      toggleBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        const isOpen = !panel.classList.contains("open");
        setPanelOpen(isOpen, false);
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && panel.classList.contains("open")) {
          setPanelOpen(false, true);
        }
      });

      document.addEventListener("click", (event) => {
        if (!event.target.closest(".accessibility-wrapper") && panel.classList.contains("open")) {
          setPanelOpen(false, false);
        }
      });
    }

    function applyFontScale(nextScale, shouldAnnounce = true) {
      const clamped = Math.min(1.5, Math.max(0.85, Number(Number(nextScale).toFixed(2))));
      fontScale = Number.isNaN(clamped) ? 1 : clamped;
      state.fontScale = fontScale;

      document.documentElement.style.setProperty("--font-scale", String(fontScale));
      const pct = Math.round(fontScale * 100);
      if (fontPercentEl) {
        fontPercentEl.textContent = `${pct}%`;
      }

      saveState();
      if (shouldAnnounce) {
        announce(`Tamanho do texto ajustado para ${pct} por cento.`);
      }
    }

    if (fontDecreaseBtn) {
      fontDecreaseBtn.addEventListener("click", () => applyFontScale(fontScale - 0.1, true));
    }
    if (fontResetBtn) {
      fontResetBtn.addEventListener("click", () => applyFontScale(1, true));
    }
    if (fontIncreaseBtn) {
      fontIncreaseBtn.addEventListener("click", () => applyFontScale(fontScale + 0.1, true));
    }

    function applyBodyToggle(button, stateKey, className, active, labelOn, labelOff, shouldAnnounce = true) {
      state[stateKey] = active;
      document.body.classList.toggle(className, active);
      if (button) {
        button.setAttribute("aria-pressed", String(active));
      }
      saveState();
      if (shouldAnnounce) {
        announce(active ? labelOn : labelOff);
      }
    }

    function bindToggleButton(button, stateKey, className, labelOn, labelOff) {
      if (!button) return;
      button.addEventListener("click", () => {
        const nextActive = !document.body.classList.contains(className);
        applyBodyToggle(button, stateKey, className, nextActive, labelOn, labelOff, true);
      });
    }

    bindToggleButton(
      contrastBtn,
      "highContrast",
      "high-contrast",
      "Alto contraste ativado.",
      "Alto contraste desativado."
    );

    bindToggleButton(
      spacingBtn,
      "readableSpacing",
      "readable-spacing",
      "Maior espaçamento entre letras e linhas ativado.",
      "Maior espaçamento desativado."
    );

    bindToggleButton(
      motionBtn,
      "reduceMotion",
      "reduce-motion",
      "Redução de movimento ativada.",
      "Redução de movimento desativada."
    );

    function resetSpeechUi() {
      isSpeakingSummary = false;
      if (speechTimeoutId !== null) {
        window.clearTimeout(speechTimeoutId);
        speechTimeoutId = null;
      }
      if (speechBtn) {
        speechBtn.setAttribute("aria-pressed", "false");
        speechBtn.textContent = "Ouvir Resumo";
      }
    }

    function stopSpeech() {
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (_) {
          // Ignora erro ao cancelar síntese
        }
      }
      resetSpeechUi();
    }

    if (speechBtn) {
      speechBtn.addEventListener("click", () => {
        const hasSpeech =
          "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance !== "undefined";

        if (!hasSpeech) {
          announce("Leitura em voz alta não suportada neste navegador.");
          return;
        }

        if (isSpeakingSummary || window.speechSynthesis.speaking) {
          stopSpeech();
          announce("Leitura em voz alta interrompida.");
          return;
        }

        const summaryText =
          "Lei do Quadrado-Cubo: quando o tamanho de um objeto aumenta por um fator k, " +
          "sua área cresce ao quadrado e seu volume cresce ao cubo. Por isso, estruturas e " +
          "organismos maiores exigem adaptações proporcionais.";

        stopSpeech();
        isSpeakingSummary = true;
        speechBtn.setAttribute("aria-pressed", "true");
        speechBtn.textContent = "Parar Áudio";

        speechTimeoutId = window.setTimeout(() => {
          if (!isSpeakingSummary) return;

          try {
            const utterance = new window.SpeechSynthesisUtterance(summaryText);
            utterance.lang = "pt-BR";
            utterance.rate = 1;
            utterance.onend = () => resetSpeechUi();
            utterance.onerror = () => resetSpeechUi();

            window.speechSynthesis.speak(utterance);
            announce("Iniciando leitura do resumo.");
          } catch (_) {
            resetSpeechUi();
            announce("Não foi possível iniciar a leitura em voz alta.");
          }
        }, 80);
      });
    }

    window.addEventListener("beforeunload", stopSpeech);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && isSpeakingSummary) {
        stopSpeech();
      }
    });

    if (resetAllBtn) {
      resetAllBtn.addEventListener("click", () => {
        applyBodyToggle(contrastBtn, "highContrast", "high-contrast", false, "", "", false);
        applyBodyToggle(spacingBtn, "readableSpacing", "readable-spacing", false, "", "", false);
        applyBodyToggle(motionBtn, "reduceMotion", "reduce-motion", false, "", "", false);
        stopSpeech();
        applyFontScale(1, false);
        announce("Todas as opções de acessibilidade foram redefinidas.");
      });
    }

    function updateSimulator() {
      if (!slider) return;
      const rawK = Number.parseInt(slider.value, 10);
      const k = Number.isNaN(rawK) ? 1 : Math.max(1, rawK);

      const area = 6 * k * k;
      const volume = k * k * k;
      const ratio = (6 / k).toFixed(2).replace(".", ",");

      if (scaleValueEl) scaleValueEl.textContent = `${k}×`;
      if (outLength) outLength.textContent = `${k} u`;
      if (outArea) outArea.textContent = `${area.toLocaleString("pt-BR")} u²`;
      if (outVolume) outVolume.textContent = `${volume.toLocaleString("pt-BR")} u³`;
      if (outRatio) outRatio.textContent = `${ratio} u⁻¹`;
    }

    if (slider) {
      slider.addEventListener("input", updateSimulator);
      slider.addEventListener("change", updateSimulator);
    }

    // Restaura preferências salvas e inicializa simulador
    loadState();
    applyFontScale(state.fontScale, false);
    applyBodyToggle(contrastBtn, "highContrast", "high-contrast", state.highContrast, "", "", false);
    applyBodyToggle(spacingBtn, "readableSpacing", "readable-spacing", state.readableSpacing, "", "", false);
    applyBodyToggle(motionBtn, "reduceMotion", "reduce-motion", state.reduceMotion, "", "", false);
    updateSimulator();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp, { once: true });
  } else {
    initApp();
  }
})();
