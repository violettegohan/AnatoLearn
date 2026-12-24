# AnatoLearn — Anatomy Learning Platform

A beginner-friendly interactive anatomy learning web application built with Python, Flask, SQLite, HTML, CSS and JavaScript.

## Features
- Dashboard with learning overview
- Interactive flashcards
- Multiple-choice anatomy quiz with explanations
- Identification practice using written clues
- SQLite-backed quiz history and progress statistics

## Requirements
- Python 3.10 or newer
- pip

## Setup (macOS)

1. Open Terminal and move into this project folder.
2. Create a virtual environment:

   ```bash
   python3 -m venv venv
   ```

3. Activate it:

   ```bash
   source venv/bin/activate
   ```

4. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

5. Start the application:

   ```bash
   python app.py
   ```

6. Open the local address shown in Terminal (normally http://127.0.0.1:5000).

The SQLite database file `anatolearn.db` is created automatically when the app starts. Quiz attempts are saved there.

## Project structure

```text
AnatoLearn/
├── app.py
├── requirements.txt
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── css/
    │   └── style.css
    └── js/
        └── script.js
```

## Notes
- This is an educational starter application, not a clinical reference.
- The sample anatomy content should be checked against your course textbook or lecturer's materials before academic use.
- The app currently uses a single local student experience; login and multi-user accounts are not included.
