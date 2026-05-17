import cv2
import numpy as np
import os
import csv
from datetime import datetime

class PCBInspector:
    def __init__(self, template_folder="templates"):
        self.template_folder = template_folder
        self.orb = cv2.ORB_create(nfeatures=2000)
        self.matcher = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
        
    def get_template(self, pcb_code, side):
        filename = f"{pcb_code}_{side}.png"
        path = os.path.join(self.template_folder, filename)
        if not os.path.exists(path):
            return None
        return cv2.imread(path, cv2.IMREAD_GRAYSCALE)

    def compare_pcb(self, live_img, pcb_code, side):
        """
        Compare live image with template using ORB feature matching.
        """
        template = self.get_template(pcb_code, side)
        if template is None:
            return False, "Template not found"

        gray_live = cv2.cvtColor(live_img, cv2.COLOR_BGR2GRAY)

        # Detect and compute
        kp1, des1 = self.orb.detectAndCompute(template, None)
        kp2, des2 = self.orb.detectAndCompute(gray_live, None)

        if des1 is None or des2 is None:
            return False, "Insufficient features"

        # Match
        matches = self.matcher.match(des1, des2)
        matches = sorted(matches, key=lambda x: x.distance)

        # Basic similarity score based on distance of top 50 matches
        score = sum([m.distance for m in matches[:50]]) / 50 if len(matches) > 50 else 100
        
        # Threshold for PASS/NG
        is_ok = score < 40  # Lower is more similar
        
        return is_ok, score

    def log_result(self, data):
        """
        Save inspection result to CSV.
        """
        file_exists = os.path.isfile('inspection_history.csv')
        with open('inspection_history.csv', 'a', newline='') as f:
            fieldnames = ['nomor', 'tanggal', 'kode_pcb', 'status', 'jenis_kerusakan', 'nama_operator']
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            
            if not file_exists:
                writer.writeheader()
            
            writer.writerow(data)

# Example Usage logic
if __name__ == "__main__":
    inspector = PCBInspector()
    print("AOI Engine Initialized")
