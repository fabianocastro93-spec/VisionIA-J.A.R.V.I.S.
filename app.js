// VisionIA • J.A.R.V.I.S. Copilot - Standalone & Cloud Engine (GitHub Pages / Local)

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
    this.btnQr = document.getElementById('btn-qr');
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

    // Load persistent config from localStorage
    this.config = {
      apiKey: localStorage.getItem('visionia_gemini_key') || '',
      model: localStorage.getItem('visionia_model') || 'gemini-2.0-flash',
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
    this.detectEnvironment();
  }

  initAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    } catch (e) {
      console.warn("AudioContext not supported:", e);
    }
  }

  playSound(type) {
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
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
      console.warn("Camera access warning:", err);
      this.showDialogue("J.A.R.V.I.S.", "Aviso: Sensor óptico bloqueado ou inacessível. Permita o acesso à câmera nas configurações do navegador.");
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
        this.transcriptText.innerText = 'Escutando seu comando de voz...';
        this.playSound('activate');
      };

      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        this.transcriptText.innerText = `"${transcript}"`;
        this.triggerVisionQuery(transcript);
      };

      this.recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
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

    utterance.onstart = () => {
      this.arcReactor.classList.add('active');
    };
    utterance.onend = () => {
      this.arcReactor.classList.remove('active');
    };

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
      this.showDialogue("J.A.R.V.I.S.", "Senhor, insira sua chave gratuita do Google Gemini nas configurações para ativar o núcleo neural.");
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
      if (promptText) {
        this.triggerVisionQuery(promptText);
      }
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

  // Direct Browser Call to Google Gemini (Works 100% on GitHub Pages without server!)
  async callGeminiDirect(snapshotBase64, userPrompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.config.model}:generateContent?key=${this.config.apiKey}`;

    const contents = [];
    // Include brief conversation memory
    for (const msg of this.conversationHistory.slice(-4)) {
      contents.append ? null : contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    }

    const userParts = [];
    if (snapshotBase64) {
      const cleanData = snapshotBase64.includes(',') ? snapshotBase64.split(',')[1] : snapshotBase64;
      userParts.push({
        inline_data: {
          mime_type: "image/jpeg",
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

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${resp.status}`);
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
    this.showDialogue("J.A.R.V.I.S.", "Processando telemetria óptica...");

    const snapshot = this.captureSnapshot();
    const startTime = performance.now();

    try {
      let reply = "";

      // Standalone mode: call Gemini direct from browser
      if (this.config.apiKey) {
        reply = await this.callGeminiDirect(snapshot, userPrompt);
      } else {
        // Fallback to local server if available
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: snapshot,
            prompt: userPrompt,
            history: this.conversationHistory
          })
        });
        if (!response.ok) throw new Error(await response.text());
        const data = await response.json();
        reply = data.reply;
      }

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
      this.speak("Atenção, senhor. Ocorreu uma interrupção na comunicação neural.");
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
      this.showDialogue("J.A.R.V.I.S.", "Modo sentinela ativado. Monitoramento visual contínuo do perímetro iniciado.");
      this.speak("Modo sentinela ativo. Monitorando perímetro.");
      
      this.triggerVisionQuery("Faça uma varredura geral e resuma os pontos mais notáveis.");

      this.sentinelTimer = setInterval(() => {
        if (!this.isProcessing && !this.isListening) {
          this.triggerVisionQuery("Atualização rápida do campo de visão: algo mudou?");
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
    document.getElementById('select-model').value = this.config.model;
    document.getElementById('telemetry-core').innerText = this.config.model.toUpperCase();
    document.getElementById('input-personality').value = this.config.personality;
    document.getElementById('range-rate').value = this.config.voiceRate;
    document.getElementById('val-rate').innerText = this.config.voiceRate;
  }

  async detectEnvironment() {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isGitHub = window.location.hostname.includes('github.io');
    
    if (isGitHub) {
      document.getElementById('telemetry-mode').innerText = 'CLOUD GITHUB';
      const ipList = document.getElementById('ip-list-container');
      if (ipList) {
        ipList.innerHTML = `<span style="color:#00f0ff">Rodando na nuvem GitHub Pages:</span><br><a class="ip-link" href="${window.location.href}">${window.location.href}</a>`;
      }
      this.generateQRCode(window.location.href);
    } else {
      document.getElementById('telemetry-mode').innerText = isLocal ? 'LOCAL PC' : 'LAN MOBILE';
      // Load local server ips if on server
      try {
        const res = await fetch('/api/info');
        if (res.ok) {
          const data = await res.json();
          const ipContainer = document.getElementById('ip-list-container');
          ipContainer.innerHTML = '';
          const port = data.port || 8443;
          let primaryUrl = `https://${data.local_ips[0]}:${port}`;
          data.local_ips.forEach(ip => {
            const url = `https://${ip}:${port}`;
            const a = document.createElement('a');
            a.className = 'ip-link';
            a.href = url;
            a.target = '_blank';
            a.innerText = `🔗 ${url}`;
            ipContainer.appendChild(a);
          });
          this.generateQRCode(primaryUrl);
        }
      } catch (e) {
        this.generateQRCode(window.location.href);
      }
    }
  }

  generateQRCode(url) {
    const qrContainer = document.getElementById('qr-display');
    const encoded = encodeURIComponent(url);
    qrContainer.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encoded}" alt="QR Code" width="200" height="200" style="display:block;">`;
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

    this.btnQr.addEventListener('click', () => {
      this.detectEnvironment();
      this.openModal('modal-qr');
    });
    document.getElementById('btn-close-qr').addEventListener('click', () => this.closeModal('modal-qr'));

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
        alert("Chave do Gemini salva com segurança no seu dispositivo!");
      }
    });

    document.getElementById('btn-save-all-settings').addEventListener('click', () => {
      const key = document.getElementById('input-api-key').value.trim();
      const model = document.getElementById('select-model').value;
      const personality = document.getElementById('input-personality').value;
      const rate = parseFloat(document.getElementById('range-rate').value);

      if (key) {
        this.config.apiKey = key;
        localStorage.setItem('visionia_gemini_key', key);
      }
      this.config.model = model;
      localStorage.setItem('visionia_model', model);

      this.config.personality = personality;
      localStorage.setItem('visionia_personality', personality);

      this.config.voiceRate = rate;
      localStorage.setItem('visionia_rate', rate.toString());

      document.getElementById('telemetry-core').innerText = model.toUpperCase();
      this.closeModal('modal-settings');
      this.playSound('activate');
      this.showDialogue("J.A.R.V.I.S.", "Configurações neurais atualizadas com sucesso, senhor.");
      this.speak("Diretrizes e modelos reconfigurados.");
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.jarvis = new JarvisClient();
});
