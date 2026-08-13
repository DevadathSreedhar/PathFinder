import os
import csv
import json
import re
import uuid

# Define paths
BASE_DIR = r"C:\Users\sahil\OneDrive\Desktop\EL\AI Career Counsellor\pathfinder"
CSV_DIR = os.path.join(BASE_DIR, "JEE and NEET csv files")
JSON_PATH = os.path.join(BASE_DIR, "backend", "data", "colleges.json")

# Load existing colleges mapping by lowercase name to avoid full duplicates
try:
    with open(JSON_PATH, 'r', encoding='utf-8') as f:
        existing_colleges = json.load(f)
except FileNotFoundError:
    existing_colleges = []

college_map = {c["name"].lower().strip(): c for c in existing_colleges}

def clean_name(name):
    return name.replace('\n', ' ').strip()

def get_tier(name):
    if 'aiims' in name.lower() or 'jipmer' in name.lower() or 'maulana' in name.lower():
        return 'elite'
    return 'good'

processed_count = 0

for filename in os.listdir(CSV_DIR):
    if not filename.startswith("NEET") or not filename.endswith(".csv"):
        continue
    
    filepath = os.path.join(CSV_DIR, filename)
    print(f"Processing {filename}...")
    
    with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
        reader = csv.reader(f)
        header_row = None
        rank_idx = -1
        inst_idx = -1
        course_idx = -1
        
        for row in reader:
            if not header_row:
                # Attempt to find header row (some files split it across \n, but csv.reader handles quoted newlines)
                row_joined = " ".join(row).lower()
                if "rank" in row_joined and "institute" in row_joined:
                    for i, col in enumerate(row):
                        col_clean = col.lower().replace('\n', ' ').strip()
                        if "rank" in col_clean:
                            rank_idx = i
                        elif "institute" in col_clean:
                            inst_idx = i
                        elif "course" in col_clean:
                            course_idx = i
                    if rank_idx != -1 and inst_idx != -1:
                        header_row = row
                continue
                
            # If we have header, process rows
            # row might be too short if it's malformed
            if len(row) > max(rank_idx, inst_idx, course_idx):
                rank_str = row[rank_idx].replace(',', '').strip()
                inst_str = clean_name(row[inst_idx])
                
                # Sometime ranks are float strings like "1.01" or empty
                try:
                    rank_val = float(rank_str)
                    rank_val = int(rank_val)
                except ValueError:
                    # Ignore invalid ranks
                    continue
                
                course_str = clean_name(row[course_idx]) if course_idx != -1 else "MBBS"
                
                if "MBBS" not in course_str.upper() and "BDS" not in course_str.upper():
                    continue
                    
                key = inst_str.lower()
                if key not in college_map:
                    # Create new entry
                    college_map[key] = {
                        "id": str(uuid.uuid4())[:8],
                        "name": inst_str,
                        "branch": "Medical",
                        "cutoff_rank": rank_val, # We'll store highest later
                        "annual_fees": 1500000 if 'elite' not in get_tier(inst_str) else 50000,
                        "location": "India",
                        "tier": get_tier(inst_str),
                        "placement_avg": 1200000 if 'elite' not in get_tier(inst_str) else 2500000,
                        "accreditation": "NMC Approved",
                        "established": 2000
                    }
                    processed_count += 1
                else:
                    # Update cutoff if this one is higher (weaker)
                    c = college_map[key]
                    if rank_val > c["cutoff_rank"]:
                        c["cutoff_rank"] = rank_val

print(f"Added/Updated {processed_count} new medical colleges.")

# Write back to JSON
final_list = list(college_map.values())
with open(JSON_PATH, 'w', encoding='utf-8') as f:
    json.dump(final_list, f, indent=4)
print(f"Wrote {len(final_list)} total colleges to json.")
