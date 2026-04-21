<?php
// api/get_users.php - Récupérer tous les utilisateurs (admin seulement)
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once '../config.php';

// Vérifier si l'utilisateur est admin
if (!isAdmin()) {
    sendJsonResponse(['success' => false, 'message' => 'Accès non autorisé'], 403);
}

$pdo = getDBConnection();

try {
    $stmt = $pdo->query("
        SELECT id, uuid, name, email, phone, location, role, status, 
               rating, total_sales, is_verified, created_at, last_login
        FROM users 
        ORDER BY created_at DESC
    ");
    
    $users = $stmt->fetchAll();
    
    sendJsonResponse(['success' => true, 'users' => $users]);
    
} catch(PDOException $e) {
    error_log("Erreur récupération utilisateurs: " . $e->getMessage());
    sendJsonResponse(['success' => false, 'message' => 'Erreur serveur'], 500);
}
?>