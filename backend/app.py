from flask import Flask, jsonify
from flask_cors import CORS
from db import get_db
from routes.auth_routes import auth_bp
from routes.user_routes import user_bp
from routes.cycle_routes import cycle_bp
from routes.workout_routes import workout_bp


app = Flask(__name__)
CORS(app)

app.register_blueprint(auth_bp)
app.register_blueprint(user_bp)
app.register_blueprint(cycle_bp)
app.register_blueprint(workout_bp)


@app.get("/health")
def health():
    try:
        db = get_db()
        db.list_collection_names()
        return jsonify(status="ok", db="connected"), 200
    except Exception as e:
        return jsonify(status="ok", db="disconnected", error=str(e)), 200

if __name__ == "__main__":
    app.run(debug=True, port=5000)
