
FluencyAI
FluencyAI is a desktop application built with Electron + React + TypeScript, designed to help users learn languages through AI conversation, intelligent vocabulary generation, and flashcard-based study.
The application allows users to practice languages interactively while automatically building a personalized vocabulary system tailored to the learner.

Main Features

  AI Chat

    Conversation with an AI language tutor powered by Google Gemini API.

    The AI responds in the selected language:
      Spanish
      English
      Chinese

    Designed to simulate real conversational practice.
  
  Automatic Vocabulary Generation

    Button to generate 20 words related to the active language.
    Prevents generating words the user already has.
    Automatically stores:
      word
      Spanish translation
      pinyin (if the selected language is Chinese)

Vocabulary Management

    Users can:
      Add words manually.
      Avoid duplicate words already stored.
      Automatically store:
        word
        Spanish translation
        pinyin (if the language is Chinese)

Technologies Used
  
    Electron — Desktop application framework
    React + TypeScript
    Firebase Firestore
    Google Gemini API
    Web Speech API (word pronunciation)
    Vite
  
Project Status

    Currently includes:
      AI chat
      automatic vocabulary generation
      Firebase storage
      word pronunciation
      flashcard system

Planned Improvements

      Spaced repetition system (similar to Anki)
      learning statistics
      voice selection
      more languages
