FYP1 - Avatar-Forcing-Inspired Multilingual Virtual Helpdesk for Raffles University
===============================================================================================

Student Information
-------------------
Student Name : KavieRaj ElanGovan
Student ID   : BAI_B2009F-2409001
Programme    : Bachelor of Information System in Artificial Intelligence
Module       : FYP I
University   : Raffles University, Malaysia
Project      : Final Year Project I (FYP1)
Semester     : September 2026
Supervisor   : Dr. Ng Choon Ching

Project Description
-------------------
This Final Year Project I develops a multilingual AI virtual helpdesk for Raffles
University. Users ask university-related questions by text or voice. The system
retrieves answers from a predefined university FAQ knowledge base and presents
them through a web interface with multilingual talking avatars.

The prototype supports four languages, each with its own avatar:

    Language           Avatar    Edge-TTS voice
    English            Zara      Jenny
    Bahasa Melayu      Amelia    Yasmin
    Mandarin Chinese   Mei       Xiaoxiao
    Tamil              Priya     Pallavi

The website changes the avatar automatically when the language is changed.

System workflow:
    User question -> language selection -> speech recognition (if voice is used)
    -> FAQ matching/retrieval -> answer -> pre-generated talking-avatar video
    -> website playback

Repository Structure
--------------------
01_Report/
    Final FYP1 report (PDF).

02_Presentation/
    Final presentation slides.

03_Source_Code/
    Backend/
        FYP1_Website_Colab_Backend.ipynb
            Flask backend run in Google Colab. Loads the FAQ data, cached
            translations, video manifests, Faster-Whisper and the retrieval
            model, then exposes the API through Cloudflare Tunnel.
            Endpoints: /api/health, /api/ask, /api/transcribe, /media.
            Later cells add the revised answers, question aliases and the
            160 predefined API checks.

    Colab_Notebooks/
        FYP1_AvatarForcing_400_QNA.ipynb
            Offline Avatar Forcing generation of the FAQ talking-avatar videos
            (segmented rendering with a persistent manifest/cache).
        FYP1_Five_Avatar_Idle_Animation.ipynb
            Idle avatar animation generation (LivePortrait-based).

    Data/
        Reference copies of the data files the backend uses:
        selected_110_qna.json          110 selected FAQ entries
        raffles_qna_clean.json         Original cleaned FAQ dataset (126 entries)
        qna_pretranslated_nllb.json    Cached NLLB translations (110 x 3 languages)
        raffles_friendly_dialogue.json Friendly dialogue intents and replies
        manifest.json                  FAQ video manifest
        friendly_manifest.json         Friendly dialogue video manifest
        revised_manifest.json          Manifest of the 20 revised FAQ responses
                                       (copy of Revised_Basic_FAQs/manifest.json)

    Frontend/
        Raffles AI Receptionist Codes/
            index.html, style.css, script.js, raffles-idle-avatars.js
            assets/   Avatar portraits, logo and idle animation videos.
                      Keep this folder next to index.html (relative paths).

04_Demo/
    demo_link.txt   Link to the prototype demonstration video (YouTube).

README.txt

Main Technologies
-----------------
- Python, Flask
- HTML, CSS and JavaScript
- Google Colab and Google Drive
- Faster-Whisper Base (CPU, INT8) for speech recognition
- paraphrase-multilingual-MiniLM-L12-v2 for semantic FAQ retrieval
- NLLB-200 distilled 600M for FAQ translation (translations are pre-computed
  and cached; the backend reads the cached file)
- Edge-TTS for speech synthesis
- Avatar Forcing (pretrained) for offline talking-avatar generation
- LivePortrait for idle animation
- FFmpeg (16 kHz mono audio preprocessing)
- PyTorch
- Cloudflare Tunnel

FAQ Retrieval
-------------
1. Exact, alias and friendly-dialogue matching is tried first.
2. If none matches, semantic retrieval with
   paraphrase-multilingual-MiniLM-L12-v2 is used, with a cosine similarity
   threshold of 0.45.
3. Questions below the threshold receive an out-of-scope reply.

Prototype Information
---------------------
- 110 selected university FAQ entries (from 126 original entries)
- Four supported languages
- 330 cached NLLB translations (110 x 3 additional languages)
- 440 FAQ talking-avatar videos (110 x 4 languages)
- 48 friendly-dialogue videos
- 20 revised FAQ responses across four languages
- 160/160 predefined API checks passed
  (these are predefined functional checks, not overall retrieval accuracy)

How to Run the Prototype
------------------------
The prototype has two parts: a backend in Google Colab and a website opened
locally in VS Code.

Step 1: Access the project data
    1. Open the shared Google Drive folder:
       [https://drive.google.com/drive/folders/1Pq3kHA0_r24GPW3RHiSsWXN5j7KfD0je?usp=sharing]
    2. Click Organize -> Add shortcut -> My Drive, so the folder appears as
       My Drive/FYP1_Avatar_Forcing_CLEAN
       The backend reads its data and the 488 pre-generated videos from this
       exact path.

Step 2: Start the backend (Google Colab)
    1. Open 03_Source_Code/Backend/FYP1_Website_Colab_Backend.ipynb in Google Colab.
    2. Click Runtime -> Run all and allow Google Drive access when asked.
       All cells must run, because the later cells load the revised answers
       and aliases. A GPU is not required for the backend.
    3. Copy the full link printed under
       "Copy this full API_BASE_URL into script.js".

Step 3: Connect the website
    1. Open 03_Source_Code/Frontend/Raffles AI Receptionist Codes/
       in VS Code.
    2. In script.js, replace the value of API_BASE_URL (line 13) with the
       copied link, then save the file.

Step 4: Open the website
    1. Install the Live Server extension in VS Code.
    2. Right-click index.html -> Open with Live Server (Chrome or Edge).
    3. The status indicator should show SYSTEM READY.
    4. Choose a language, then type a question or use the microphone.

Running notes
    - The Cloudflare link changes every time the backend starts, so Step 3
      must be repeated after each restart.
    - The website must be opened through Live Server. The backend only accepts
      requests from localhost, and the microphone does not work when
      index.html is opened directly as a file.
    - The website shows SERVER OFFLINE when the Colab backend is not running.
    - The 03_Source_Code/Data/ folder contains reference copies. The running backend reads
      its data from Google Drive.

Generated Media
---------------
The 440 FAQ videos and 48 friendly-dialogue videos are stored in the shared
Google Drive folder because of their size:
    05_Generated_Videos/AvatarForcing_400/Finished_Videos
The 20 revised FAQ videos are stored in:
    05_Generated_Videos/AvatarForcing_400/Revised_Basic_FAQs
The four idle animation videos are included in:
    03_Source_Code/Frontend/Raffles AI Receptionist Codes/assets/idle/

If a talking video is unavailable, the written answer remains available in
the website.

Demonstration Video
-------------------
The demonstration video is hosted on YouTube because of its size:
https://youtu.be/K_KYpgl6Uno

Source Code / Repository
------------------------
GitHub Repository:
https://github.com/justraj16/FYP1-Avatar-Forcing-Multilingual-Helpdesk

AI Models
---------
The project integrates pretrained AI models and tools rather than training a
new foundation model. The contribution is the integration of Avatar-Forcing-
inspired talking avatars into a multilingual university helpdesk. A new
Avatar Forcing model was not developed.

Known Limitations
-----------------
- Real-time avatar generation was not achieved because of GPU and resource
  limitations; the avatar videos are pre-generated offline.
- FAQ knowledge is predefined.
- The backend uses a temporary Google Colab and Cloudflare Tunnel setup, so it
  is available only while the Colab session is running.
- MeloTTS had dependency issues, so Edge-TTS was used.
- Avatar naturalness and transition quality have not been formally evaluated.
- Comprehensive evaluation (FAQ accuracy, response latency, language switching
  and perceived naturalness) is planned for FYP II.

Project Status
--------------
Final Year Project I prototype completed.

End of README
