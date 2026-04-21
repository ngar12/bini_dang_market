<?php
// api/register.php - Version CORRIGÉE
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Gérer la requête OPTIONS (pre-flight)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config.php';

try {
    $pdo = getDBConnection();
} catch(Exception $e) {
    sendJsonResponse(['success' => false, 'message' => 'Erreur de connexion à la base de données'], 500);
}

// Lire les données JSON
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Si pas de données JSON, essayer les données POST
if (!$data && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = $_POST;
}

if (!$data) {
    sendJsonResponse(['success' => false, 'message' => 'Données invalides. Vérifiez le format JSON.'], 400);
}

// Validation des champs
$name = isset($data['name']) ? trim($data['name']) : '';
$email = isset($data['email']) ? trim($data['email']) : '';
$password = isset($data['password']) ? $data['password'] : '';
$phone = isset($data['phone']) ? trim($data['phone']) : '';
$location = isset($data['location']) ? trim($data['location']) : '';

// Log pour déboguer
error_log("Tentative d'inscription: name=$name, email=$email");

if (empty($name)) {
    sendJsonResponse(['success' => false, 'message' => 'Le nom est obligatoire'], 400);
}

if (empty($email)) {
    sendJsonResponse(['success' => false, 'message' => 'L\'email est obligatoire'], 400);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJsonResponse(['success' => false, 'message' => 'Format d\'email invalide'], 400);
}

if (empty($password)) {
    sendJsonResponse(['success' => false, 'message' => 'Le mot de passe est obligatoire'], 400);
}

if (strlen($password) < 6) {
    sendJsonResponse(['success' => false, 'message' => 'Le mot de passe doit contenir au moins 6 caractères'], 400);
}

try {
    // Vérifier si l'email existe déjà
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    
    if ($stmt->fetch()) {
        sendJsonResponse(['success' => false, 'message' => 'Cet email est déjà utilisé'], 409);
    }
    
    // Hacher le mot de passe
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Générer un UUID
    $uuid = bin2hex(random_bytes(16));
    
    // Insérer l'utilisateur
    $stmt = $pdo->prepare("
        INSERT INTO users (uuid, name, email, password_hash, phone, location, role, status, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, 'user', 'active', NOW())
    ");
    
    $result = $stmt->execute([$uuid, $name, $email, $hashedPassword, $phone, $location]);
    
    if (!$result) {
        throw new Exception("Erreur lors de l'insertion");
    }
    
    $userId = $pdo->lastInsertId();
    
    // Récupérer l'utilisateur créé (sans le mot de passe)
    $stmt = $pdo->prepare("SELECT id, uuid, name, email, phone, location, role, status, rating, created_at FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    
    // Créer la session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_role'] = $user['role'];
    
    sendJsonResponse([
        'success' => true,
        'message' => 'Inscription réussie',
        'user' => $user
    ], 201);
    
} catch(PDOException $e) {
    error_log("Erreur PDO inscription: " . $e->getMessage());
    sendJsonResponse(['success' => false, 'message' => 'Erreur base de données: ' . $e->getMessage()], 500);
} catch(Exception $e) {
    error_log("Erreur inscription: " . $e->getMessage());
    sendJsonResponse(['success' => false, 'message' => $e->getMessage()], 500);
}
?>