<?php
// api/login.php - Connexion utilisateur
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../config.php';

$pdo = getDBConnection();

$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    sendJsonResponse(['success' => false, 'message' => 'Données invalides'], 400);
}

$email = sanitizeInput($data['email'] ?? '');
$password = $data['password'] ?? '';

if (empty($email) || empty($password)) {
    sendJsonResponse(['success' => false, 'message' => 'Email et mot de passe requis'], 400);
}

try {
    // Récupérer l'utilisateur
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if (!$user) {
        sendJsonResponse(['success' => false, 'message' => 'Email ou mot de passe incorrect'], 401);
    }
    
    // Vérifier le mot de passe
    if (!password_verify($password, $user['password_hash'])) {
        sendJsonResponse(['success' => false, 'message' => 'Email ou mot de passe incorrect'], 401);
    }
    
    // Vérifier si le compte est actif
    if ($user['status'] !== 'active') {
        sendJsonResponse(['success' => false, 'message' => 'Votre compte est suspendu. Contactez l\'administrateur.'], 403);
    }
    
    // Mettre à jour la dernière connexion
    $stmt = $pdo->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
    $stmt->execute([$user['id']]);
    
    // Créer la session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_role'] = $user['role'];
    
    // Ne pas renvoyer le mot de passe hashé
    unset($user['password_hash']);
    
    sendJsonResponse([
        'success' => true,
        'message' => 'Connexion réussie',
        'user' => $user
    ]);
    
} catch(PDOException $e) {
    error_log("Erreur connexion: " . $e->getMessage());
    sendJsonResponse(['success' => false, 'message' => 'Erreur lors de la connexion'], 500);
}
?>