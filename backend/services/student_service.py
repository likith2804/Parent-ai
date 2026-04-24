import json
import os

def get_student_data():
    file_path = os.path.join(os.path.dirname(__file__), "../data/student_data.json")

    with open(file_path, "r") as f:
        data = json.load(f)

    return data["student"]
def calculate_risk(student):
    risk_score = 0

    if student["attendance"] < 75:
        risk_score += 1
    if student["marks"] < 70:
        risk_score += 1
    if len(student["pending_tasks"]) > 0:
        risk_score += 1

    if risk_score == 0:
        return "Low"
    elif risk_score == 1:
        return "Medium"
    else:
        return "High"    
def get_student_by_id(student_id):
    import json, os

    file_path = os.path.join(os.path.dirname(__file__), "../data/student_data.json")

    with open(file_path) as f:
        data = json.load(f)

    for student in data["students"]:
        if student["id"] == student_id:
            return student

    return None        