<?php
// php/get_profile.php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Configuration de la base de données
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
        return null;
    }
}

// Vérifier si l'utilisateur est connecté
if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Non connecté']);
    exit();
}

$userId = $_SESSION['user_id'];

try {
    $pdo = getDBConnection();
    
    if (!$pdo) {
        echo json_encode(['success' => false, 'message' => 'Erreur de connexion à la base de données']);
        exit();
    }
    
    // Récupérer les informations de l'utilisateur
    $stmt = $pdo->prepare("
        SELECT id, name, email, phone, location, role, created_at
        FROM users 
        WHERE id = ?
    ");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    
    if (!$user) {
        echo json_encode(['success' => false, 'message' => 'Utilisateur non trouvé']);
        exit();
    }
    
    // Récupérer les paramètres du profil (si existent)
    $stmt = $pdo->prepare("
        SELECT bio, facebook, twitter, whatsapp 
        FROM profile_settings 
        WHERE user_id = ?
    ");
    $stmt->execute([$userId]);
    $settings = $stmt->fetch();
    
    // Fusionner les données
    if ($settings) {
        $user['bio'] = $settings['bio'];
        $user['facebook'] = $settings['facebook'];
        $user['twitter'] = $settings['twitter'];
        $user['whatsapp'] = $settings['whatsapp'];
    } else {
        $user['bio'] = null;
        $user['facebook'] = null;
        $user['twitter'] = null;
        $user['whatsapp'] = null;
    }
    
    echo json_encode([
        'success' => true,
        'user' => $user
    ]);
    
} catch(PDOException $e) {
    error_log("Erreur get_profile: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Erreur base de données: ' . $e->getMessage()]);
}
?>