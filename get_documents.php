<?php
// Include database connection
include 'fam.php';

// Get all files from database
$files = getAllFiles($conn);

// Return as JSON
header('Content-Type: application/json');
echo json_encode($files);
?>