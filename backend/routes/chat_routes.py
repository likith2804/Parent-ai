from flask import Blueprint, request, jsonify, Response, stream_with_context
from services.student_service import (
    get_student_by_id,
    calculate_risk,
    get_all_students_with_risk
)
from utils.ai_helper import (
    generate_ai_response,
    generate_ai_response_stream,
    generate_risk_explanation,
    generate_weekly_summary,
    generate_improvement_plan,
    generate_suggested_questions
)
from middleware.auth_middleware import token_required, sga_required

chat_bp = Blueprint("chat", __name__)


@chat_bp.route("/chat", methods=["POST"])
@token_required
def chat():
    """Protected chat endpoint with conversation memory."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No JSON body received"}), 400

        user_message = data.get("message", "").strip()
        chat_history = data.get("chat_history", [])

        if not user_message:
            return jsonify({"error": "Message cannot be empty"}), 400

        # Parent can only access their own child's data (from JWT)
        student_id = request.user.get("student_id")
        role = request.user.get("role", "parent")

        # SGA can pass any student_id
        if role == "sga":
            student_id = data.get("student_id", "").strip()

        if not student_id:
            return jsonify({"error": "No student linked to this account"}), 400

        student = get_student_by_id(student_id)
        if not student:
            return jsonify({"reply": "Student not found."}), 404

        risk = calculate_risk(student)
        reply = generate_ai_response(user_message, student, risk, chat_history)

        # Generate suggested follow-up questions
        suggestions = generate_suggested_questions(student, risk, reply)

        return jsonify({
            "reply": reply,
            "risk": risk,
            "student_name": student["name"],
            "suggested_questions": suggestions
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@chat_bp.route("/chat/stream", methods=["POST"])
@token_required
def chat_stream():
    """Streaming chat endpoint — returns tokens as SSE for typewriter effect."""
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data"}), 400

    user_message = data.get("message", "").strip()
    chat_history = data.get("chat_history", [])

    student_id = request.user.get("student_id")
    role = request.user.get("role", "parent")
    if role == "sga":
        student_id = data.get("student_id", "").strip()

    student = get_student_by_id(student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404

    risk = calculate_risk(student)

    def generate():
        full_reply = ""
        for chunk in generate_ai_response_stream(user_message, student, risk, chat_history):
            full_reply += chunk
            # SSE format
            yield f"data: {chunk}\n\n"
        # Send suggested questions at the end
        suggestions = generate_suggested_questions(student, risk, full_reply)
        import json
        yield f"event: suggestions\ndata: {json.dumps(suggestions)}\n\n"
        yield "event: done\ndata: [DONE]\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )


@chat_bp.route("/student/me", methods=["GET"])
@token_required
def get_my_student():
    """Parent gets their own child's profile automatically from JWT."""
    student_id = request.user.get("student_id")
    role = request.user.get("role", "parent")

    if role == "sga":
        return jsonify({"role": "sga", "message": "SGA has access to all students"})

    student = get_student_by_id(student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404

    risk = calculate_risk(student)
    return jsonify({"student": student, "risk": risk})


@chat_bp.route("/student/<student_id>", methods=["GET"])
@token_required
def get_student(student_id):
    """Get student profile. Parents can only access their own child."""
    role = request.user.get("role", "parent")
    allowed_id = request.user.get("student_id")

    if role != "sga" and str(allowed_id) != str(student_id):
        return jsonify({"error": "Access denied. You can only view your child's data."}), 403

    student = get_student_by_id(student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404

    risk = calculate_risk(student)
    return jsonify({"student": student, "risk": risk})


@chat_bp.route("/summary", methods=["GET"])
@token_required
def get_summary():
    student_id = request.user.get("student_id")
    role = request.user.get("role", "parent")
    if role == "sga":
        student_id = request.args.get("student_id", "").strip()

    if not student_id:
        return jsonify({"error": "student_id is required"}), 400

    student = get_student_by_id(student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404

    risk = calculate_risk(student)
    summary = generate_weekly_summary(student, risk)
    return jsonify({
        "summary": summary,
        "student_name": student["name"],
        "risk": risk
    })


@chat_bp.route("/improvement-plan", methods=["GET"])
@token_required
def get_improvement_plan():
    """AI-generated 4-week improvement plan for the student."""
    student_id = request.user.get("student_id")
    role = request.user.get("role", "parent")
    if role == "sga":
        student_id = request.args.get("student_id", "").strip()

    if not student_id:
        return jsonify({"error": "student_id is required"}), 400

    student = get_student_by_id(student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404

    risk = calculate_risk(student)
    plan = generate_improvement_plan(student, risk)
    return jsonify({
        "plan": plan,
        "student_name": student["name"],
        "risk": risk
    })


@chat_bp.route("/risk/<student_id>", methods=["GET"])
@token_required
def get_risk_explanation(student_id):
    role = request.user.get("role", "parent")
    allowed_id = request.user.get("student_id")
    if role != "sga" and str(allowed_id) != str(student_id):
        return jsonify({"error": "Access denied."}), 403

    student = get_student_by_id(student_id)
    if not student:
        return jsonify({"error": "Student not found"}), 404

    risk = calculate_risk(student)
    explanation = generate_risk_explanation(student, risk)
    return jsonify({
        "risk": risk,
        "explanation": explanation,
        "student_name": student["name"]
    })


@chat_bp.route("/dashboard", methods=["GET"])
@sga_required
def sga_dashboard():
    """SGA only — all students with risk levels."""
    students = get_all_students_with_risk()
    high = [s for s in students if s["risk"] == "High"]
    medium = [s for s in students if s["risk"] == "Medium"]
    low = [s for s in students if s["risk"] == "Low"]
    return jsonify({
        "total": len(students),
        "high_risk_count": len(high),
        "medium_risk_count": len(medium),
        "low_risk_count": len(low),
        "students": students
    })


@chat_bp.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ParentAI backend running"}), 200