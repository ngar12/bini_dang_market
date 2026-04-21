<?php
// php/check_session.php - Vérifier si l'utilisateur est connecté
require_once 'config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Credentials: true');

if (isset($_SESSION['user_id'])) {
    sendJsonResponse([
        'success' => true,
        'user' => [
            'id' => $_SESSION['user_id'],
            'name' => $_SESSION['user_name'],
            'email' => $_SESSION['user_email'],
            'role' => $_SESSION['user_role']
        ]
    ]);
} else {
    sendJsonResponse(['success' => false, 'message' => 'Non connecté']);
}
?>