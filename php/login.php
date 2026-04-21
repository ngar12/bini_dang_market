<?php
// php/login.php - Connexion utilisateur
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(['success' => false, 'message' => 'Méthode non autorisée'], 405);
}

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    sendJsonResponse(['success' => false, 'message' => 'Données invalides'], 400);
}

$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';

if (empty($email) || empty($password)) {
    sendJsonResponse(['success' => false, 'message' => 'Email et mot de passe requis'], 400);
}

try {
    $pdo = getDBConnection();
    
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if (!$user || !password_verify($password, $user['password'])) {
        sendJsonResponse(['success' => false, 'message' => 'Email ou mot de passe incorrect'], 401);
    }
    
    if ($user['status'] !== 'active') {
        sendJsonResponse(['success' => false, 'message' => 'Votre compte est suspendu'], 403);
    }
    
    // Créer la session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_role'] = $user['role'];
    
    // Ne pas renvoyer le mot de passe
    unset($user['password']);
    
    sendJsonResponse([
        'success' => true,
        'message' => 'Connexion réussie',
        'user' => $user
    ]);
    
} catch(PDOException $e) {
    error_log("Erreur connexion: " . $e->getMessage());
    sendJsonResponse(['success' => false, 'message' => 'Erreur serveur'], 500);
}
?>