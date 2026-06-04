import jwt
import json
import os
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify
from dotenv import load_dotenv

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET", "parentai_secret_key_2024")
auth_bp = Blueprint("auth", __name__)


def _load_users():
    file_path = os.path.join(os.path.dirname(__file__), "../data/users.json")
    with open(file_path, "r") as f:
        return json.load(f)["users"]


@auth_bp.route("/auth/login", methods=["POST"])
def login():
    """Login endpoint — returns JWT token on success."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data received"}), 400

        email = data.get("email", "").strip().lower()
        password = data.get("password", "").strip()

        if not email or not password:
            return jsonify({"error": "Email and password are required"}), 400

        users = _load_users()
        user = next(
            (u for u in users if u["email"].lower() == email and u["password"] == password),
            None
        )

        if not user:
            return jsonify({"error": "Invalid email or password"}), 401

        # Create JWT token — expires in 8 hours
        payload = {
            "user_id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "student_id": user.get("student_id"),
            "student_name": user.get("student_name"),
            "role": user.get("role", "parent"),
            "exp": datetime.utcnow() + timedelta(hours=8)
        }

        token = jwt.encode(payload, JWT_SECRET, algorithm="HS256")

        return jsonify({
            "token": token,
            "user": {
                "name": user["name"],
                "email": user["email"],
                "role": user.get("role", "parent"),
                "student_id": user.get("student_id"),
                "student_name": user.get("student_name")
            }
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@auth_bp.route("/auth/verify", methods=["GET"])
def verify():
    """Check if a token is still valid."""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"valid": False}), 401

    token = auth_header.split(" ")[1]
    try:
        data = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return jsonify({"valid": True, "user": data})
    except jwt.InvalidTokenError:
        return jsonify({"valid": False}), 401