# 🕶️ VisionIA • J.A.R.V.I.S. Copilot

Um copiloto tático de visão computacional e assistente de voz inspirado no **J.A.R.V.I.S.**, projetado para rodar no seu smartphone como se fossem óculos inteligentes de alta tecnologia, utilizando o cérebro multimodal do **Google Gemini**.

Agora com suporte a **Modo Standalone (100% no Navegador)**: roda diretamente no **GitHub Pages** ou **Vercel** sem precisar de nenhum servidor ligado!

---

## ⚡ Recursos

* **HUD Tático Sci-Fi:** Interface imersiva com miras holográficas rotativas, linhas de varredura óptica (*scan line*), reator Arc animado e telemetria em tempo real.
* **100% Serverless / GitHub Pages:** Conecta diretamente à API do Google Gemini a partir do navegador do celular.
* **Funciona no 4G/5G na rua:** Acesse pelo link seguro da web em qualquer lugar do mundo com seu fone Bluetooth.
* **Comandos de Voz em Português:** Escuta seu comando via microfone/fone de ouvido e sintetiza a fala do JARVIS com cadência natural.
* **Modo Sentinela (Auto-Visão):** Varredura periódica autônoma do ambiente informando eventos ou alterações no seu campo visual.
* **PWA Instalável:** Adicione à Tela de Início do Android ou iOS (Safari / Chrome) como um app de tela cheia.
* **Segurança e Privacidade:** Sua chave de API fica salva exclusivamente no `localStorage` do seu próprio celular, nunca é enviada a servidores de terceiros.

---

## 🌐 Como Publicar no GitHub Pages (Passo a Passo)

### 1. Crie o repositório no GitHub:
1. Acesse [github.com/new](https://github.com/new) e crie um repositório chamado `vision-ia` (pode ser público ou privado).
2. No seu computador, abra o terminal na pasta do projeto e conecte com o seu repositório:
   ```bash
   git remote add origin https://github.com/SEU_USUARIO/vision-ia.git
   git branch -M main
   git push -u origin main
   ```

### 2. Ativar o GitHub Pages (2 cliques):
1. No seu repositório no GitHub, clique na aba **Settings** (Configurações).
2. No menu lateral esquerdo, clique em **Pages**.
3. Em **Branch**, selecione `main` e a pasta `/ (root)`.
4. Clique em **Save**.
5. Em menos de 1 minuto, o GitHub gerará o seu link oficial:
   👉 `https://SEU_USUARIO.github.io/vision-ia/`

### 3. Usar no Celular:
1. Abra o link gerado no navegador do seu smartphone.
2. Como o GitHub possui certificado SSL oficial, o celular **não dará avisos de segurança** e liberará a câmera e o microfone de primeira!
3. Toque na engrenagem, insira sua chave gratuita do Google Gemini (do [Google AI Studio](https://aistudio.google.com/app/apikey)) e salve.
4. Toque em **"Adicionar à Tela de Início"** no navegador para ter o app em tela inteira sem barras.
5. Coloque seus fones de ouvido Bluetooth e converse com o JARVIS apontando a câmera para onde quiser!

---

## 💻 Ou Rodar Localmente no PC

Se preferir rodar no computador com o backend Python:
1. Dê dois cliques em **`start.bat`**.
2. Abra `https://localhost:8443` ou aponte a câmera do celular para o QR Code gerado no HUD.
