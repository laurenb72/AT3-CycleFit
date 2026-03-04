from flask import Flask, jsonify
from flask_cors import CORS
from db import get_db
from routes.auth_routes import auth_bp
from routes.user_routes import user_bp
from routes.cycle_routes import cycle_bp
from routes.workout_routes import workout_bp
from routes.library_routes import library_bp
from routes.schedule_routes import schedule_bp
from routes.symptom_routes import symptom_bp
from routes.workout_log_routes import workout_log_bp
from routes.progress_routes import progress_bp
from routes.article_routes import article_bp

app = Flask(__name__)
CORS(app)

# Blueprints partition the API into modules (auth/users/cycle/schedule/etc.)
app.register_blueprint(auth_bp)
app.register_blueprint(user_bp)
app.register_blueprint(cycle_bp)
app.register_blueprint(workout_bp)
app.register_blueprint(library_bp)
app.register_blueprint(schedule_bp)
app.register_blueprint(symptom_bp)
app.register_blueprint(workout_log_bp)
app.register_blueprint(progress_bp)
app.register_blueprint(article_bp)


@app.get("/health")
def health():
    # Health endpoint verifies DB connectivity without exposing sensitive configuration
    try:
        db = get_db()
        db.list_collection_names()
        return jsonify(status="ok", db="connected"), 200
    except Exception as e:
        return jsonify(status="ok", db="disconnected", error=str(e)), 200


if __name__ == "__main__":
    # Debug mode is for local development; deployment uses a production WSGI server
    app.run(debug=True, port=5000)