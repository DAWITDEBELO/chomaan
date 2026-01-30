<?php
// Include database connection
include 'fam.php';

// Set upload directory
$upload_dir = 'uploads/';

// Create upload directory if it doesn't exist
if (!is_dir($upload_dir)) {
    mkdir($upload_dir, 0755, true);
}

// Enable error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

$response = ['success' => false, 'message' => ''];

try {
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['file'])) {
        // Get form data
        $file_name = mysqli_real_escape_string($conn, $_POST['file_name']);
        $file_email = mysqli_real_escape_string($conn, $_POST['file_email']);
        
        // File upload data
        $uploaded_file = $_FILES['file'];
        $file_tmp = $uploaded_file['tmp_name'];
        $file_error = $uploaded_file['error'];
        $file_size = $uploaded_file['size'];
        $original_name = $uploaded_file['name'];
        
        // Check for upload errors
        if ($file_error !== UPLOAD_ERR_OK) {
            throw new Exception("File upload error: $file_error");
        }
        
        // Validate file size (5MB max)
        $max_size = 5 * 1024 * 1024; // 5MB
        if ($file_size > $max_size) {
            throw new Exception("File size exceeds 5MB limit!");
        }
        
        // Get file extension
        $file_extension = strtolower(pathinfo($original_name, PATHINFO_EXTENSION));
        
        // Allowed file types
        $allowed_extensions = ['pdf', 'doc', 'docx', 'txt', 'jpg', 'jpeg', 'png', 'gif'];
        
        if (!in_array($file_extension, $allowed_extensions)) {
            throw new Exception("Invalid file type! Allowed: PDF, DOC, TXT, JPG, PNG, GIF");
        }
        
        // Generate unique filename
        $unique_name = uniqid('', true) . '.' . $file_extension;
        $destination = $upload_dir . $unique_name;
        
        // Move uploaded file
        if (!move_uploaded_file($file_tmp, $destination)) {
            throw new Exception("Failed to save uploaded file!");
        }
        
        // Insert into database
        $sql = "INSERT INTO files (name, email, filename, original_name, file_size, file_type) 
                VALUES ('$file_name', '$file_email', '$unique_name', '$original_name', '$file_size', '$file_extension')";
        
        if (mysqli_query($conn, $sql)) {
            $response['success'] = true;
            $response['message'] = "File uploaded successfully!";
            $response['file_id'] = mysqli_insert_id($conn);
        } else {
            // Delete file if database insert fails
            unlink($destination);
            throw new Exception("Database error: " . mysqli_error($conn));
        }
    } else {
        throw new Exception("No file uploaded!");
    }
} catch (Exception $e) {
    $response['message'] = $e->getMessage();
}

// Return JSON response
header('Content-Type: application/json');
echo json_encode($response);
?>