import os

directory = r"C:\Users\sahil\OneDrive\Desktop\EL\AI Career Counsellor\pathfinder\JEE and NEET csv files"

with open("explore_output.txt", "w", encoding="utf-8") as out:
    for filename in os.listdir(directory):
        if filename.endswith(".csv"):
            filepath = os.path.join(directory, filename)
            try:
                # Read just top 50 lines to find header
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    lines = [next(f).strip() for _ in range(50)]
                
                out.write(f"--- {filename} ---\n")
                header_idx = -1
                for i, line in enumerate(lines):
                    if "Rank" in line or "Institute" in line or "Allotted" in line:
                        header_idx = i
                        break
                
                if header_idx != -1:
                    out.write(f"Header found at row {header_idx}: {lines[header_idx]}\n")
                    out.write(f"Data row: {lines[header_idx+1]}\n")
                else:
                    out.write("No clear header found in top 50 lines.\n")
                    out.write(f"Row 0: {lines[0]}\n")
                    out.write(f"Row 1: {lines[1]}\n")
                    out.write(f"Row 2: {lines[2]}\n")
                out.write("\n")
            except StopIteration:
                pass
            except Exception as e:
                out.write(f"Error reading {filename}: {e}\n")
