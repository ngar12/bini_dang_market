<?php
// php/logout.php - Déconnexion
require_once 'config.php';

session_destroy();
sendJsonResponse(['success' => true, 'message' => 'Déconnecté']);
?>