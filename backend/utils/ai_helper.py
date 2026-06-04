from google import genai
from google.genai import types
import json
from config.settings import GEMINI_API_KEY, MODEL_NAME
from utils.prompts import (
    SYSTEM_PROMPT,
    RISK_EXPLANATION_PROMPT,
    SUMMARY_PROMPT,
    IMPROVEMENT_PLAN_PROMPT,
    SUGGESTED_QUESTIONS_PROMPT,
    MOOD_AWARE_SYSTEM_PROMPT
)

client = genai.Client(api_key=GEMINI_API_KEY)


def build_student_context(student_data, risk_level):
    pending = student_data.get("pending_tasks", [])
    return f"""
Student Profile:
- Name: {student_data.get('name', 'Student')}
- Attendance: {student_data.get('attendance', 0)}%
- Marks: {student_data.get('marks', 0)}/100
- Pending Tasks: {', '.join(pending) if pending else 'None'}
- Behavior: {student_data.get('behavior', 'No data')}
- Risk Level: {risk_level}
"""


def generate_ai_response(user_query, student_data, risk_level, chat_history=None):
    try:
        if not student_data:
            return "Student data not found. Please check the Student ID."

        student_context = build_student_context(student_data, risk_level)

        history_text = ""
        if chat_history:
            history_text = "\nConversation so far:\n"
            for msg in chat_history[-6:]:
                role = "Parent" if msg["role"] == "user" else "ParentAI"
                history_text += f"{role}: {msg['content']}\n"

        full_prompt = f"""
{MOOD_AWARE_SYSTEM_PROMPT}

{student_context}
{history_text}
Parent's message: {user_query}

Your response:"""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=full_prompt
        )

        if response and response.text:
            return response.text.strip()
        return "I'm unable to generate a response right now. Please try again."

    except Exception as e:
        print(f"[generate_ai_response error] {e}")
        error_msg = str(e)
        if "429" in error_msg or "quota" in error_msg.lower():
            return "I'm a little busy right now. Please try again in a few seconds."
        return _fallback_response(student_data, risk_level)


def generate_ai_response_stream(user_query, student_data, risk_level, chat_history=None):
    if not student_data:
        yield "Student data not found."
        return

    student_context = build_student_context(student_data, risk_level)

    history_text = ""
    if chat_history:
        history_text = "\nConversation so far:\n"
        for msg in chat_history[-6:]:
            role = "Parent" if msg["role"] == "user" else "ParentAI"
            history_text += f"{role}: {msg['content']}\n"

    full_prompt = f"""
{MOOD_AWARE_SYSTEM_PROMPT}

{student_context}
{history_text}
Parent's message: {user_query}

Your response:"""

    try:
        for chunk in client.models.generate_content_stream(
            model=MODEL_NAME,
            contents=full_prompt
        ):
            if chunk.text:
                yield chunk.text
    except Exception as e:
        print(f"[stream error] {e}")
        yield _fallback_response(student_data, risk_level)


def generate_suggested_questions(student_data, risk_level, last_reply):
    try:
        student_context = build_student_context(student_data, risk_level)
        prompt = f"""
{student_context}

Last AI reply: {last_reply}

{SUGGESTED_QUESTIONS_PROMPT}"""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )
        if response and response.text:
            text = response.text.strip()
            text = text.replace("```json", "").replace("```", "").strip()
            questions = json.loads(text)
            return questions[:3] if isinstance(questions, list) else []
        return []
    except Exception:
        questions = []
        if student_data.get("attendance", 100) < 75:
            questions.append("How can attendance be improved?")
        if student_data.get("marks", 100) < 70:
            questions.append("Which subjects need more focus?")
        if student_data.get("pending_tasks"):
            questions.append("When are pending tasks due?")
        if len(questions) < 3:
            questions.append("What is the weekly summary?")
        if len(questions) < 3:
            questions.append("What is the risk level explanation?")
        return questions[:3]


def generate_improvement_plan(student_data, risk_level):
    try:
        student_context = build_student_context(student_data, risk_level)
        prompt = f"""
{student_context}

{IMPROVEMENT_PLAN_PROMPT}"""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )
        return response.text.strip() if response and response.text else _fallback_plan(student_data, risk_level)
    except Exception as e:
        print(f"[generate_improvement_plan error] {e}")
        return _fallback_plan(student_data, risk_level)


def generate_risk_explanation(student_data, risk_level):
    try:
        student_context = build_student_context(student_data, risk_level)
        prompt = f"""
{SYSTEM_PROMPT}

{student_context}

{RISK_EXPLANATION_PROMPT}

Explain the risk level to the parent:"""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )
        return response.text.strip() if response and response.text else _fallback_risk(student_data, risk_level)
    except Exception as e:
        print(f"[generate_risk_explanation error] {e}")
        return _fallback_risk(student_data, risk_level)


def generate_weekly_summary(student_data, risk_level):
    try:
        student_context = build_student_context(student_data, risk_level)
        prompt = f"""
{SYSTEM_PROMPT}

{student_context}

{SUMMARY_PROMPT}

Weekly Summary:"""

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )
        return response.text.strip() if response and response.text else _fallback_summary(student_data, risk_level)
    except Exception as e:
        print(f"[generate_weekly_summary error] {e}")
        return _fallback_summary(student_data, risk_level)


# ── Fallbacks ────────────────────────────────────────────────────────────────

def _fallback_response(student_data, risk_level):
    name = student_data.get("name", "your child")
    attendance = student_data.get("attendance", 0)
    marks = student_data.get("marks", 0)
    pending = student_data.get("pending_tasks", [])
    behavior = student_data.get("behavior", "Not available")

    att_status = "Good" if attendance >= 75 else "Low — needs improvement"
    marks_status = "Good" if marks >= 70 else "Low — needs improvement"
    pending_text = ", ".join(pending) if pending else "None"

    return f"""Here's a full update on {name}:

Attendance   : {attendance}%  ({att_status})
Marks        : {marks}/100  ({marks_status})
Risk Level   : {risk_level}
Behavior     : {behavior}
Pending Tasks: {pending_text}

{"Attendance is below 75% — please ensure regular attendance." if attendance < 75 else "Attendance is on track, keep it up!"}
{"Marks are below 70 — consider extra study sessions or tutoring." if marks < 70 else "Marks are good — encourage consistent revision."}
{"There are pending tasks that need attention soon." if pending else "No pending tasks — all caught up!"}"""


def _fallback_summary(student_data, risk_level="Unknown"):
    name = student_data.get("name", "your child")
    attendance = student_data.get("attendance", 0)
    marks = student_data.get("marks", 0)
    pending = student_data.get("pending_tasks", [])
    behavior = student_data.get("behavior", "Not available")

    att_status = "Good" if attendance >= 75 else "Needs Improvement"
    marks_status = "Good" if marks >= 70 else "Needs Improvement"
    pending_text = "\n".join(f"  - {t}" for t in pending) if pending else "  None"

    return f"""Weekly Summary — {name}

Performance Overview:
  Attendance : {attendance}%  ({att_status})
  Marks      : {marks}/100  ({marks_status})
  Risk Level : {risk_level}

Behavior:
  {behavior}

Pending Tasks:
{pending_text}

Recommendations:
  - {"Attendance is below 75%. Ensure regular attendance." if attendance < 75 else "Attendance is satisfactory. Keep it up!"}
  - {"Marks are below 70. Consider additional study sessions." if marks < 70 else "Marks are on track. Encourage consistent revision."}
  - {"Pending tasks need to be completed soon." if pending else "All tasks are up to date. Great work!"}"""


def _fallback_risk(student_data, risk_level="Unknown"):
    name = student_data.get("name", "your child")
    attendance = student_data.get("attendance", 0)
    marks = student_data.get("marks", 0)
    pending = student_data.get("pending_tasks", [])

    factors = []
    if attendance < 75:
        factors.append(f"  - Low attendance ({attendance}%) — below the 75% threshold")
    if marks < 70:
        factors.append(f"  - Low marks ({marks}/100) — below the passing threshold")
    if pending:
        factors.append(f"  - {len(pending)} pending task(s) not yet completed")
    if not factors:
        factors.append("  - No major risk factors identified")

    if risk_level == "High":
        meaning = "Immediate attention required. Please contact the teacher or school counselor."
    elif risk_level == "Medium":
        meaning = "Some areas need improvement. Monitor progress closely over the next few weeks."
    else:
        meaning = "The student is performing well overall. Keep encouraging good habits!"

    return f"""Risk Explanation — {name}

Current Risk Level: {risk_level}

Contributing Factors:
{chr(10).join(factors)}

What this means:
  {meaning}"""


def _fallback_plan(student_data, risk_level="Unknown"):
    name = student_data.get("name", "your child")
    attendance = student_data.get("attendance", 0)
    marks = student_data.get("marks", 0)
    pending = student_data.get("pending_tasks", [])

    w1_att = "Set a daily attendance goal and track it." if attendance < 75 else "Maintain current attendance streak."
    w1_marks = "Identify weak subjects from recent test results." if marks < 70 else "Review notes from all subjects."
    w1_tasks = "Clear all pending tasks: " + ", ".join(pending) + "." if pending else "Stay on top of all assignments."

    return f"""4-Week Improvement Plan — {name}

Week 1 — Foundation:
  - {w1_att}
  - {w1_marks}
  - {w1_tasks}

Week 2 — Consistency:
  - Create a daily study timetable (1-2 hrs/day).
  - Review previous week's class notes.
  - Practice 5 questions per subject daily.

Week 3 — Improvement:
  - Take a mock test to gauge progress.
  - Focus extra time on the weakest subject.
  - Ask teachers for feedback on performance.

Week 4 — Review & Sustain:
  - Assess improvement from Week 1 to Week 4.
  - Set goals for the next month.
  - Celebrate progress — every improvement counts!

Parent Tips:
  - Check in daily — even 5 minutes of conversation helps.
  - Praise effort, not just results.
  - Coordinate with the class teacher for additional support."""