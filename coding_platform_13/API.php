<?php
require_once 'config.php';

// Get the action from the request
 $action = $_GET['action'] ?? '';

// Enable CORS for all origins
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

switch($action) {
    case 'register':
        register();
        break;
    case 'login':
        login();
        break;
    case 'getProblems':
        getProblems();
        break;
    case 'getProblem':
        getProblem();
        break;
    case 'submit':
        submitCode();
        break;
    case 'getSubmissions':
        getSubmissions();
        break;
    default:
        echo json_encode(['error' => 'Invalid action']);
}

function register() {
    global $conn;
    $data = json_decode(file_get_contents('php://input'), true);
    
    $username = $data['username'] ?? '';
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? '';
    $fullName = $data['fullName'] ?? '';
    
    if (empty($username) || empty($email) || empty($password)) {
        echo json_encode(['success' => false, 'message' => 'All fields are required']);
        return;
    }
    
    // Check if user already exists
    $checkStmt = $conn->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
    $checkStmt->bind_param("ss", $username, $email);
    $checkStmt->execute();
    $result = $checkStmt->get_result();
    
    if ($result->num_rows > 0) {
        echo json_encode(['success' => false, 'message' => 'Username or email already exists']);
        return;
    }
    
    // Hash password
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Insert new user
    $stmt = $conn->prepare("INSERT INTO users (username, email, password, full_name) VALUES (?, ?, ?, ?)");
    $stmt->bind_param("ssss", $username, $email, $hashedPassword, $fullName);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Registration successful']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Registration failed: ' . $stmt->error]);
    }
}

function login() {
    global $conn;
    $data = json_decode(file_get_contents('php://input'), true);
    
    $username = $data['username'] ?? '';
    $password = $data['password'] ?? '';
    
    if (empty($username) || empty($password)) {
        echo json_encode(['success' => false, 'message' => 'Username and password are required']);
        return;
    }
    
    $stmt = $conn->prepare("SELECT id, username, password, full_name, score FROM users WHERE username = ? OR email = ?");
    $stmt->bind_param("ss", $username, $username);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();
        if (password_verify($password, $user['password'])) {
            unset($user['password']);
            echo json_encode(['success' => true, 'user' => $user]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Invalid password']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'User not found']);
    }
}

function getProblems() {
    global $conn;
    $result = $conn->query("SELECT id, title, description, difficulty, category FROM problems ORDER BY id");
    $problems = [];
    
    while ($row = $result->fetch_assoc()) {
        $problems[] = $row;
    }
    
    echo json_encode($problems);
}

function getProblem() {
    global $conn;
    $id = $_GET['id'] ?? 0;
    
    $stmt = $conn->prepare("SELECT * FROM problems WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        $problem = $result->fetch_assoc();
        echo json_encode($problem);
    } else {
        echo json_encode(['error' => 'Problem not found']);
    }
}

function submitCode() {
    global $conn;
    $data = json_decode(file_get_contents('php://input'), true);
    
    $userId = $data['userId'] ?? 0;
    $problemId = $data['problemId'] ?? 0;
    $code = $data['code'] ?? '';
    $language = $data['language'] ?? '';
    
    if (empty($userId) || empty($problemId) || empty($code)) {
        echo json_encode(['success' => false, 'message' => 'Missing required fields']);
        return;
    }
    
    // Simulate code execution
    $statuses = ['Accepted', 'Wrong Answer', 'Time Limit Exceeded', 'Runtime Error'];
    $status = $statuses[array_rand($statuses)];
    
    $stmt = $conn->prepare("INSERT INTO submissions (user_id, problem_id, code, language, status) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param("iisss", $userId, $problemId, $code, $language, $status);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'status' => $status]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Submission failed: ' . $stmt->error]);
    }
}

function getSubmissions() {
    global $conn;
    $userId = $_GET['userId'] ?? 0;
    
    $stmt = $conn->prepare("SELECT s.*, p.title FROM submissions s JOIN problems p ON s.problem_id = p.id WHERE s.user_id = ? ORDER BY s.submitted_at DESC");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $submissions = [];
    while ($row = $result->fetch_assoc()) {
        $submissions[] = $row;
    }
    
    echo json_encode($submissions);
}
?>