from flask import Flask
from flask_cors import CORS
import os
from routes.chat_routes import chat_bp
from routes.auth_routes import auth_bp

app = Flask(__name__)
FRONTEND_URL = os.getenv("FRONTEND_URL", "*")
CORS(app, resources={r"/*": {"origins": FRONTEND_URL}})
app.register_blueprint(auth_bp)
app.register_blueprint(chat_bp)


@app.route("/health", methods=["GET"])
def health():
    return {"status": "ParentAI backend is running"}, 200


if __name__ == "__main__":
    from config.settings import DEBUG
    app.run(debug=DEBUG, port=5000)