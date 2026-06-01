from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import numpy as np
import torch
import os
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'flv', 'wmv'}
MAX_FILE_SIZE = 500 * 1024 * 1024  # 500MB

# Create uploads folder if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

class DeepfakeDetector:
    """Simple deepfake detection model"""
    def __init__(self):
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        # In production, load your trained model here
        # self.model = self._load_model()
    
    def analyze(self, video_path, max_frames=30):
        """
        Analyze video for deepfakes
        
        Args:
            video_path: Path to video file
            max_frames: Maximum frames to analyze (for faster processing)
        
        Returns:
            Dictionary with analysis results
        """
        try:
            cap = cv2.VideoCapture(video_path)
            predictions = []
            frame_count = 0
            processed_frames = 0
            
            # Get total frames
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            frame_interval = max(1, total_frames // max_frames)
            
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                frame_count += 1
                
                # Process every nth frame
                if frame_count % frame_interval == 0:
                    # Placeholder prediction (replace with actual model inference)
                    pred = np.random.random()  # Replace with model output
                    predictions.append(pred)
                    processed_frames += 1
            
            cap.release()
            
            if not predictions:
                return {
                    'is_deepfake': False,
                    'confidence': 0.0,
                    'frames_analyzed': frame_count,
                    'error': 'Could not process video'
                }
            
            avg_confidence = np.mean(predictions)
            is_deepfake = avg_confidence > 0.5
            
            return {
                'is_deepfake': bool(is_deepfake),
                'confidence': float(avg_confidence),
                'frames_analyzed': frame_count,
                'processed_frames': processed_frames
            }
            
        except Exception as e:
            print(f"Error analyzing video: {str(e)}")
            return {
                'is_deepfake': False,
                'confidence': 0.0,
                'frames_analyzed': 0,
                'error': str(e)
            }

# Initialize detector
detector = DeepfakeDetector()

@app.route('/upload', methods=['POST'])
def upload_video():
    """Handle video upload and analysis"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Invalid file type. Allowed: mp4, avi, mov, mkv, flv, wmv'}), 400
        
        # Check file size
        file.seek(0, os.SEEK_END)
        file_length = file.tell()
        file.seek(0)
        
        if file_length > MAX_FILE_SIZE:
            return jsonify({'error': 'File size exceeds 500MB limit'}), 400
        
        # Save file
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        file.save(filepath)
        
        # Analyze video
        result = detector.analyze(filepath)
        result['filename'] = filename
        
        # Clean up - delete uploaded file after analysis
        try:
            os.remove(filepath)
        except:
            pass
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'device': 'cuda' if torch.cuda.is_available() else 'cpu'
    }), 200

@app.route('/', methods=['GET'])
def home():
    """Home endpoint"""
    return jsonify({
        'message': 'Deepfake Detection API',
        'version': '1.0.0',
        'endpoints': {
            'upload': '/upload (POST)',
            'health': '/health (GET)'
        }
    }), 200

@app.errorhandler(413)
def request_entity_too_large(error):
    """Handle file too large error"""
    return jsonify({'error': 'File size exceeds 500MB limit'}), 413

if __name__ == '__main__':
    print("Starting Deepfake Detection API...")
    print("Device:", 'CUDA (GPU)' if torch.cuda.is_available() else 'CPU')
    app.run(debug=True, port=5000, host='0.0.0.0')