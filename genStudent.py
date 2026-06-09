import json
import os

def get_static_fields():
    department = input("Enter Department (e.g., MTech CSE): ").strip()
    batch = input("Enter Batch (e.g., 2023-2028): ").strip()
    section = input("Enter Section (e.g., A): ").strip()
    roll_prefix = input("Enter Roll Number Prefix (e.g., 727723EUCI): ").strip()
    domain = input("Enter Email Domain (e.g., @skcet.ac.in): ").strip()
    return department, batch, section, roll_prefix, domain

def get_student_details(id_num, roll_prefix, domain, section):
    roll_number = f"{roll_prefix}{id_num:03d}"
    name = input("Full Name: ")
    dob = input("Date of Birth (YYYY-MM-DD): ")
    gender = input("Gender (Male/Female/Other): ")
    email = roll_number.lower() + domain
    phone = input("Student Phone Number: ")
    street = input("Street Address: ")
    city = input("City: ")
    state = input("State: ")
    pincode = input("Pincode: ")
    country = input("Country: ")

    father_name = input("Father's Name: ")
    father_phone = input("Father's Phone: ")
    mother_name = input("Mother's Name: ")
    mother_phone = input("Mother's Phone: ")

    return {
        "id": id_num,
        "name": name,
        "roll_number": roll_number,
        "email": email,
        "phone": phone,
        "department": department,
        "batch": batch,
        "year": 3,
        "section": section,
        "date_of_birth": dob,
        "gender": gender,
        "address": {
            "street": street,
            "city": city,
            "state": state,
            "pincode": pincode,
            "country": country
        },
        "parent_contact": {
            "father_name": father_name,
            "father_phone": father_phone,
            "mother_name": mother_name,
            "mother_phone": mother_phone,
        },
        "profile_picture": f"/students/{roll_number.lower()}.jpg"
    }

# --- Execution starts here ---
department, batch, section, roll_prefix, domain = get_static_fields()

students = []
id_counter = 1

while True:
    print(f"\n--- Entering data for student #{id_counter} ---")
    student = get_student_details(id_counter, roll_prefix, domain, section)
    students.append(student)

    another = input("Add another student? (y/n): ").strip().lower()
    if another != 'y':
        break
    id_counter += 1

output_data = {
    "students": students,
    "departments": [department],
    "batches": [batch],
    "sections": [section],
    "total_students": len(students)
}

output_filename = "students_data.json"
with open(output_filename, "w") as f:
    json.dump(output_data, f, indent=2)

print(f"\n✅ Student data saved to '{output_filename}'")
