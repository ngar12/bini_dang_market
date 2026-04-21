<?php
// php/register.php - Version corrigée
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Gérer la requête OPTIONS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Configuration base de données
define('DB_HOST', 'localhost');
define('DB_NAME', 'bini_dang_market');
define('DB_USER', 'root');
define('DB_PASS', '');

function getDBConnection() {
    try {
        $pdo = new PDO(
            "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
            ]
        );
        return $pdo;
    } catch(PDOException $e) {
        die(json_encode(['success' => false, 'message' => 'Erreur base de données: ' . $e->getMessage()]));
    }
}

// Vérifier que c'est une requête POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée']);
    exit();
}

// Lire les données JSON
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'Données invalides']);
    exit();
}

// Récupérer les données
$name = trim($data['name'] ?? '');
$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';
$phone = trim($data['phone'] ?? '');
$location = trim($data['location'] ?? '');

// Validations
if (empty($name)) {
    echo json_encode(['success' => false, 'message' => 'Le nom est obligatoire']);
    exit();
}

if (empty($email)) {
    echo json_encode(['success' => false, 'message' => 'L\'email est obligatoire']);
    exit();
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'Email invalide']);
    exit();
}

if (empty($password)) {
    echo json_encode(['success' => false, 'message' => 'Le mot de passe est obligatoire']);
    exit();
}

if (strlen($password) < 6) {
    echo json_encode(['success' => false, 'message' => 'Le mot de passe doit contenir au moins 6 caractères']);
    exit();
}

try {
    $pdo = getDBConnection();
    
    // Vérifier si l'email existe déjà
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Cet email est déjà utilisé']);
        exit();
    }
    
    // Hacher le mot de passe
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Insérer l'utilisateur - NOTE: la colonne s'appelle 'password' pas 'password_hash'
    $stmt = $pdo->prepare("
        INSERT INTO users (name, email, password, phone, location, role, status, created_at) 
        VALUES (?, ?, ?, ?, ?, 'user', 'active', NOW())
    ");
    
    $result = $stmt->execute([$name, $email, $hashedPassword, $phone, $location]);
    
    if (!$result) {
        throw new Exception("Erreur lors de l'insertion");
    }
    
    $userId = $pdo->lastInsertId();
    
    // Récupérer l'utilisateur créé
    $stmt = $pdo->prepare("SELECT id, name, email, phone, location, role, status, created_at FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    
    // Créer la session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_role'] = $user['role'];
    
    echo json_encode([
        'success' => true,
        'message' => 'Inscription réussie',
        'user' => $user
    ]);
    
} catch(PDOException $e) {
    error_log("Erreur inscription: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Erreur base de données: ' . $e->getMessage()]);
} catch(Exception $e) {
    error_log("Erreur inscription: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>