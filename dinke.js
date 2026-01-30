// Password protection configuration
const PASSWORD = "david";
let isAuthenticated = false;

// Function to show/hide sections
function showSection(sectionId) {
    // Check if trying to access documents without authentication
    if (sectionId === 'documents' && !isAuthenticated) {
        showPasswordPrompt();
        return false;
    }
    
    // Hide all sections
    const sections = document.querySelectorAll('.section-content');
    sections.forEach(section => {
        section.classList.remove('active');
    });
    
    // Show the selected section
    const activeSection = document.getElementById(sectionId);
    if (activeSection) {
        activeSection.classList.add('active');
    }
    
    // Update active navigation link
    const navLinks = document.querySelectorAll('nav a');
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
        }
    });
    
    // Scroll to top of page
    window.scrollTo(0, 0);
    
    // Load documents if showing documents section
    if (sectionId === 'documents' && isAuthenticated) {
        loadDocuments();
    }
    
    return false;
}

// Show password prompt
function showPasswordPrompt() {
    const password = prompt("Please enter password to access Documents:");
    if (password === PASSWORD) {
        isAuthenticated = true;
        showSection('documents');
    } else {
        alert("Incorrect password! Please try again.");
        showSection('home');
    }
}

// Load documents from database
function loadDocuments() {
    const loadingMsg = document.getElementById('loading-message');
    const table = document.getElementById('documents-table');
    const tbody = document.getElementById('documents-body');
    const noDocsMsg = document.getElementById('no-documents');
    
    // Show loading
    loadingMsg.style.display = 'block';
    table.style.display = 'none';
    noDocsMsg.style.display = 'none';
    tbody.innerHTML = '';
    
    // Fetch documents from server
    fetch('get_documents.php')
        .then(response => response.json())
        .then(documents => {
            loadingMsg.style.display = 'none';
            
            if (documents.length === 0) {
                noDocsMsg.style.display = 'block';
                return;
            }
            
            // Populate table
            documents.forEach((doc, index) => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${index + 1}</td>
                    <td>${escapeHtml(doc.name)}</td>
                    <td>${escapeHtml(doc.email)}</td>
                    <td>${new Date(doc.uploaded_at).toLocaleDateString()}</td>
                    <td>
                        <a href="download.php?id=${doc.id}" class="btn btn-download">Download</a>
                        <a href="uploads/${doc.filename}" target="_blank" class="btn btn-view">View</a>
                        <a href="#" class="btn btn-delete" onclick="deleteDocument(${doc.id})">Delete</a>
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            table.style.display = 'table';
        })
        .catch(error => {
            console.error('Error loading documents:', error);
            loadingMsg.innerHTML = 'Error loading documents. Please try again.';
        });
}

// Handle form submission
function handleUpload(event) {
    event.preventDefault();
    
    const fileName = document.getElementById('file_name').value;
    const fileEmail = document.getElementById('file_email').value;
    const fileInput = document.getElementById('file');
    const uploadBtn = document.getElementById('upload-btn');
    const messageDiv = document.getElementById('upload-message');
    
    if (fileInput.files.length === 0) {
        showMessage('Please select a file to upload.', 'error');
        return;
    }
    
    const file = fileInput.files[0];
    const allowedTypes = ['application/pdf', 
                         'application/msword', 
                         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                         'text/plain',
                         'image/jpeg',
                         'image/png',
                         'image/gif'];
    
    if (!allowedTypes.includes(file.type)) {
        showMessage('Invalid file type! Please upload only PDF, DOC, TXT, JPG, PNG files.', 'error');
        return;
    }
    
    // Max file size: 5MB
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
        showMessage('File size exceeds 5MB limit!', 'error');
        return;
    }
    
    // Disable button and show loading
    uploadBtn.disabled = true;
    uploadBtn.innerHTML = 'Uploading...';
    
    // Create FormData
    const formData = new FormData();
    formData.append('file_name', fileName);
    formData.append('file_email', fileEmail);
    formData.append('file', file);
    
    // Send AJAX request
    fetch('upload.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showMessage(data.message, 'success');
            // Reset form
            event.target.reset();
            // Reload documents if authenticated
            if (isAuthenticated) {
                loadDocuments();
            }
            // Ask if user wants to view documents
            setTimeout(() => {
                if (confirm('Upload successful! Would you like to view documents?')) {
                    if (!isAuthenticated) {
                        showPasswordPrompt();
                    } else {
                        showSection('documents');
                    }
                }
            }, 1000);
        } else {
            showMessage(data.message, 'error');
        }
    })
    .catch(error => {
        showMessage('Network error! Please try again.', 'error');
        console.error('Error:', error);
    })
    .finally(() => {
        // Reset button
        uploadBtn.disabled = false;
        uploadBtn.innerHTML = 'Upload Document';
    });
}

// Delete document
function deleteDocument(id) {
    if (!confirm('Are you sure you want to delete this document?')) {
        return;
    }
    
    fetch(`delete.php?id=${id}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('Document deleted successfully!');
                loadDocuments(); // Reload the documents list
            } else {
                alert('Error deleting document: ' + data.message);
            }
        })
        .catch(error => {
            alert('Network error! Please try again.');
            console.error('Error:', error);
        });
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show message function
function showMessage(message, type) {
    const messageDiv = document.getElementById('upload-message');
    messageDiv.textContent = message;
    messageDiv.style.display = 'block';
    messageDiv.style.background = type === 'success' ? '#d4edda' : '#f8d7da';
    messageDiv.style.color = type === 'success' ? '#155724' : '#721c24';
    messageDiv.style.border = type === 'success' ? '1px solid #c3e6cb' : '1px solid #f5c6cb';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    // Show home section by default
    showSection('home');
    
    // Setup upload form
    const uploadForm = document.getElementById('uploadForm');
    if (uploadForm) {
        uploadForm.addEventListener('submit', handleUpload);
    }
});