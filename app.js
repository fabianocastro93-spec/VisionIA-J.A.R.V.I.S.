// VisionIA • J.A.R.V.I.S. Copilot (Google Gemini 2.0 Flash • Mobile 4G Engine)

const DEFAULT_JARVIS_PROMPT = `Você é o J.A.R.V.I.S., um copiloto e assistente de visão computacional em tempo real altamente sofisticado, observador, prestativo e com uma ponta sutil de elegância, respeito e inteligência tática britânica.
Você analisa o que o usuário está vendo através da câmera em primeira pessoa (como se estivesse nos óculos inteligentes dele) e responde às dúvidas e comandos com precisão cirúrgica.

Diretrizes obrigatórias:
1. Responda SEMPRE em português do Brasil, de forma concisa, fluida e natural, ideal para ser ouvida por voz em um fone de ouvido (evite markdown como tabelas, asteriscos excessivos ou listas longas, prefira sentenças diretas e sonoras).
2. Pode chamar o usuário cordialmente de 'senhor' ou 'chefe' de forma natural quando couber.
3. Identifique objetos, textos, placas, perigos, detalhes visuais, leia documentos ou dê conselhos táticos conforme o usuário solicitar.
4. Se o usuário apenas disser algo como 'o que você vê?' ou 'analise o ambiente', faça um resumo rápido dos elementos mais notáveis e relevantes do campo de visão.
5. Se a imagem estiver muito escura, borrada ou obstruída, avise com elegância.`;

class JarvisClient {
  constructor() {
    this.video = document.getElementById('video-feed');
    this.canvas = document.getElementById('snapshot-canvas');
    this.transcriptText = document.getElementById('transcript-text');
    this.speakerTag = document.getElementById('speaker-tag');
    this.arcReactor = document.getElementById('arc-reactor');
    this.scanLine = document.getElementById('scan-line');
    this.btnTalk = document.getElementById('btn-talk');
    this.btnFlipCam = document.getElementById('btn-flip-cam');
    this.btnSentinel = document.getElementById('btn-sentinel');
    this.btnSettings = document.getElementById('btn-settings');
    this.telemetryLatency = document.getElementById('telemetry-latency');

    this.currentFacingMode = 'environment';
    this.stream = null;
    this.isListening = false;
    this.isProcessing = false;
    this.isSentinelActive = false;
    this.sentinelTimer = null;
    this.conversationHistory = [];

    this.audioCtx = null;
    this.recognition = null;
    this.voices = [];

    this.config = {
      apiKey: localStorage.getItem('visionia_gemini_key') || '',
      model: localStorage.getItem('visionia_gemini_model') || 'gemini-2.0-flash',
      personality: localStorage.getItem('visionia_personality') || DEFAULT_JARVIS_PROMPT,
      voiceRate: parseFloat(localStorage.getItem('visionia_rate') || '1.05'),
      voicePitch: parseFloat(localStorage.getItem('visionia_pitch') || '0.95')
    };

    this.initAudioContext();
    this.initCamera();
    this.initSpeechRecognition();
    this.initSpeechSynthesis();
    this.bindEvents();
    this.applyConfigToUI();

    document.getElementById('telemetry-core').innerText = 'GEMINI 2.0 FLASH';
    document.getElementById('telemetry-mode').innerText = 'MOBILE 4G';
  }

  initAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.audioCtx = new AudioCtx();
    } catch (e) {
      console.warn("AudioContext não suportado:", e);
    }
  }

  playSound(type) {
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    const now = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    if (type === 'activate') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'process') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'reply') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.06);
      osc.frequency.setValueAtTime(783.99, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  }

  async initCamera() {
    try {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
      }
      const constraints = {
        video: {
          facingMode: { ideal: this.currentFacingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.video.srcObject = this.stream;
    } catch (err) {
      console.warn("Erro de câmera:", err);
      this.showDialogue("J.A.R.V.I.S.", "Aviso: Sensor óptico bloqueado. Por favor, libere a permissão de câmera no navegador.");
    }
  }

  flipCamera() {
    this.currentFacingMode = this.currentFacingMode === 'environment' ? 'user' : 'environment';
    this.playSound('activate');
    this.initCamera();
  }

  initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.lang = 'pt-BR';
      this.recognition.continuous = false;
      this.recognition.interimResults = false;

      this.recognition.onstart = () => {
        this.isListening = true;
        this.btnTalk.classList.add('listening');
        this.arcReactor.classList.add('active');
        document.getElementById('btn-talk-label').innerText = 'ESCUTANDO...';
        this.speakerTag.innerText = 'VOCÊ (COMANDO)';
        this.transcriptText.innerText = 'Escutando sua voz...';
        this.playSound('activate');
      };

      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        this.transcriptText.innerText = `"${transcript}"`;
        this.triggerVisionQuery(transcript);
      };

      this.recognition.onerror = (event) => {
        console.warn("Speech error:", event.error);
        this.stopListeningUI();
        if (event.error === 'no-speech') {
          this.triggerVisionQuery("O que você está vendo agora? Analise o ambiente.");
        }
      };

      this.recognition.onend = () => {
        this.stopListeningUI();
      };
    }
  }

  initSpeechSynthesis() {
    if ('speechSynthesis' in window) {
      const loadVoices = () => {
        this.voices = window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  speak(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const cleanText = text.replace(/[*#_`~>\[\]\(\)]/g, ' ').replace(/\s+/g, ' ').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'pt-BR';
    utterance.rate = this.config.voiceRate || 1.05;
    utterance.pitch = this.config.voicePitch || 0.95;

    const ptVoices = this.voices.filter(v => v.lang.startsWith('pt'));
    if (ptVoices.length > 0) {
      const preferred = ptVoices.find(v => v.name.includes('Google') || v.name.includes('Luciana') || v.name.includes('Daniel') || v.name.includes('Natural')) || ptVoices[0];
      utterance.voice = preferred;
    }

    utterance.onstart = () => this.arcReactor.classList.add('active');
    utterance.onend = () => this.arcReactor.classList.remove('active');

    window.speechSynthesis.speak(utterance);
  }

  stopListeningUI() {
    this.isListening = false;
    this.btnTalk.classList.remove('listening');
    this.arcReactor.classList.remove('active');
    document.getElementById('btn-talk-label').innerText = 'FALAR COM JARVIS';
  }

  toggleTalk() {
    if (this.isProcessing) return;

    if (!this.config.apiKey) {
      this.openModal('modal-settings');
      this.showDialogue("J.A.R.V.I.S.", "Senhor, insira sua chave gratuita do Google Gemini nas configurações para ativar a visão.");
      return;
    }

    if (this.recognition) {
      if (this.isListening) {
        this.recognition.stop();
      } else {
        try {
          this.recognition.start();
        } catch (e) {
          this.recognition.stop();
        }
      }
    } else {
      const promptText = prompt("Comando para o JARVIS:", "O que você está vendo?");
      if (promptText) this.triggerVisionQuery(promptText);
    }
  }

  captureSnapshot() {
    if (!this.video || this.video.videoWidth === 0) return null;
    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;
    const ctx = this.canvas.getContext('2d');
    ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
    return this.canvas.toDataURL('image/jpeg', 0.82);
  }

  // Chamada 100% Direta no Navegador para o Google Gemini (liberada para mobile e web)
  async callGeminiDirect(snapshotBase64, userPrompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.config.model}:generateContent?key=${this.config.apiKey}`;

    const contents = [];
    for (const msg of this.conversationHistory.slice(-4)) {
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    }

    const userParts = [];
    if (snapshotBase64) {
      const cleanData = snapshotBase64.includes(',') ? snapshotBase64.split(',')[1] : snapshotBase64;
      userParts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: cleanData
        }
      });
    }

    userParts.push({ text: userPrompt || "Analise a visão atual." });
    contents.push({
      role: "user",
      parts: userParts
    });

    const payload = {
      contents: contents,
      systemInstruction: {
        parts: [{ text: this.config.personality }]
      },
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 450
      }
    };

    let resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    // Fallback automatico para gemini-1.5-flash caso 2.0 nao esteja disponivel na regiao/chave
    if (!resp.ok && resp.status === 404) {
      const fallbackUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.config.apiKey}`;
      resp = await fetch(fallbackUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      const msg = err.error?.message || `Erro HTTP ${resp.status}`;
      throw new Error(msg);
    }

    const data = await resp.json();
    const candidate = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidate) {
      throw new Error("Resposta da IA vazia.");
    }
    return candidate.trim();
  }

  async triggerVisionQuery(userPrompt) {
    if (this.isProcessing) return;
    this.isProcessing = true;
    this.scanLine.classList.add('active');
    this.playSound('process');
    this.showDialogue("J.A.R.V.I.S.", "Processando visão com Gemini 2.0...");

    const snapshot = this.captureSnapshot();
    const startTime = performance.now();

    try {
      const reply = await this.callGeminiDirect(snapshot, userPrompt);
      const elapsed = Math.round(performance.now() - startTime);
      this.telemetryLatency.innerText = `${elapsed} ms`;

      this.playSound('reply');
      this.showDialogue("J.A.R.V.I.S.", reply);
      this.speak(reply);

      this.conversationHistory.push({ role: "user", text: userPrompt });
      this.conversationHistory.push({ role: "model", text: reply });
      if (this.conversationHistory.length > 8) {
        this.conversationHistory.shift();
        this.conversationHistory.shift();
      }
    } catch (e) {
      this.showDialogue("ALERTA NEURAL", `Falha: ${e.message}`);
      this.speak("Atenção, senhor. Houve uma falha na comunicação com o Gemini.");
    } finally {
      this.isProcessing = false;
      this.scanLine.classList.remove('active');
    }
  }

  toggleSentinel() {
    this.isSentinelActive = !this.isSentinelActive;
    this.btnSentinel.classList.toggle('active', this.isSentinelActive);
    this.playSound('activate');

    if (this.isSentinelActive) {
      document.getElementById('sentinel-label').innerText = 'SENTINELA ON';
      this.showDialogue("J.A.R.V.I.S.", "Modo sentinela ativado. Monitoramento contínuo iniciado com Gemini.");
      this.speak("Sentinela ativa. Monitorando perímetro.");
      
      this.triggerVisionQuery("Faça uma varredura geral e resuma os pontos mais notáveis.");

      this.sentinelTimer = setInterval(() => {
        if (!this.isProcessing && !this.isListening) {
          this.triggerVisionQuery("Atualização rápida do campo de visão: algo relevante mudou?");
        }
      }, 18000);
    } else {
      document.getElementById('sentinel-label').innerText = 'SENTINELA';
      clearInterval(this.sentinelTimer);
      this.sentinelTimer = null;
      this.showDialogue("J.A.R.V.I.S.", "Modo sentinela desativado.");
    }
  }

  showDialogue(speaker, text) {
    this.speakerTag.innerText = speaker;
    this.transcriptText.innerText = text;
  }

  applyConfigToUI() {
    if (this.config.apiKey) {
      document.getElementById('input-api-key').value = this.config.apiKey;
    } else {
      setTimeout(() => this.openModal('modal-settings'), 800);
    }
    document.getElementById('input-personality').value = this.config.personality;
    document.getElementById('range-rate').value = this.config.voiceRate;
    document.getElementById('val-rate').innerText = this.config.voiceRate;
  }

  openModal(id) {
    document.getElementById(id).classList.add('show');
  }

  closeModal(id) {
    document.getElementById(id).classList.remove('show');
  }

  bindEvents() {
    this.btnTalk.addEventListener('click', () => {
      this.initAudioContext();
      this.toggleTalk();
    });

    this.btnFlipCam.addEventListener('click', () => this.flipCamera());
    this.btnSentinel.addEventListener('click', () => this.toggleSentinel());

    this.btnSettings.addEventListener('click', () => this.openModal('modal-settings'));
    document.getElementById('btn-close-settings').addEventListener('click', () => this.closeModal('modal-settings'));

    document.getElementById('range-rate').addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      document.getElementById('val-rate').innerText = val;
      this.config.voiceRate = val;
    });

    document.getElementById('btn-save-key').addEventListener('click', () => {
      const key = document.getElementById('input-api-key').value.trim();
      if (key) {
        this.config.apiKey = key;
        localStorage.setItem('visionia_gemini_key', key);
        alert("Chave do Gemini salva com sucesso no seu celular!");
      }
    });

    document.getElementById('btn-save-all-settings').addEventListener('click', () => {
      const key = document.getElementById('input-api-key').value.trim();
      const personality = document.getElementById('input-personality').value;
      const rate = parseFloat(document.getElementById('range-rate').value);

      if (key) {
        this.config.apiKey = key;
        localStorage.setItem('visionia_gemini_key', key);
      }

      this.config.personality = personality;
      localStorage.setItem('visionia_personality', personality);

      this.config.voiceRate = rate;
      localStorage.setItem('visionia_rate', rate.toString());

      this.closeModal('modal-settings');
      this.playSound('activate');
      this.showDialogue("J.A.R.V.I.S.", "Configurações neurais do Gemini atualizadas, senhor.");
      this.speak("Diretrizes e modelos calibrados.");
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.jarvis = new JarvisClient();
});
