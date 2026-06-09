import pandas as pd
import json

def clean_phone(value):
    """Convert float-like phone numbers to proper string format."""
    if pd.isnull(value):
        return ""
    return str(int(value)).strip()

# Load the Excel file
file_path = "class.xlsx"
df = pd.read_excel(file_path)

# Static values
DEPARTMENT = "MTech CSE"
BATCH = "2023-2028"
SECTION = "A"

students_list = []

for i, row in df.iterrows():
    student = {
        "id": i + 1,
        "name": row['name'],
        "roll_number": row['roll'],
        "email": f"{row['roll'].lower()}@skcet.ac.in",
        "phone": clean_phone(row['phone_number']),
        "department": DEPARTMENT,
        "batch": BATCH,
        "year": 3,
        "section": SECTION,
        "date_of_birth": str(row['dob']),
        "gender": row['gender'],
        "address": row['address'],
        "parent_contact": {
            "father_name": row['father_name'],
            "father_phone": clean_phone(row['father_mobile_number']),
            "mother_name": row['mother_name'],
            "mother_phone": clean_phone(row['mother_mobile_number']),
            "guardian_email": "null"
        }
    }
    students_list.append(student)

final_data = {
    "students": students_list,
    "departments": [DEPARTMENT],
    "batches": [BATCH],
    "sections": [SECTION],
    "total_students": len(students_list)
}

# Save as JSON
with open("students_data.json", "w", encoding='utf-8') as f:
    json.dump(final_data, f, indent=2)

print("✅ All phone numbers cleaned and JSON created successfully.")
