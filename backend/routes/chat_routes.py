from flask import Blueprint, request, jsonify
from services.student_service import get_student_data
from utils.ai_helper import generate_ai_response
from services.student_service import get_student_data, calculate_risk, get_student_by_id

# ✅ DEFINE FIRST (VERY IMPORTANT)
chat_bp = Blueprint("chat", __name__)

# ✅ THEN USE
@chat_bp.route("/chat", methods=["POST"])
def chat():
    
    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "No JSON received"}), 400

        user_message = data.get("message")
        student_id = data.get("student_id")

        student = get_student_by_id(student_id)
        if not student:
            return jsonify({"reply": "Invalid student ID"}), 400
        risk = calculate_risk(student)

        ai_reply = generate_ai_response(user_message, student, risk)
        return jsonify({"reply": ai_reply})

    except Exception as e:
        error_msg = str(e)

        if "429" in error_msg:
            return jsonify({
                "reply": "⚠️ System is busy right now. Please try again in a few seconds."
            }), 200

        return jsonify({"error": error_msg}), 500

@chat_bp.route("/student/<student_id>", methods=["GET"])
def get_student(student_id):
    student = get_student_by_id(student_id)
    if not student:
        return jsonify({"error": "Invalid student ID"}), 404
    return jsonify({"student": student})
@chat_bp.route("/summary", methods=["GET"])
def get_summary():
    try:
        from utils.ai_helper import model

        student_id = request.args.get("student_id")
        student = get_student_by_id(student_id)
        
        if not student:
            return jsonify({"error": "Invalid student ID"}), 400

        prompt = f"""
You are an AI assistant.

Generate a short weekly summary for a parent about their child's performance.

Student Data:
Name: {student['name']}
Attendance: {student['attendance']}%
Marks: {student['marks']}
Pending Tasks: {', '.join(student['pending_tasks'])}
Behavior: {student['behavior']}

Instructions:
- Keep it short (4–5 lines)
- Mention performance
- Mention any concerns
- Give 1 suggestion
"""

        response = model.generate_content(prompt)

        return jsonify({"summary": response.text})

    except Exception as e:
        return jsonify({"error": str(e)}), 500        
