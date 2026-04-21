<?php
// api/check_session.php - Vérifier la session utilisateur
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Credentials: true');

require_once '../config.php';

if (isLoggedIn()) {
    $pdo = getDBConnection();
    
    try {
        $stmt = $pdo->prepare("SELECT id, uuid, name, email, phone, location, role, status, rating, created_at FROM users WHERE id = ?");
        $stmt->execute([$_SESSION['user_id']]);
        $user = $stmt->fetch();
        
        if ($user && $user['status'] === 'active') {
            sendJsonResponse(['success' => true, 'user' => $user]);
        } else {
            session_destroy();
            sendJsonResponse(['success' => false, 'message' => 'Session invalide']);
        }
    } catch(PDOException $e) {
        sendJsonResponse(['success' => false, 'message' => 'Erreur serveur']);
    }
} else {
    sendJsonResponse(['success' => false, 'message' => 'Non connecté']);
}
?>