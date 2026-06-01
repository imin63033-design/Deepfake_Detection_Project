// Configuration
const API_BASE_URL = 'http://localhost:5000'; // Change this to your backend URL

// DOM Elements
const videoInput = document.getElementById('videoInput');
const loadingElement = document.getElementById('loading');
const resultsElement = document.getElementById('results');
const errorElement = document.getElementById('error');

// File input drag and drop functionality
const fileLabel = document.querySelector('.file-label');

fileLabel.addEventListener('dragover', (e) => {
    e.preventDefault();
    fileLabel.style.borderColor = '#764ba2';
    fileLabel.style.backgroundColor = 'rgba(118, 75, 162, 0.1)';
});

fileLabel.addEventListener('dragleave', () => {
    fileLabel.style.borderColor = '#667eea';
    fileLabel.style.backgroundColor = 'rgba(102, 126, 234, 0.05)';
});

fileLabel.addEventListener('drop', (e) => {
    e.preventDefault();
    fileLabel.style.borderColor = '#667eea';
    fileLabel.style.backgroundColor = 'rgba(102, 126, 234, 0.05)';
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        videoInput.files = files;
        updateFileName(files[0].name);
    }
});

// Update filename when file is selected
videoInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        updateFileName(e.target.files[0].name);
    }
});

function updateFileName(fileName) {
    const uploadText = document.querySelector('.upload-text');
    uploadText.textContent = `📄 ${fileName} selected`;
}

// Upload and analyze video
async function uploadVideo() {
    const file = videoInput.files[0];
    
    if (!file) {
        showError('Please select a video file first');
        return;
    }

    // Validate file type
    if (!file.type.startsWith('video/')) {
        showError('Please select a valid video file');
        return;
    }

    // Validate file size (e.g., max 500MB)
    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) {
        showError('Video file is too large. Maximum size is 500MB');
        return;
    }

    clearError();
    hideResults();
    showLoading();

    try {
        const formData = new FormData();
        formData.append('file', file);

        // Show upload progress if needed
        const xhr = new XMLHttpRequest();
        
        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                console.log(`Upload progress: ${percentComplete}%`);
            }
        });

        xhr.addEventListener('load', () => {
            if (xhr.status === 200) {
                const response = JSON.parse(xhr.responseText);
                displayResults(response);
                hideLoading();
            } else {
                throw new Error(`Server error: ${xhr.status}`);
            }
        });

        xhr.addEventListener('error', () => {
            hideLoading();
            showError('Network error. Please check your connection and try again.');
        });

        xhr.addEventListener('abort', () => {
            hideLoading();
            showError('Request was cancelled.');
        });

        xhr.open('POST', `${API_BASE_URL}/upload`, true);
        xhr.send(formData);

    } catch (error) {
        hideLoading();
        showError(`Error: ${error.message}`);
        console.error('Upload error:', error);
    }
}

// Display analysis results
function displayResults(data) {
    const isDeepfake = data.is_deepfake;
    const confidence = (data.confidence * 100).toFixed(2);
    
    // Update result values
    document.getElementById('filename').textContent = data.filename || 'Unknown';
    
    const statusElement = document.getElementById('status');
    if (isDeepfake) {
        statusElement.textContent = '⚠️ DEEPFAKE DETECTED';
        statusElement.className = 'result-value status-badge deepfake';
    } else {
        statusElement.textContent = '✅ AUTHENTIC';
        statusElement.className = 'result-value status-badge authentic';
    }
    
    document.getElementById('confidence').textContent = `${confidence}%`;
    document.getElementById('framesAnalyzed').textContent = data.frames_analyzed || '0';
    
    showResults();
    
    // Log results for debugging
    console.log('Analysis Results:', {
        filename: data.filename,
        is_deepfake: isDeepfake,
        confidence: confidence,
        frames_analyzed: data.frames_analyzed
    });
}

// UI Helper Functions
function showLoading() {
    loadingElement.classList.remove('hidden');
    resultsElement.classList.add('hidden');
    errorElement.classList.add('hidden');
}

function hideLoading() {
    loadingElement.classList.add('hidden');
}

function showResults() {
    resultsElement.classList.remove('hidden');
    errorElement.classList.add('hidden');
}

function hideResults() {
    resultsElement.classList.add('hidden');
}

function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    errorElement.classList.remove('hidden');
    resultsElement.classList.add('hidden');
    loadingElement.classList.add('hidden');
}

function clearError() {
    errorElement.classList.add('hidden');
}

function resetForm() {
    videoInput.value = '';
    document.querySelector('.upload-text').textContent = 'Click to select video or drag & drop';
    hideResults();
    hideLoading();
    clearError();
}

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Check API connection on page load
window.addEventListener('load', () => {
    checkAPIConnection();
});

async function checkAPIConnection() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            console.log('✅ Backend API is connected');
        } else {
            console.warn('⚠️ Backend API returned status:', response.status);
        }
    } catch (error) {
        console.warn('⚠️ Backend API is not available. Make sure the server is running on', API_BASE_URL);
        console.warn('Error details:', error.message);
    }
}

// Add keyboard support for file selection
document.addEventListener('keydown', (e) => {
    // Press 'U' to focus on upload input
    if (e.key === 'u' && e.ctrlKey) {
        e.preventDefault();
        videoInput.click();
    }
    
    // Press Enter to analyze (if file is selected)
    if (e.key === 'Enter' && videoInput.files.length > 0) {
        uploadVideo();
    }
});