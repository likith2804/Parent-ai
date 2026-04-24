# -*- coding: utf-8 -*-

import google.generativeai as genai
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure Gemini API
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

# Use working model
model = genai.GenerativeModel("gemini-2.5-flash")


def generate_ai_response(user_query, student_data, risk_level):
    try:
        # 🔒 Edge case: missing data
        if not student_data:
            return "Student data not found. Please check the Student ID."

        # Safe defaults
        name = student_data.get("name", "Student")
        attendance = student_data.get("attendance", 0)
        marks = student_data.get("marks", 0)
        pending_tasks = student_data.get("pending_tasks", [])
        behavior = student_data.get("behavior", "No data available")

        query = user_query.lower().strip()

        # 🔹 Greeting
        if query in ["hi", "hello", "hey"]:
            return f"Hi {name}'s parent. How can I help you today?"

        # 🔹 Attendance
        if "attendance" in query:
            if attendance < 75:
                return f"{name}'s attendance is {attendance}%, which is below the recommended level. It needs improvement."
            return f"{name}'s attendance is {attendance}%, which is good."

        # 🔹 Marks / Performance
        if "marks" in query or "performance" in query:
            if marks >= 85:
                status = "excellent"
            elif marks >= 70:
                status = "good"
            else:
                status = "needs improvement"

            return f"{name} scored {marks} marks. Overall performance is {status}."

        # 🔹 Pending tasks
        if "pending" in query or "assignment" in query:
            if len(pending_tasks) == 0:
                return f"{name} has no pending tasks. Great job staying on track!"
            return f"{name} has {len(pending_tasks)} pending tasks: {', '.join(pending_tasks)}."

        # 🔹 Improvement suggestions
        if "improve" in query or "suggest" in query:
            suggestions = []

            if attendance < 75:
                suggestions.append("Improve attendance consistency")

            if marks < 70:
                suggestions.append("Focus more on weak subjects and revision")

            if len(pending_tasks) > 0:
                suggestions.append("Complete pending assignments on time")

            if not suggestions:
                return f"{name} is performing well. Keep up the good work."

            return "Suggestions:\n- " + "\n- ".join(suggestions)

        # 🔹 Behavior
        if "behavior" in query:
            return f"{name}'s classroom behavior: {behavior}"

        # 🔹 Risk level
        if "risk" in query:
            return f"{name}'s current risk level is {risk_level}."

        # 🔹 AI fallback for complex queries
        response = model.generate_content(f"""
You are a helpful assistant for parents.

Student Data:
Name: {name}
Attendance: {attendance}%
Marks: {marks}
Pending Tasks: {', '.join(pending_tasks) if pending_tasks else 'None'}
Behavior: {behavior}
Risk Level: {risk_level}

Answer clearly and simply.

Question: {user_query}
""")

        return response.text if response and response.text else "Unable to generate response right now."

    except Exception as e:
        # 🔥 SMART FALLBACK (DYNAMIC)
        pending_count = len(student_data.get("pending_tasks", []))
        attendance = student_data.get("attendance", 0)
        marks = student_data.get("marks", 0)
        name = student_data.get("name", "Student")

        suggestions = []

        if pending_count > 0:
            suggestions.append("Complete pending assignments")

        if attendance < 75:
            suggestions.append("Improve attendance consistency")

        if marks < 70:
            suggestions.append("Focus on weak subjects")

        if not suggestions:
            suggestions.append("Keep up the good performance")

        # ✅ FIXED string issue
        suggestion_text = "\n- ".join(suggestions)

        return f"""
AI is temporarily busy. Here are key insights for {name}:

- Attendance: {attendance}%
- Marks: {marks}
- Pending tasks: {pending_count}

Suggestions:
- {suggestion_text}
"""