import json
import os


def _load_students():
    file_path = os.path.join(os.path.dirname(__file__), "../data/student_data.json")
    with open(file_path, "r") as f:
        return json.load(f)["students"]


def get_all_students():
    return _load_students()


def get_student_by_id(student_id):
    if not student_id:
        return None
    for student in _load_students():
        if student["id"] == str(student_id):
            return student
    return None


def calculate_risk(student):
    score = 0
    attendance = student.get("attendance", 100)
    marks = student.get("marks", 100)
    pending = student.get("pending_tasks", [])

    if attendance < 60:
        score += 3
    elif attendance < 75:
        score += 2
    elif attendance < 85:
        score += 1

    if marks < 60:
        score += 2
    elif marks < 70:
        score += 1

    if len(pending) >= 3:
        score += 2
    elif len(pending) >= 1:
        score += 1

    if score >= 5:
        return "High"
    elif score >= 2:
        return "Medium"
    else:
        return "Low"


def get_all_students_with_risk():
    students = get_all_students()
    result = []
    for s in students:
        result.append({
            "id": s["id"],
            "name": s["name"],
            "attendance": s["attendance"],
            "marks": s["marks"],
            "pending_tasks": s["pending_tasks"],
            "behavior": s["behavior"],
            "risk": calculate_risk(s)
        })
    return result