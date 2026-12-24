from flask import Flask, jsonify, render_template, request
import sqlite3
from pathlib import Path

app = Flask(__name__)
DB_PATH = Path(__file__).with_name("anatolearn.db")

FLASHCARDS = [
    ("Anatomical position", "The standard reference position: standing upright, facing forward, arms at the sides, palms facing forward, and feet directed forward.", "General Anatomy"),
    ("Superior", "Toward the head or upper part of the body; above.", "Directional Terms"),
    ("Inferior", "Away from the head or toward the lower part of the body; below.", "Directional Terms"),
    ("Medial", "Closer to the midline of the body.", "Directional Terms"),
    ("Lateral", "Farther from the midline of the body.", "Directional Terms"),
    ("Proximal", "Closer to the trunk or to the point of origin of a structure.", "Directional Terms"),
    ("Distal", "Farther from the trunk or from the point of origin of a structure.", "Directional Terms"),
    ("Anterior", "Toward the front of the body; also called ventral.", "Directional Terms"),
    ("Posterior", "Toward the back of the body; also called dorsal.", "Directional Terms"),
    ("Femur", "The thigh bone. It is the longest and strongest bone in the human body.", "Skeletal System"),
    ("Humerus", "The bone of the upper arm, extending from the shoulder to the elbow.", "Skeletal System"),
    ("Scapula", "The shoulder blade; a flat, triangular bone on the posterior aspect of the thorax.", "Skeletal System"),
    ("Sternum", "The breastbone; a flat bone in the anterior midline of the thorax.", "Skeletal System"),
    ("Diaphragm", "A dome-shaped skeletal muscle that separates the thoracic and abdominal cavities and is the main muscle of inspiration.", "Muscular System"),
    ("Trachea", "The airway that conducts air from the larynx toward the bronchi.", "Respiratory System"),
    ("Aorta", "The largest artery; it carries oxygenated blood from the left ventricle to the systemic circulation.", "Cardiovascular System"),
]

QUESTIONS = [
    ("Which anatomical term means closer to the midline of the body?", ["Lateral", "Medial", "Distal", "Inferior"], 1, "Medial means toward the body's midline."),
    ("Which bone is found in the thigh?", ["Humerus", "Radius", "Femur", "Scapula"], 2, "The femur is the thigh bone."),
    ("Which structure separates the thoracic and abdominal cavities?", ["Sternum", "Diaphragm", "Trachea", "Aorta"], 1, "The diaphragm forms the muscular partition between these cavities."),
    ("Which term means farther from the point of origin of a structure?", ["Proximal", "Superior", "Distal", "Anterior"], 2, "Distal means farther from the trunk or point of origin."),
    ("Which bone is also known as the shoulder blade?", ["Scapula", "Sternum", "Femur", "Humerus"], 0, "The scapula is the shoulder blade."),
    ("Which blood vessel carries blood away from the left ventricle?", ["Vena cava", "Pulmonary vein", "Aorta", "Pulmonary artery"], 2, "The aorta carries oxygenated blood from the left ventricle to the body."),
    ("The standard anatomical position has the palms facing which direction?", ["Posteriorly", "Medially", "Anteriorly", "Inferiorly"], 2, "In anatomical position, the palms face anteriorly."),
    ("Which structure conducts air toward the bronchi?", ["Oesophagus", "Trachea", "Aorta", "Diaphragm"], 1, "The trachea is the airway between the larynx and bronchi."),
]

def connect_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with connect_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS quiz_attempts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                score INTEGER NOT NULL,
                total INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

@app.route("/")
def home():
    return render_template("index.html")

@app.get("/api/flashcards")
def get_flashcards():
    return jsonify([{"id": i, "front": card[0], "back": card[1], "category": card[2]}
                    for i, card in enumerate(FLASHCARDS)])

@app.get("/api/questions")
def get_questions():
    # Correct answers are intentionally not sent to the browser before submission.
    return jsonify([{"id": i, "question": q[0], "options": q[1]}
                    for i, q in enumerate(QUESTIONS)])

@app.post("/api/submit-quiz")
def submit_quiz():
    data = request.get_json(silent=True) or {}
    answers = data.get("answers", {})
    if not isinstance(answers, dict):
        return jsonify({"error": "Answers must be provided as an object."}), 400

    score = 0
    feedback = []
    for i, item in enumerate(QUESTIONS):
        selected = answers.get(str(i))
        correct = item[2]
        is_correct = selected == correct
        score += int(is_correct)
        feedback.append({
            "question": item[0],
            "selected": selected,
            "correct": correct,
            "is_correct": is_correct,
            "explanation": item[3]
        })

    with connect_db() as conn:
        conn.execute("INSERT INTO quiz_attempts (score, total) VALUES (?, ?)",
                     (score, len(QUESTIONS)))

    return jsonify({"score": score, "total": len(QUESTIONS), "feedback": feedback})

@app.get("/api/progress")
def get_progress():
    with connect_db() as conn:
        rows = conn.execute(
            "SELECT score, total, created_at FROM quiz_attempts ORDER BY id DESC"
        ).fetchall()
    attempts = [dict(row) for row in rows]
    total_attempts = len(attempts)
    average = round(sum(a["score"] / a["total"] * 100 for a in attempts) / total_attempts) if total_attempts else 0
    best = max((round(a["score"] / a["total"] * 100) for a in attempts), default=0)
    return jsonify({
        "attempts": total_attempts,
        "average": average,
        "best": best,
        "recent": attempts[:5]
    })

@app.get("/api/identification")
def get_identification():
    # Text-based structure identification starter activity.
    items = [
        {"prompt": "Which bone forms the upper arm?", "answer": "humerus", "hint": "It articulates with the scapula at the shoulder."},
        {"prompt": "Which muscle is the main muscle of inspiration?", "answer": "diaphragm", "hint": "It separates the thoracic and abdominal cavities."},
        {"prompt": "Which bone is commonly called the shoulder blade?", "answer": "scapula", "hint": "It is a flat, triangular bone on the posterior thorax."},
    ]
    return jsonify(items)

if __name__ == "__main__":
    init_db()
    app.run(debug=True)
